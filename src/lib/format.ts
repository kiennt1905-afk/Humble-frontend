import { Order, OrderStatus } from "@/types/store";

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + "₫";
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export interface OrderStatusMeta {
  label: string;
  description: string;
  badgeClass: string;
  canCustomerCancel: boolean;
  cancelActionLabel?: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  HOAN_TAT: {
    label: "HOÀN TẤT (POS)",
    description:
      "Đơn bán trực tiếp tại quầy (POS) đã thu tiền thành công, xuất hóa đơn và trừ trực tiếp tồn kho khả dụng.",
    badgeClass: "bg-emerald-900 text-white border-emerald-900",
    canCustomerCancel: false,
  },
  CHO_THANH_TOAN_POS: {
    label: "CHỜ QUÉT QR TẠI QUẦY",
    description:
      "Đã tạo mã QR thanh toán tại quầy POS, đang chờ cổng thanh toán trả Webhook tự động hoàn tất đơn.",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-300",
    canCustomerCancel: false,
  },
  CHO_XAC_NHAN: {
    label: "CHỜ XÁC NHẬN",
    description:
      "Đơn COD đã được ghi nhận và đang tạm giữ tồn kho. Bạn có thể hủy đơn trước khi nhân viên bấm Nhận đơn.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
    canCustomerCancel: true,
    cancelActionLabel: "Hủy đơn hàng",
  },
  CHO_THANH_TOAN: {
    label: "CHỜ THANH TOÁN",
    description:
      "Hệ thống đang tạm giữ tồn kho SKU trong 15 phút để chờ bạn quét mã QR thanh toán.",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-300",
    canCustomerCancel: true,
    cancelActionLabel: "Hủy phiên thanh toán QR",
  },
  DA_THANH_TOAN_CHO_XU_LY: {
    label: "ĐÃ THANH TOÁN - CHỜ XỬ LÝ",
    description:
      "Đã nhận thanh toán qua Webhook. Đơn đang chờ nhân viên nhận xử lý (nếu hủy lúc này đơn sẽ chuyển sang Chờ hoàn tiền).",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
    canCustomerCancel: true,
    cancelActionLabel: "Hủy đơn & Yêu cầu hoàn tiền",
  },
  DANG_CHUAN_BI_HANG: {
    label: "ĐANG CHUẨN BỊ HÀNG",
    description:
      "Nhân viên đã nhận đơn và đang kiểm tra chất lượng / đóng gói sản phẩm. Quyền hủy đơn của khách hàng đã bị khóa.",
    badgeClass: "bg-neutral-900 text-white border-neutral-900",
    canCustomerCancel: false,
  },
  DANG_GIAO_HANG: {
    label: "ĐANG GIAO HÀNG",
    description:
      "Kiện hàng đã bàn giao cho đơn vị vận chuyển bên thứ 3 (đã chốt trừ tồn kho thực tế).",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-300",
    canCustomerCancel: false,
  },
  GIAO_THANH_CONG: {
    label: "GIAO THÀNH CÔNG",
    description: "Đơn hàng đã giao hoàn tất tới tay bạn. Cảm ơn bạn đã đồng hành cùng thương hiệu.",
    badgeClass: "bg-emerald-900 text-white border-emerald-900",
    canCustomerCancel: false,
  },
  DA_HUY_KHACH_HUY: {
    label: "ĐÃ HỦY (KHÁCH HỦY)",
    description:
      "Đơn hàng đã được hủy theo yêu cầu của bạn. Số lượng tạm giữ đã được nhả về tồn kho khả dụng.",
    badgeClass: "bg-neutral-100 text-neutral-600 border-neutral-300",
    canCustomerCancel: false,
  },
  DA_HUY_HET_HAN: {
    label: "ĐÃ HỦY (HẾT HẠN)",
    description:
      "Quá thời hạn 15 phút thanh toán QR (hoặc phiên QR đã đóng). Hệ thống đã tự động nhả tồn kho tạm giữ về khả dụng.",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    canCustomerCancel: false,
  },
  DA_HUY_SHOP_TU_CHOI: {
    label: "ĐÃ HỦY (SHOP TỪ CHỐI)",
    description:
      "Sản phẩm cuối cùng phát hiện lỗi vật lý khi kiểm hàng đóng gói. Cửa hàng đã gửi thông báo lý do qua email.",
    badgeClass: "bg-red-50 text-red-800 border-red-300",
    canCustomerCancel: false,
  },
  CHO_HOAN_TIEN: {
    label: "CHỜ HOÀN TIỀN",
    description:
      "Tồn kho tạm giữ đã được nhả lại. Nhân viên đang xử lý chuyển khoản hoàn tiền và cập nhật chứng từ đối soát.",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-300",
    canCustomerCancel: false,
  },
  DA_HOAN_TIEN: {
    label: "ĐÃ HOÀN TIỀN",
    description: "Cửa hàng đã hoàn tất chuyển khoản hoàn tiền cho đơn hàng này.",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-300",
    canCustomerCancel: false,
  },
  DA_HOAN_TRA: {
    label: "ĐÃ HOÀN TRẢ",
    description: "Kiện hàng giao không thành công và đã được hoàn trả về kho cửa hàng.",
    badgeClass: "bg-neutral-200 text-neutral-700 border-neutral-400",
    canCustomerCancel: false,
  },
};

export function canCustomerCancelOrder(order: Order): boolean {
  return ORDER_STATUS_META[order.status].canCustomerCancel;
}
