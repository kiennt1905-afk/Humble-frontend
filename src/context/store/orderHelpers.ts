import { brandConfig } from "@/config/brand";
import {
  CartItem,
  Order,
  OrderLineItem,
  PaymentMethod,
  ShippingAddress,
} from "@/types/store";
import { SkuLookupResult } from "./inventoryHelpers";

export type StaffSimulationAction =
  | "STAFF_ACCEPT"
  | "STAFF_SHIP"
  | "STAFF_DELIVERED"
  | "STAFF_REJECT_DEFECT"
  | "STAFF_REFUND_DONE";

/**
 * Kiểm tra tồn kho giỏ hàng và tạo đối tượng Order hoàn chỉnh (COD hoặc VietQR).
 */
export function buildOrderFromCart(params: {
  userId: string;
  customerEmail?: string;
  activeCart: CartItem[];
  address: ShippingAddress;
  paymentMethod: PaymentMethod;
  lookupSku: (skuCode: string) => SkuLookupResult | null;
}): { ok: true; order: Order; lineItems: OrderLineItem[] } | { ok: false; message: string } {
  const { userId, customerEmail, activeCart, address, paymentMethod, lookupSku } = params;

  const lineItems: OrderLineItem[] = [];
  for (const item of activeCart) {
    const details = lookupSku(item.sku);
    if (!details) {
      return { ok: false, message: `Mã SKU ${item.sku} không còn tồn tại.` };
    }
    if (details.sku.availableStock < item.quantity) {
      return {
        ok: false,
        message: `Sản phẩm "${details.product.name}" (${details.color.name} / Size ${details.sku.size}) chỉ còn ${details.sku.availableStock} chiếc khả dụng.`,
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
      quantity: item.quantity,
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
  const shortCode = Math.floor(100000 + Math.random() * 900000);
  const orderId = `HN-${shortCode}`;

  const initialStatus =
    paymentMethod === "COD" ? "CHO_XAC_NHAN" : "CHO_THANH_TOAN";
  const qrExpiresAt =
    paymentMethod === "QR"
      ? new Date(
          now.getTime() + brandConfig.paymentQr.timeoutMinutes * 60 * 1000
        ).toISOString()
      : undefined;

  const newOrder: Order = {
    id: orderId,
    channel: "ONLINE",
    userId,
    customerEmail,
    items: lineItems,
    address,
    paymentMethod,
    subtotal,
    shippingFee,
    totalAmount,
    status: initialStatus,
    createdAt: nowIso,
    qrExpiresAt,
    history: [
      {
        status: initialStatus,
        timestamp: nowIso,
        note:
          paymentMethod === "COD"
            ? "Đặt đơn COD thành công — Đã chuyển số lượng SKU từ Tồn khả dụng sang Tạm giữ (Reserve) và đẩy sang hàng đợi Staff."
            : "Khởi tạo đơn QR trực tuyến — Đã chuyển số lượng SKU sang Tạm giữ (Reserve) kèm thời hạn thanh toán 15 phút.",
      },
    ],
  };

  return { ok: true, order: newOrder, lineItems };
}

/**
 * Xử lý chuyển đổi trạng thái đơn hàng khi mô phỏng thao tác của Staff.
 */
export function computeStaffOrderTransition(
  target: Order,
  action: StaffSimulationAction
):
  | {
      ok: true;
      updatedOrder: Order;
      toastMessage: string;
      stockEffect?: "COMMIT_SHIP" | "MARK_DEFECT";
    }
  | { ok: false; message: string } {
  const nowIso = new Date().toISOString();

  if (action === "STAFF_ACCEPT") {
    if (
      target.status !== "CHO_XAC_NHAN" &&
      target.status !== "DA_THANH_TOAN_CHO_XU_LY"
    ) {
      return {
        ok: false,
        message:
          "Staff chỉ nhận đơn khi đơn ở trạng thái CHỜ XÁC NHẬN hoặc ĐÃ THANH TOÁN - CHỜ XỬ LÝ.",
      };
    }
    return {
      ok: true,
      toastMessage:
        "Mô phỏng Staff: Đã nhận đơn (Nút hủy đơn của khách đã bị khóa).",
      updatedOrder: {
        ...target,
        status: "DANG_CHUAN_BI_HANG",
        history: [
          ...target.history,
          {
            status: "DANG_CHUAN_BI_HANG",
            timestamp: nowIso,
            note: "[Mô phỏng Staff] Nhân viên bấm Nhận đơn — Chuyển sang ĐANG CHUẨN BỊ HÀNG và khóa quyền hủy đơn của khách.",
          },
        ],
      },
    };
  }

  if (action === "STAFF_SHIP") {
    if (target.status !== "DANG_CHUAN_BI_HANG") {
      return {
        ok: false,
        message: "Cần ở trạng thái ĐANG CHUẨN BỊ HÀNG trước khi giao ĐVVC.",
      };
    }
    const tracking = `GHN-${target.id.replace("HN-", "")}VN`;
    return {
      ok: true,
      stockEffect: "COMMIT_SHIP",
      toastMessage: `Mô phỏng Staff: Đã bàn giao ĐVVC (${tracking}).`,
      updatedOrder: {
        ...target,
        status: "DANG_GIAO_HANG",
        trackingCode: tracking,
        history: [
          ...target.history,
          {
            status: "DANG_GIAO_HANG",
            timestamp: nowIso,
            note: `[Mô phỏng Staff] Đã đóng gói & bàn giao ĐVVC (Mã vận đơn: ${tracking}) — Xóa số lượng khỏi Tạm giữ (chốt trừ kho thực tế).`,
          },
        ],
      },
    };
  }

  if (action === "STAFF_DELIVERED") {
    if (target.status !== "DANG_GIAO_HANG") {
      return {
        ok: false,
        message: "Đơn cần đang giao hàng trước khi hoàn tất.",
      };
    }
    return {
      ok: true,
      toastMessage: "Mô phỏng Staff: Đơn đã GIAO THÀNH CÔNG.",
      updatedOrder: {
        ...target,
        status: "GIAO_THANH_CONG",
        history: [
          ...target.history,
          {
            status: "GIAO_THANH_CONG",
            timestamp: nowIso,
            note: "[Mô phỏng Staff / ĐVVC] Khách nhận hàng thành công — Ghi nhận Doanh thu thực.",
          },
        ],
      },
    };
  }

  if (action === "STAFF_REJECT_DEFECT") {
    if (target.status !== "DANG_CHUAN_BI_HANG") {
      return {
        ok: false,
        message:
          "Chỉ từ chối do hàng lỗi khi Staff đang kiểm hàng ở bước Đang chuẩn bị.",
      };
    }
    const nextStatus =
      target.paymentMethod === "COD" ? "DA_HUY_SHOP_TU_CHOI" : "CHO_HOAN_TIEN";

    return {
      ok: true,
      stockEffect: "MARK_DEFECT",
      toastMessage: "Staff đã từ chối đơn do sản phẩm lỗi.",
      updatedOrder: {
        ...target,
        status: nextStatus,
        cancelReason:
          "Phát hiện lỗi vật lý trên sản phẩm khi kiểm hàng đóng gói.",
        history: [
          ...target.history,
          {
            status: nextStatus,
            timestamp: nowIso,
            note:
              target.paymentMethod === "COD"
                ? "Từ chối đơn COD do hàng lỗi — Đã chuyển sản phẩm lỗi sang Kho hàng lỗi, gửi email báo khách và hủy đơn."
                : "Từ chối đơn QR do hàng lỗi — Đã chuyển sản phẩm lỗi sang Kho hàng lỗi và chuyển đơn sang Chờ hoàn tiền.",
          },
        ],
      },
    };
  }

  if (action === "STAFF_REFUND_DONE") {
    if (target.status !== "CHO_HOAN_TIEN") {
      return { ok: false, message: "Đơn cần ở trạng thái CHỜ HOÀN TIỀN." };
    }
    return {
      ok: true,
      toastMessage: "Mô phỏng Staff: Đã cập nhật hoàn tiền thành công.",
      updatedOrder: {
        ...target,
        status: "DA_HOAN_TIEN",
        history: [
          ...target.history,
          {
            status: "DA_HOAN_TIEN",
            timestamp: nowIso,
            note: "[Mô phỏng Staff] Nhân viên đã chuyển khoản hoàn tiền cho khách và tải lên ảnh chứng từ đối soát.",
          },
        ],
      },
    };
  }

  return { ok: false, message: "Thao tác không hợp lệ." };
}
