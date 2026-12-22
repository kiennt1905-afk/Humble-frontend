import { brandConfig } from "@/config/brand";
import {
  AuditLogEntry,
  Order,
  OrderLineItem,
  PaymentMethod,
  Product,
  ReturnParcelCondition,
  SafeStaffUser,
  ShippingAddress,
  StockLedgerEntry,
} from "@/types/store";
import { findSkuInProducts } from "./inventoryHelpers";

export interface StaffCreateOnlineOrderDraftItem {
  sku: string;
  quantity: number;
}

/**
 * Staff tạo đơn hàng Online mới (từ khách nhắn tin/gọi điện đặt hàng).
 * Chuyển số lượng SKU từ Khả dụng -> Tạm giữ (Reserve) và ghi nhận sổ cái kho.
 */
export function executeStaffCreateOnlineOrder(params: {
  products: Product[];
  items: StaffCreateOnlineOrderDraftItem[];
  address: ShippingAddress;
  customerEmail?: string;
  paymentMethod: "COD" | "QR";
  qrAlreadyPaid?: boolean;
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
  const {
    products,
    items,
    address,
    customerEmail,
    paymentMethod,
    qrAlreadyPaid = false,
    staff,
  } = params;

  if (items.length === 0) {
    return { ok: false, message: "Vui lòng chọn ít nhất 1 sản phẩm." };
  }

  const lineItems: OrderLineItem[] = [];
  for (const draft of items) {
    const details = findSkuInProducts(products, draft.sku);
    if (!details) {
      return { ok: false, message: `Không tìm thấy SKU ${draft.sku}.` };
    }
    if (details.sku.availableStock < draft.quantity) {
      return {
        ok: false,
        message: `SKU ${details.sku.sku} chỉ còn ${details.sku.availableStock} sản phẩm khả dụng.`,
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
  const shippingFee =
    subtotal >= brandConfig.shippingFee.freeThreshold
      ? 0
      : brandConfig.shippingFee.standard;
  const totalAmount = subtotal + shippingFee;

  const now = new Date();
  const nowIso = now.toISOString();
  const orderId = `HN-${Math.floor(100000 + Math.random() * 900000)}`;

  const initialStatus =
    paymentMethod === "COD"
      ? "CHO_XAC_NHAN"
      : qrAlreadyPaid
        ? "DA_THANH_TOAN_CHO_XU_LY"
        : "CHO_THANH_TOAN";

  const ledgerEntries: StockLedgerEntry[] = [];
  const nextProducts = products.map((prod) => {
    const matching = lineItems.filter((li) => li.productId === prod.id);
    if (matching.length === 0) return prod;
    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const item = matching.find((li) => li.sku === s.sku);
        if (!item) return s;
        const nextAvail = s.availableStock - item.quantity;
        ledgerEntries.push({
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          sku: s.sku,
          productName: prod.name,
          colorName: item.colorName,
          size: s.size,
          bucket: "AVAILABLE",
          delta: -item.quantity,
          balanceAfter: nextAvail,
          reason: `Lên đơn Online ${orderId} — Tạm giữ kho`,
          referenceId: orderId,
          actorName: staff.fullName,
          actorRole: staff.role,
        });
        return {
          ...s,
          availableStock: nextAvail,
          reservedStock: s.reservedStock + item.quantity,
        };
      }),
    };
  });

  const order: Order = {
    id: orderId,
    channel: "ONLINE",
    userId: `ONLINE_${address.phone.trim()}`,
    customerEmail: customerEmail?.trim() || undefined,
    items: lineItems,
    address: {
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      city: address.city.trim(),
      district: address.district.trim(),
      ward: address.ward.trim(),
      streetAddress: address.streetAddress.trim(),
      note: address.note?.trim() || undefined,
    },
    paymentMethod: paymentMethod as PaymentMethod,
    subtotal,
    shippingFee,
    totalAmount,
    status: initialStatus,
    createdAt: nowIso,
    paidAt: paymentMethod === "QR" && qrAlreadyPaid ? nowIso : undefined,
    qrExpiresAt:
      paymentMethod === "QR" && !qrAlreadyPaid
        ? new Date(
            now.getTime() + brandConfig.paymentQr.timeoutMinutes * 60 * 1000
          ).toISOString()
        : undefined,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      {
        status: initialStatus,
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Nhân viên ${staff.fullName} tạo đơn Online ${orderId} (${paymentMethod === "COD" ? "COD" : qrAlreadyPaid ? "QR đã chuyển khoản" : "Chờ chuyển khoản QR"}).`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_ACCEPTED",
    targetId: orderId,
    summary: `Lên đơn Online ${orderId} cho khách ${order.address.fullName} (${paymentMethod}).`,
  };

  return { ok: true, order, nextProducts, ledgerEntries, auditEntry };
}

/**
 * Staff duyệt & nhận đơn Online -> ĐANG CHUẨN BỊ HÀNG (khóa quyền hủy khách).
 */
export function executeStaffAcceptOnlineOrder(params: {
  order: Order;
  staff: SafeStaffUser;
}):
  | { ok: true; updatedOrder: Order; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { order, staff } = params;

  if (
    order.status !== "CHO_XAC_NHAN" &&
    order.status !== "DA_THANH_TOAN_CHO_XU_LY"
  ) {
    return {
      ok: false,
      message: "Chỉ có thể duyệt đơn đang ở trạng thái chờ xác nhận hoặc chờ xử lý.",
    };
  }

  const nowIso = new Date().toISOString();
  const updatedOrder: Order = {
    ...order,
    status: "DANG_CHUAN_BI_HANG",
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      ...order.history,
      {
        status: "DANG_CHUAN_BI_HANG",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Nhân viên ${staff.fullName} đã duyệt và nhận chuẩn bị đơn hàng.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_ACCEPTED",
    targetId: order.id,
    summary: `Duyệt & nhận chuẩn bị đơn Online ${order.id}.`,
  };

  return { ok: true, updatedOrder, auditEntry };
}

/**
 * Đóng gói & Bàn giao ĐVVC -> ĐANG GIAO HÀNG (chốt trừ tồn kho tạm giữ).
 */
export function executeStaffShipOnlineOrder(params: {
  products: Product[];
  order: Order;
  carrierName: string;
  trackingCode: string;
  staff: SafeStaffUser;
}):
  | {
      ok: true;
      updatedOrder: Order;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, order, carrierName, trackingCode, staff } = params;

  if (order.status !== "DANG_CHUAN_BI_HANG") {
    return {
      ok: false,
      message: "Đơn hàng cần ở trạng thái Đang chuẩn bị trước khi giao ĐVVC.",
    };
  }

  const cleanCarrier = carrierName.trim() || "GHN";
  const cleanTracking =
    trackingCode.trim() || `${cleanCarrier}-${order.id.replace("HN-", "")}VN`;
  const nowIso = new Date().toISOString();

  const ledgerEntries: StockLedgerEntry[] = [];
  const nextProducts = products.map((prod) => {
    const matching = order.items.filter((i) => i.productId === prod.id);
    if (matching.length === 0) return prod;

    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matching.find((i) => i.sku === s.sku);
        if (!found) return s;
        const nextReserved = Math.max(0, s.reservedStock - found.quantity);
        ledgerEntries.push({
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          sku: s.sku,
          productName: prod.name,
          colorName: found.colorName,
          size: s.size,
          bucket: "RESERVED",
          delta: -found.quantity,
          balanceAfter: nextReserved,
          reason: `Xuất kho giao ${cleanCarrier} (${cleanTracking}) — Đơn ${order.id}`,
          referenceId: order.id,
          actorName: staff.fullName,
          actorRole: staff.role,
        });
        return {
          ...s,
          reservedStock: nextReserved,
        };
      }),
    };
  });

  const updatedOrder: Order = {
    ...order,
    status: "DANG_GIAO_HANG",
    carrierName: cleanCarrier,
    trackingCode: cleanTracking,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      ...order.history,
      {
        status: "DANG_GIAO_HANG",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Bàn giao đơn cho ${cleanCarrier} (Mã vận đơn: ${cleanTracking}), chốt trừ kho tạm giữ.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_SHIPPED",
    targetId: order.id,
    summary: `Bàn giao đơn ${order.id} cho ${cleanCarrier} (${cleanTracking}).`,
  };

  return {
    ok: true,
    updatedOrder,
    nextProducts,
    ledgerEntries,
    auditEntry,
  };
}

/**
 * Xác nhận đã giao thành công -> GIAO_THANH_CONG.
 */
export function executeStaffMarkDelivered(params: {
  order: Order;
  staff: SafeStaffUser;
}):
  | { ok: true; updatedOrder: Order; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { order, staff } = params;

  if (order.status !== "DANG_GIAO_HANG") {
    return {
      ok: false,
      message: "Chỉ có thể xác nhận giao thành công khi đơn đang giao.",
    };
  }

  const nowIso = new Date().toISOString();
  const updatedOrder: Order = {
    ...order,
    status: "GIAO_THANH_CONG",
    paidAt: order.paidAt ?? nowIso,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      ...order.history,
      {
        status: "GIAO_THANH_CONG",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Đơn hàng đã giao thành công tới khách hàng.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_DELIVERED",
    targetId: order.id,
    summary: `Xác nhận đơn Online ${order.id} đã giao thành công.`,
  };

  return { ok: true, updatedOrder, auditEntry };
}

/**
 * Từ chối đơn do phát hiện sản phẩm lỗi vật lý:
 * - Nhả tạm giữ, chuyển chiếc lỗi sang Kho hàng lỗi
 * - Tự động gửi Email báo lý do cho khách
 * - COD -> ĐÃ HỦY (SHOP TỪ CHỐI) | QR -> CHỜ HOÀN TIỀN
 */
export function executeStaffRejectOrderDefect(params: {
  products: Product[];
  order: Order;
  defectiveSku: string;
  defectiveQty?: number;
  reason: string;
  staff: SafeStaffUser;
}):
  | {
      ok: true;
      updatedOrder: Order;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const {
    products,
    order,
    defectiveSku,
    defectiveQty = 1,
    reason,
    staff,
  } = params;

  if (
    order.status !== "DANG_CHUAN_BI_HANG" &&
    order.status !== "CHO_XAC_NHAN" &&
    order.status !== "DA_THANH_TOAN_CHO_XU_LY"
  ) {
    return {
      ok: false,
      message: "Chỉ có thể từ chối do hàng lỗi khi đơn chưa bàn giao vận chuyển.",
    };
  }

  const cleanReason = reason.trim();
  if (!cleanReason) {
    return {
      ok: false,
      message: "Vui lòng nhập lý do từ chối đơn hàng.",
    };
  }

  const targetSkuCode = defectiveSku || order.items[0]?.sku || "";
  const nowIso = new Date().toISOString();
  const ledgerEntries: StockLedgerEntry[] = [];

  const nextProducts = products.map((prod) => {
    const matching = order.items.filter((i) => i.productId === prod.id);
    if (matching.length === 0) return prod;

    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matching.find((i) => i.sku === s.sku);
        if (!found) return s;

        const actualDefect =
          s.sku === targetSkuCode
            ? Math.min(found.quantity, Math.max(1, defectiveQty))
            : 0;
        const returnToAvail = Math.max(0, found.quantity - actualDefect);

        const nextReserved = Math.max(0, s.reservedStock - found.quantity);
        const nextAvail = s.availableStock + returnToAvail;
        const nextDefect = s.defectiveStock + actualDefect;

        ledgerEntries.push({
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          sku: s.sku,
          productName: prod.name,
          colorName: found.colorName,
          size: s.size,
          bucket: "RESERVED",
          delta: -found.quantity,
          balanceAfter: nextReserved,
          reason: `Nhả tạm giữ do từ chối đơn ${order.id}`,
          referenceId: order.id,
          actorName: staff.fullName,
          actorRole: staff.role,
        });

        if (returnToAvail > 0) {
          ledgerEntries.push({
            id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowIso,
            sku: s.sku,
            productName: prod.name,
            colorName: found.colorName,
            size: s.size,
            bucket: "AVAILABLE",
            delta: returnToAvail,
            balanceAfter: nextAvail,
            reason: `Hoàn hàng đạt chuẩn về kho bán — Đơn ${order.id}`,
            referenceId: order.id,
            actorName: staff.fullName,
            actorRole: staff.role,
          });
        }

        if (actualDefect > 0) {
          ledgerEntries.push({
            id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowIso,
            sku: s.sku,
            productName: prod.name,
            colorName: found.colorName,
            size: s.size,
            bucket: "DEFECTIVE",
            delta: actualDefect,
            balanceAfter: nextDefect,
            reason: `Chuyển hàng lỗi vật lý sang Kho lỗi: ${cleanReason}`,
            referenceId: order.id,
            actorName: staff.fullName,
            actorRole: staff.role,
          });
        }

        return {
          ...s,
          availableStock: nextAvail,
          reservedStock: nextReserved,
          defectiveStock: nextDefect,
        };
      }),
    };
  });

  const nextStatus =
    order.paymentMethod === "COD" ? "DA_HUY_SHOP_TU_CHOI" : "CHO_HOAN_TIEN";

  const recipientEmail =
    order.customerEmail || `${order.address.phone}@customer.humble.vn`;

  const emailSubject = `[${brandConfig.name}] Thông báo từ chối đơn hàng #${order.id}`;
  const emailBody =
    `Kính gửi ${order.address.fullName},\n\n` +
    `Trong quá trình kiểm tra chất lượng trước khi đóng gói đơn #${order.id}, sản phẩm ${targetSkuCode} gặp sự cố: "${cleanReason}".\n` +
    (order.paymentMethod === "QR"
      ? `Đơn hàng đã chuyển sang trạng thái Chờ hoàn tiền. Nhân viên sẽ liên hệ hoàn trả 100% số tiền kèm chứng từ chuyển khoản.\n\n`
      : `Đơn COD đã được hủy để đảm bảo chất lượng sản phẩm.\n\n`) +
    `Trân trọng,\n${brandConfig.name}`;

  const updatedOrder: Order = {
    ...order,
    status: nextStatus,
    cancelReason: cleanReason,
    defectiveSku: targetSkuCode,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    emailNotification: {
      sentAt: nowIso,
      to: recipientEmail,
      subject: emailSubject,
      body: emailBody,
    },
    history: [
      ...order.history,
      {
        status: nextStatus,
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Từ chối đơn do SKU ${targetSkuCode} bị lỗi ("${cleanReason}"), đã chuyển Kho lỗi và gửi Email tới ${recipientEmail}.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_REJECT_DEFECT",
    targetId: order.id,
    reason: cleanReason,
    summary: `Từ chối đơn ${order.id} do SKU ${targetSkuCode} lỗi vật lý; đã gửi email cho khách.`,
  };

  return {
    ok: true,
    updatedOrder,
    nextProducts,
    ledgerEntries,
    auditEntry,
  };
}

/**
 * Xác nhận hoàn tiền (CHỜ HOÀN TIỀN -> ĐÃ HOÀN TIỀN) kèm ảnh chứng từ chuyển khoản bắt buộc.
 */
export function executeStaffConfirmRefund(params: {
  order: Order;
  proofImageUrl: string;
  note?: string;
  staff: SafeStaffUser;
}):
  | { ok: true; updatedOrder: Order; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { order, proofImageUrl, note, staff } = params;

  if (order.status !== "CHO_HOAN_TIEN") {
    return {
      ok: false,
      message: "Đơn hàng phải đang ở trạng thái Chờ hoàn tiền.",
    };
  }

  if (!proofImageUrl.trim()) {
    return {
      ok: false,
      message: "Bắt buộc tải lên ảnh chứng từ chuyển khoản hoàn tiền.",
    };
  }

  const nowIso = new Date().toISOString();
  const cleanNote = note?.trim();

  const updatedOrder: Order = {
    ...order,
    status: "DA_HOAN_TIEN",
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    refundProof: {
      imageUrl: proofImageUrl,
      uploadedAt: nowIso,
      note: cleanNote || undefined,
      staffId: staff.id,
      staffName: staff.fullName,
    },
    history: [
      ...order.history,
      {
        status: "DA_HOAN_TIEN",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Đã hoàn tiền cho khách kèm ảnh chứng từ chuyển khoản${cleanNote ? ` (${cleanNote})` : ""}.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_REFUNDED",
    targetId: order.id,
    reason: cleanNote,
    evidenceImageUrl: proofImageUrl,
    evidenceLabel: "Ảnh chứng từ chuyển khoản hoàn tiền",
    summary: `Hoàn tiền thành công đơn ${order.id} kèm ảnh chứng từ đối soát.`,
  };

  return { ok: true, updatedOrder, auditEntry };
}

/**
 * Hủy đơn khi đang giao (hoặc ĐVVC trả kiện về shop):
 * - Nếu là đơn đã chuyển khoản QR -> nhảy vào tab CHỜ HOÀN TIỀN (CHO_HOAN_TIEN)
 * - Nếu là đơn COD -> nhảy vào tab ĐƠN ĐÃ HỦY (DA_HOAN_TRA)
 */
export function executeStaffReceiveReturnedOrder(params: {
  order: Order;
  reason?: string;
  staff: SafeStaffUser;
}):
  | { ok: true; updatedOrder: Order; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { order, reason, staff } = params;

  if (order.status !== "DANG_GIAO_HANG") {
    return {
      ok: false,
      message: "Chỉ thao tác hủy giao / nhận kiện hoàn khi đơn đang giao.",
    };
  }

  const nowIso = new Date().toISOString();
  const cleanReason =
    reason?.trim() || "Khách không nhận hàng / hủy trong quá trình giao.";
  const isPaidTransfer = order.paymentMethod === "QR";
  const nextStatus = isPaidTransfer ? "CHO_HOAN_TIEN" : "DA_HOAN_TRA";

  const updatedOrder: Order = {
    ...order,
    status: nextStatus,
    cancelReason: cleanReason,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      ...order.history,
      {
        status: nextStatus,
        timestamp: nowIso,
        actorName: staff.fullName,
        note: isPaidTransfer
          ? `Đơn chuyển khoản bị hủy khi đang giao (${cleanReason}) — Chuyển sang Chờ hoàn tiền & chờ kiểm định hàng hoàn.`
          : `Đơn COD bị hủy khi đang giao (${cleanReason}) — Chuyển sang Đơn đã hủy & chờ kiểm định hàng hoàn.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_RETURN_RECEIVED",
    targetId: order.id,
    reason: cleanReason,
    summary: isPaidTransfer
      ? `Hủy giao đơn chuyển khoản ${order.id} — chuyển sang Chờ hoàn tiền.`
      : `Hủy giao đơn COD ${order.id} — chuyển sang Đơn đã hủy.`,
  };

  return { ok: true, updatedOrder, auditEntry };
}

/**
 * Khách yêu cầu hoàn sau khi đơn ĐÃ GIAO THÀNH CÔNG -> Chuyển thẳng sang CHỜ HOÀN TIỀN.
 */
export function executeStaffRequestPostDeliveryReturn(params: {
  order: Order;
  reason?: string;
  staff: SafeStaffUser;
}):
  | { ok: true; updatedOrder: Order; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { order, reason, staff } = params;

  if (order.status !== "GIAO_THANH_CONG") {
    return {
      ok: false,
      message: "Chỉ áp dụng yêu cầu hoàn hàng cho đơn đã giao thành công.",
    };
  }

  const nowIso = new Date().toISOString();
  const cleanReason = reason?.trim() || "Khách yêu cầu hoàn hàng sau khi nhận.";

  const updatedOrder: Order = {
    ...order,
    status: "CHO_HOAN_TIEN",
    cancelReason: cleanReason,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    history: [
      ...order.history,
      {
        status: "CHO_HOAN_TIEN",
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Khách yêu cầu hoàn đơn sau khi đã giao (${cleanReason}) — Chuyển sang Chờ hoàn tiền.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_RETURN_RECEIVED",
    targetId: order.id,
    reason: cleanReason,
    summary: `Tiếp nhận yêu cầu hoàn đơn sau khi giao của đơn ${order.id} — chuyển sang Chờ hoàn tiền.`,
  };

  return { ok: true, updatedOrder, auditEntry };
}

/**
 * Kiểm định chất lượng kiện hàng hoàn (hỗ trợ cả đơn DA_HOAN_TRA lẫn CHO_HOAN_TIEN chưa kiểm hàng):
 * - Bắt buộc chụp/tải ảnh hiện trạng hàng hoàn
 * - Nguyên vẹn -> cộng (+) lại vào Tồn kho khả dụng
 * - Hư hỏng/bẩn -> chuyển (+) vào Kho hàng lỗi
 */
export function executeStaffInspectReturnedOrder(params: {
  products: Product[];
  order: Order;
  conditionImageUrl: string;
  condition: ReturnParcelCondition;
  note?: string;
  staff: SafeStaffUser;
}):
  | {
      ok: true;
      updatedOrder: Order;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, order, conditionImageUrl, condition, note, staff } = params;

  if (order.status !== "DA_HOAN_TRA" && order.status !== "CHO_HOAN_TIEN") {
    return {
      ok: false,
      message: "Đơn hàng không ở trạng thái chờ kiểm định hàng hoàn.",
    };
  }

  if (order.returnInspection) {
    return {
      ok: false,
      message: "Kiện hàng hoàn này đã được kiểm định và cập nhật kho trước đó.",
    };
  }

  if (!conditionImageUrl.trim()) {
    return {
      ok: false,
      message: "Bắt buộc chụp hoặc tải ảnh hiện trạng hàng hoàn trước khi xác nhận.",
    };
  }

  const nowIso = new Date().toISOString();
  const cleanNote = note?.trim();
  const ledgerEntries: StockLedgerEntry[] = [];

  const nextProducts = products.map((prod) => {
    const matching = order.items.filter((i) => i.productId === prod.id);
    if (matching.length === 0) return prod;

    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matching.find((i) => i.sku === s.sku);
        if (!found) return s;

        if (condition === "INTACT") {
          const nextAvail = s.availableStock + found.quantity;
          ledgerEntries.push({
            id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowIso,
            sku: s.sku,
            productName: prod.name,
            colorName: found.colorName,
            size: s.size,
            bucket: "AVAILABLE",
            delta: found.quantity,
            balanceAfter: nextAvail,
            reason: `Hàng hoàn nguyên vẹn — Nhập lại tồn kho khả dụng (Đơn ${order.id})`,
            referenceId: order.id,
            actorName: staff.fullName,
            actorRole: staff.role,
          });
          return {
            ...s,
            availableStock: nextAvail,
          };
        }

        const nextDefect = s.defectiveStock + found.quantity;
        ledgerEntries.push({
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          sku: s.sku,
          productName: prod.name,
          colorName: found.colorName,
          size: s.size,
          bucket: "DEFECTIVE",
          delta: found.quantity,
          balanceAfter: nextDefect,
          reason: `Hàng hoàn bị bẩn/rách/hỏng — Chuyển Kho hàng lỗi (Đơn ${order.id})`,
          referenceId: order.id,
          actorName: staff.fullName,
          actorRole: staff.role,
        });
        return {
          ...s,
          defectiveStock: nextDefect,
        };
      }),
    };
  });

  const conditionText =
    condition === "INTACT"
      ? "Hàng còn nguyên vẹn (đã nhập lại tồn kho khả dụng)"
      : "Hàng bị bẩn/rách/hỏng (đã chuyển vào Kho hàng lỗi)";

  const updatedOrder: Order = {
    ...order,
    handledByStaffId: staff.id,
    handledByStaffName: staff.fullName,
    returnInspection: {
      imageUrl: conditionImageUrl,
      inspectedAt: nowIso,
      condition,
      note: cleanNote || undefined,
      staffId: staff.id,
      staffName: staff.fullName,
    },
    history: [
      ...order.history,
      {
        status: order.status,
        timestamp: nowIso,
        actorName: staff.fullName,
        note: `Kiểm định hàng hoàn: ${conditionText}${cleanNote ? ` — ${cleanNote}` : ""}.`,
      },
    ],
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    actorId: staff.id,
    actorName: staff.fullName,
    actorRole: staff.role,
    actionType: "ONLINE_ORDER_RETURN_INSPECTED",
    targetId: order.id,
    reason: cleanNote,
    evidenceImageUrl: conditionImageUrl,
    evidenceLabel: `Ảnh hiện trạng hàng hoàn (${condition === "INTACT" ? "Nguyên vẹn" : "Hư hỏng/Bẩn"})`,
    summary: `Kiểm định hàng hoàn đơn ${order.id}: ${conditionText}.`,
  };

  return {
    ok: true,
    updatedOrder,
    nextProducts,
    ledgerEntries,
    auditEntry,
  };
}
