import { brandConfig } from "@/config/brand";
import {
  AuditLogEntry,
  Order,
  OrderLineItem,
  PosCustomerInfo,
  Product,
  SafeStaffUser,
  StockLedgerEntry,
} from "@/types/store";
import { findSkuInProducts } from "./inventoryHelpers";

export interface PosCartDraftItem {
  sku: string;
  quantity: number;
}

/**
 * Chuẩn hóa chuỗi đọc từ máy quét mã QR / Barcode tại quầy.
 * Hỗ trợ:
 * - Mã SKU trực tiếp: "HN-RG01-WBK-M"
 * - Payload QR định dạng "SKU:HN-RG01-WBK-M" hoặc URL "?sku=HN-RG01-WBK-M"
 * - JSON QR: {"sku":"HN-RG01-WBK-M"}
 */
export function parseScannedSkuCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as { sku?: string };
      if (parsed.sku) return parsed.sku.trim().toUpperCase();
    } catch {
      // ignore invalid json
    }
  }

  const prefixMatch = trimmed.match(/sku[:=]\s*([A-Za-z0-9-_]+)/i);
  if (prefixMatch?.[1]) {
    return prefixMatch[1].trim().toUpperCase();
  }

  return trimmed.toUpperCase();
}

function buildPosLineItemsAndValidate(
  products: Product[],
  draftItems: PosCartDraftItem[]
):
  | { ok: true; lineItems: OrderLineItem[]; subtotal: number }
  | { ok: false; message: string } {
  if (draftItems.length === 0) {
    return { ok: false, message: "Giỏ hàng POS đang trống. Vui lòng quét mã SKU sản phẩm." };
  }

  const lineItems: OrderLineItem[] = [];
  for (const draft of draftItems) {
    const details = findSkuInProducts(products, draft.sku);
    if (!details) {
      return { ok: false, message: `Không tìm thấy mã SKU "${draft.sku}" trong hệ thống.` };
    }
    if (details.sku.availableStock < draft.quantity) {
      return {
        ok: false,
        message: `SKU ${details.sku.sku} (${details.product.name} - Size ${details.sku.size}) chỉ còn ${details.sku.availableStock} sản phẩm khả dụng.`,
      };
    }
    lineItems.push({
      sku: details.sku.sku,
      productId: details.product.id,
      productSlug: details.product.slug,
      productName: details.product.name,
      silhouette: details.product.silhouette,
      colorName: details.color.name,
      colorHex: details.color.hex,
      imageUrl: details.color.images?.[0],
      size: details.sku.size,
      unitPrice: details.product.price,
      quantity: draft.quantity,
    });
  }

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  return { ok: true, lineItems, subtotal };
}

function deductAvailableStockForPos(
  products: Product[],
  lineItems: OrderLineItem[],
  orderId: string,
  actorName: string,
  actorRole: "STAFF" | "SM" | "ADMIN" | "SYSTEM",
  reasonPrefix: string,
  timestamp: string
): { nextProducts: Product[]; ledgerEntries: StockLedgerEntry[] } {
  const ledgerEntries: StockLedgerEntry[] = [];

  const nextProducts = products.map((prod) => {
    const matching = lineItems.filter((li) => li.productId === prod.id);
    if (matching.length === 0) return prod;

    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const item = matching.find((li) => li.sku === s.sku);
        if (!item) return s;
        const nextAvail = Math.max(0, s.availableStock - item.quantity);
        ledgerEntries.push({
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp,
          sku: s.sku,
          productName: prod.name,
          colorName: item.colorName,
          size: s.size,
          bucket: "AVAILABLE",
          delta: -item.quantity,
          balanceAfter: nextAvail,
          reason: `${reasonPrefix} (${orderId})`,
          referenceId: orderId,
          actorName,
          actorRole,
        });
        return {
          ...s,
          availableStock: nextAvail,
        };
      }),
    };
  });

  return { nextProducts, ledgerEntries };
}

/**
 * Luồng 1 - Nhánh Tiền mặt:
 * S nhận tiền từ khách -> bấm "Xác nhận đã thu tiền" -> tạo đơn POS trạng thái HOÀN TẤT
 * -> trừ trực tiếp Tồn kho khả dụng theo SKU và ghi nhận sổ cái kho -> Xuất hóa đơn.
 */
export function executePosCashCheckout(params: {
  products: Product[];
  draftItems: PosCartDraftItem[];
  customer: PosCustomerInfo;
  cashReceived?: number;
  staff: SafeStaffUser;
}):
  | {
      ok: true;
      order: Order;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, draftItems, customer, cashReceived, staff } = params;

  const validated = buildPosLineItemsAndValidate(products, draftItems);
  if (!validated.ok) return validated;

  if (cashReceived !== undefined && cashReceived < validated.subtotal) {
    return {
      ok: false,
      message: "Số tiền khách đưa nhỏ hơn tổng tiền cần thanh toán.",
    };
  }

  const nowIso = new Date().toISOString();
  const orderId = `POS-${Math.floor(100000 + Math.random() * 900000)}`;
  const customerName = customer.isWalkIn
    ? "Khách vãng lai"
    : customer.fullName.trim() || "Khách vãng lai";

  const { nextProducts, ledgerEntries } = deductAvailableStockForPos(
    products,
    validated.lineItems,
    orderId,
    staff.fullName,
    staff.role,
    "Bán tại quầy POS - Tiền mặt",
    nowIso
  );

  const order: Order = {
    id: orderId,
    channel: "POS",
    userId: customer.isWalkIn ? "POS_WALK_IN" : `POS_${customer.phone ?? "CUST"}`,
    customerEmail: customer.email?.trim() || undefined,
    posCustomer: {
      isWalkIn: customer.isWalkIn,
      fullName: customerName,
      phone: customer.phone?.trim() || undefined,
      email: customer.email?.trim() || undefined,
    },
    items: validated.lineItems,
    address: {
      fullName: customerName,
      phone: customer.phone?.trim() || "Tại quầy POS",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Showroom",
      streetAddress: brandConfig.contact.storeAddress,
    },
    paymentMethod: "CASH",
    subtotal: validated.subtotal,
    shippingFee: 0,
    totalAmount: validated.subtotal,
    cashReceived: cashReceived ?? validated.subtotal,
    cashChange:
      cashReceived !== undefined
        ? Math.max(0, cashReceived - validated.subtotal)
        : 0,
    status: "HOAN_TAT",
    createdAt: nowIso,
    paidAt: nowIso,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      {
        status: "HOAN_TAT",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `[POS Tiền mặt] Nhân viên ${staff.fullName} xác nhận đã thu tiền mặt (${customerName}) — Đã trừ trực tiếp Tồn kho khả dụng và xuất hóa đơn.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "POS_CASH_COMPLETED",
    targetId: orderId,
    summary: `Bán tại quầy POS (Tiền mặt) đơn ${orderId} cho ${customerName} — ${validated.lineItems.reduce((s, i) => s + i.quantity, 0)} sản phẩm.`,
  };

  return {
    ok: true,
    order,
    nextProducts,
    ledgerEntries,
    auditEntry,
  };
}

/**
 * Luồng 1 - Nhánh Chuyển khoản QR (Bước 1):
 * S tạo mã thanh toán QR tại quầy cho khách quét.
 */
export function createPosQrSession(params: {
  products: Product[];
  draftItems: PosCartDraftItem[];
  customer: PosCustomerInfo;
  staff: SafeStaffUser;
}):
  | {
      ok: true;
      order: Order;
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, draftItems, customer, staff } = params;

  const validated = buildPosLineItemsAndValidate(products, draftItems);
  if (!validated.ok) return validated;

  const now = new Date();
  const nowIso = now.toISOString();
  const orderId = `POS-${Math.floor(100000 + Math.random() * 900000)}`;
  const customerName = customer.isWalkIn
    ? "Khách vãng lai"
    : customer.fullName.trim() || "Khách vãng lai";

  const order: Order = {
    id: orderId,
    channel: "POS",
    userId: customer.isWalkIn ? "POS_WALK_IN" : `POS_${customer.phone ?? "CUST"}`,
    customerEmail: customer.email?.trim() || undefined,
    posCustomer: {
      isWalkIn: customer.isWalkIn,
      fullName: customerName,
      phone: customer.phone?.trim() || undefined,
      email: customer.email?.trim() || undefined,
    },
    items: validated.lineItems,
    address: {
      fullName: customerName,
      phone: customer.phone?.trim() || "Tại quầy POS",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Showroom",
      streetAddress: brandConfig.contact.storeAddress,
    },
    paymentMethod: "QR",
    subtotal: validated.subtotal,
    shippingFee: 0,
    totalAmount: validated.subtotal,
    status: "CHO_THANH_TOAN_POS",
    createdAt: nowIso,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      {
        status: "CHO_THANH_TOAN_POS",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `[POS Chuyển khoản QR] Nhân viên ${staff.fullName} tạo mã QR thanh toán tại quầy — Đang chờ Cổng thanh toán trả Webhook tự động.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "POS_QR_CREATED",
    targetId: orderId,
    summary: `Tạo mã VietQR tại quầy POS cho đơn ${orderId} (${customerName}).`,
  };

  return { ok: true, order, auditEntry };
}

/**
 * Luồng 1 - Nhánh Chuyển khoản QR (Bước 2 - Webhook tự động):
 * Cổng thanh toán trả Webhook về hệ thống -> Hệ thống TỰ ĐỘNG chuyển đơn POS sang HOÀN TẤT
 * và trừ trực tiếp Tồn kho khả dụng theo SKU (không chờ S bấm xác nhận thủ công) -> Xuất hóa đơn.
 */
export function processPosQrWebhook(params: {
  products: Product[];
  targetOrder: Order;
}):
  | {
      ok: true;
      updatedOrder: Order;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, targetOrder } = params;

  if (targetOrder.channel !== "POS" || targetOrder.status !== "CHO_THANH_TOAN_POS") {
    return {
      ok: false,
      message: "Đơn POS này không ở trạng thái chờ quét mã QR.",
    };
  }

  for (const item of targetOrder.items) {
    const details = findSkuInProducts(products, item.sku);
    if (!details || details.sku.availableStock < item.quantity) {
      return {
        ok: false,
        message: `Tồn kho khả dụng của SKU ${item.sku} không đủ để hoàn tất thanh toán.`,
      };
    }
  }

  const nowIso = new Date().toISOString();
  const { nextProducts, ledgerEntries } = deductAvailableStockForPos(
    products,
    targetOrder.items,
    targetOrder.id,
    targetOrder.handledByStaffName ?? "Webhook VietQR POS",
    "SYSTEM",
    "Bán tại quầy POS - Webhook QR tự động",
    nowIso
  );

  const updatedOrder: Order = {
    ...targetOrder,
    status: "HOAN_TAT",
    paidAt: nowIso,
    history: [
      ...targetOrder.history,
      {
        status: "HOAN_TAT",
        timestamp: nowIso,
        actorName: "Payment Gateway Webhook",
        note: "[Webhook Cổng thanh toán] Khách quét QR thành công — Hệ thống tự động chuyển đơn POS sang HOÀN TẤT (không cần Staff xác nhận thủ công) và trừ trực tiếp Tồn kho khả dụng.",
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: targetOrder.handledByStaffId ?? "system-webhook",
    actorName: targetOrder.handledByStaffName ?? "Payment Gateway Webhook",
    actorRole: "SYSTEM",
    actionType: "POS_QR_WEBHOOK_COMPLETED",
    targetId: targetOrder.id,
    summary: `Webhook QR tự động hoàn tất đơn POS ${targetOrder.id} và trừ trực tiếp tồn kho khả dụng.`,
  };

  return {
    ok: true,
    updatedOrder,
    nextProducts,
    ledgerEntries,
    auditEntry,
  };
}
