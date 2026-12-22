"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertOctagon,
  ChevronLeft,
  Lock,
  PackageCheck,
  QrCode,
  RefreshCw,
  Truck,
  Wrench,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  canCustomerCancelOrder,
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
} from "@/lib/format";
import { GarmentVisual } from "@/components/product/GarmentVisual";

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    hydrated,
    orders,
    findSkuDetails,
    cancelOrderByCustomer,
    reorderFromOrder,
    simulateStaffAction,
    showToast,
  } = useStore();

  const [cancelReason, setCancelReason] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  if (!hydrated) {
    return (
      <div className="py-20 text-center font-mono text-xs text-neutral-400 uppercase">
        ĐANG TẢI CHI TIẾT ĐƠN HÀNG...
      </div>
    );
  }

  const order = orders.find((o) => o.id === params.id);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs text-neutral-400 uppercase">
          404 • KHÔNG TÌM THẤY ĐƠN HÀNG
        </p>
        <h1 className="mt-2 text-xl font-bold uppercase">
          Mã đơn hàng không tồn tại
        </h1>
        <Link
          href="/account"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase"
        >
          QUAY LẠI ĐƠN HÀNG CỦA TÔI
        </Link>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const canCancel = canCustomerCancelOrder(order);

  const handleConfirmCancel = () => {
    const res = cancelOrderByCustomer(order.id, cancelReason);
    if (!res.ok && res.message) {
      showToast(res.message);
    }
    setConfirmingCancel(false);
    setCancelReason("");
  };

  const handleReorder = () => {
    const res = reorderFromOrder(order.id);
    if (res.ok) {
      router.push("/checkout");
    } else if (res.message) {
      showToast(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Thanh điều hướng quay lại */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] uppercase text-neutral-600 hover:text-black"
        >
          <ChevronLeft className="h-4 w-4" />
          Danh sách đơn hàng của tôi
        </Link>
        <span className="font-mono text-xs text-neutral-400">
          Đặt lúc {formatDateTime(order.createdAt)}
        </span>
      </div>

      {/* Header trạng thái đơn hàng */}
      <div className="border border-neutral-300 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.18em] text-neutral-400 uppercase">
              MÃ ĐƠN HÀNG • PHƯƠNG THỨC: {order.paymentMethod}
            </p>
            <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-neutral-950">
              {order.id}
            </h1>
            {order.trackingCode && (
              <p className="mt-1 text-xs text-neutral-600">
                Mã vận đơn ĐVVC:{" "}
                <strong className="font-mono">{order.trackingCode}</strong>
              </p>
            )}
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <span
              className={`inline-block border px-3.5 py-1.5 text-xs font-bold tracking-[0.14em] uppercase ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            {order.status === "CHO_THANH_TOAN" && (
              <Link
                href={`/checkout/qr/${order.id}`}
                className="inline-flex items-center gap-1.5 bg-neutral-950 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800"
              >
                <QrCode className="h-3.5 w-3.5" />
                Mở màn hình quét mã QR (15 phút)
              </Link>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-neutral-700">{meta.description}</p>

        {order.cancelReason && (
          <div className="border-l-2 border-red-600 bg-red-50/70 px-4 py-2.5 text-xs text-red-800 space-y-1">
            <p>
              <strong>Lý do hủy / từ chối:</strong> {order.cancelReason}
            </p>
            {order.emailNotification && (
              <p className="text-[11px] text-red-700">
                ✉ Hệ thống đã gửi Email thông báo tới{" "}
                <strong>{order.emailNotification.to}</strong> lúc{" "}
                {formatDateTime(order.emailNotification.sentAt)}.
              </p>
            )}
          </div>
        )}

        {order.refundProof && (
          <div className="flex flex-wrap items-center gap-4 border border-teal-300 bg-teal-50/60 p-4 text-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={order.refundProof.imageUrl}
              alt="Chứng từ hoàn tiền"
              className="h-20 w-28 object-cover border border-teal-800"
            />
            <div className="space-y-1">
              <p className="font-bold uppercase text-teal-900">
                CHỨNG TỪ HOÀN TIỀN TỪ CỬA HÀNG
              </p>
              {order.refundProof.note && (
                <p className="text-teal-800">Ghi chú: {order.refundProof.note}</p>
              )}
              <p className="text-[11px] text-teal-700">
                Xác nhận bởi {order.refundProof.staffName} •{" "}
                {formatDateTime(order.refundProof.uploadedAt)}
              </p>
            </div>
          </div>
        )}

        {/* KHỐI KIỂM SOÁT HỦY ĐƠN CỦA KHÁCH HÀNG (Đúng mốc khóa hủy đơn trong Humble.docx) */}
        <div className="border-t border-neutral-200 pt-5">
          {canCancel ? (
            !confirmingCancel ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-50 border border-neutral-200 p-4">
                <div className="text-xs text-neutral-700">
                  <p className="font-semibold text-neutral-950">
                    Quyền hủy đơn trực tuyến: ĐANG MỞ
                  </p>
                  <p className="mt-0.5 text-neutral-500">
                    {order.status === "DA_THANH_TOAN_CHO_XU_LY"
                      ? "Đơn đã thanh toán QR nhưng Staff chưa nhận đơn. Nếu hủy bây giờ, tồn kho tạm giữ sẽ được nhả lại và đơn chuyển sang CHỜ HOÀN TIỀN."
                      : "Nhân viên chưa nhận đơn này. Nếu bạn hủy, tồn kho Tạm giữ (Reserve) sẽ được nhả ngay về Tồn kho khả dụng."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 border border-red-600 bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-red-700 uppercase hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  <span>{meta.cancelActionLabel ?? "Hủy đơn hàng"}</span>
                </button>
              </div>
            ) : (
              <div className="border border-red-300 bg-red-50/40 p-4 space-y-3">
                <p className="text-xs font-bold uppercase text-red-800">
                  XÁC NHẬN HỦY ĐƠN HÀNG {order.id}
                </p>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy đơn (VD: Muốn đổi size hoặc thay đổi địa chỉ)..."
                  className="w-full border border-neutral-300 bg-white px-3.5 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                />
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    className="bg-red-700 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-red-800 cursor-pointer"
                  >
                    XÁC NHẬN HỦY
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingCancel(false)}
                    className="border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-black cursor-pointer"
                  >
                    Giữ lại đơn
                  </button>
                </div>
              </div>
            )
          ) : order.status === "DANG_CHUAN_BI_HANG" ||
            order.status === "DANG_GIAO_HANG" ? (
            <div className="flex items-center justify-between gap-3 border border-neutral-200 bg-neutral-100 px-4 py-3 text-xs text-neutral-600">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-neutral-800" />
                <span>
                  <strong>Đã khóa quyền hủy đơn:</strong> Nhân viên đã nhận xử lý đơn hàng
                  này nên không thể bấm hủy trực tuyến.
                </span>
              </div>
              <button
                type="button"
                disabled
                className="shrink-0 border border-neutral-300 bg-neutral-200 px-3.5 py-2 text-[11px] font-semibold tracking-[0.12em] text-neutral-400 uppercase cursor-not-allowed"
              >
                HỦY ĐƠN (ĐÃ KHÓA)
              </button>
            </div>
          ) : (
            (order.status === "DA_HUY_HET_HAN" ||
              order.status === "DA_HUY_KHACH_HUY") && (
              <div className="flex items-center justify-between gap-3 border border-neutral-200 bg-neutral-50 px-4 py-3">
                <span className="text-xs text-neutral-600">
                  Bạn muốn đặt lại các sản phẩm trong đơn này?
                </span>
                <button
                  type="button"
                  onClick={handleReorder}
                  className="inline-flex items-center gap-1.5 bg-neutral-950 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đặt lại đơn mới
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Chi tiết sản phẩm & Địa chỉ */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Danh sách SKU đã đặt */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-3 mb-4">
              SẢN PHẨM TRONG ĐƠN ({order.items.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <ul className="divide-y divide-neutral-200">
              {order.items.map((item) => {
                const details = findSkuDetails(item.sku);
                const liveSku = details?.sku;
                const thumbUrl = item.imageUrl ?? details?.color.images?.[0];
                return (
                  <li key={item.sku} className="flex items-start gap-4 py-4">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="h-20 w-16 shrink-0 overflow-hidden bg-[#F7F6F3]"
                    >
                      <GarmentVisual
                        silhouette={item.silhouette}
                        colorHex={item.colorHex}
                        colorName={item.colorName}
                        imageUrl={thumbUrl}
                        compact
                        className="h-full w-full"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="font-display text-sm font-medium tracking-[0.05em] uppercase hover:underline text-[#141413]"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        {item.colorName} / Size <strong>{item.size}</strong> ×{" "}
                        <strong>{item.quantity}</strong>
                      </p>
                      <p className="font-mono text-[11px] text-neutral-400">
                        SKU: {item.sku}
                      </p>
                      {liveSku && (
                        <p className="mt-1 font-mono text-[10px] text-neutral-500 bg-neutral-100 inline-block px-2 py-0.5">
                          Kho hiện tại — Khả dụng: {liveSku.availableStock} | Tạm giữ:{" "}
                          {liveSku.reservedStock} | Kho lỗi: {liveSku.defectiveStock}
                        </p>
                      )}
                    </div>

                    <div className="text-right text-xs font-bold">
                      {formatVND(item.unitPrice * item.quantity)}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Tạm tính</span>
                <span>{formatVND(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Phí vận chuyển</span>
                <span>
                  {order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-bold">
                <span>TỔNG CỘNG ({order.paymentMethod})</span>
                <span>{formatVND(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* BẢNG MÔ PHỎNG STAFF ĐỂ KIỂM THỬ MỐC KHÓA HỦY ĐƠN & BIẾN ĐỘNG TỒN KHO */}
          <div className="border border-dashed border-neutral-400 bg-neutral-50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] uppercase text-neutral-900">
              <Wrench className="h-4 w-4" />
              <span>MÔ PHỎNG THAO TÁC CỦA STAFF (DÀNH CHO KIỂM THỬ LUỒNG)</span>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Dùng các nút dưới đây để đóng vai <strong>Staff (Luồng 2)</strong> xử lý đơn
              này và quan sát nút <strong>Hủy đơn</strong> bị khóa cũng như số lượng{" "}
              <code className="font-mono">Khả dụng / Tạm giữ / Kho lỗi</code> biến động theo
              đúng đặc tả:
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {(order.status === "CHO_XAC_NHAN" ||
                order.status === "DA_THANH_TOAN_CHO_XU_LY") && (
                <button
                  type="button"
                  onClick={() => simulateStaffAction(order.id, "STAFF_ACCEPT")}
                  className="inline-flex items-center gap-1.5 bg-neutral-950 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:bg-neutral-800 cursor-pointer"
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  1. Staff bấm Nhận đơn (Khóa quyền hủy)
                </button>
              )}

              {order.status === "DANG_CHUAN_BI_HANG" && (
                <>
                  <button
                    type="button"
                    onClick={() => simulateStaffAction(order.id, "STAFF_SHIP")}
                    className="inline-flex items-center gap-1.5 bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:bg-indigo-800 cursor-pointer"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    2. Giao ĐVVC (Chốt trừ Tạm giữ)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      simulateStaffAction(order.id, "STAFF_REJECT_DEFECT")
                    }
                    className="inline-flex items-center gap-1.5 border border-red-400 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 uppercase hover:bg-red-50 cursor-pointer"
                  >
                    <AlertOctagon className="h-3.5 w-3.5" />
                    Nhánh S.2.1: Reject do hàng lỗi
                  </button>
                </>
              )}

              {order.status === "DANG_GIAO_HANG" && (
                <button
                  type="button"
                  onClick={() => simulateStaffAction(order.id, "STAFF_DELIVERED")}
                  className="inline-flex items-center gap-1.5 bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:bg-emerald-900 cursor-pointer"
                >
                  3. ĐVVC báo Giao thành công
                </button>
              )}

              {order.status === "CHO_HOAN_TIEN" && (
                <button
                  type="button"
                  onClick={() => simulateStaffAction(order.id, "STAFF_REFUND_DONE")}
                  className="inline-flex items-center gap-1.5 bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:bg-teal-900 cursor-pointer"
                >
                  Staff xác nhận Đã hoàn tiền (Kèm chứng từ)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cột phải: Địa chỉ nhận hàng & Nhật ký trạng thái đơn */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-neutral-200 bg-white p-6 space-y-2.5 text-xs">
            <h2 className="font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-3 mb-3">
              THÔNG TIN GIAO HÀNG
            </h2>
            <p className="font-semibold text-neutral-950">{order.address.fullName}</p>
            <p className="text-neutral-600">SĐT: {order.address.phone}</p>
            <p className="text-neutral-600 leading-relaxed">
              {order.address.streetAddress}, {order.address.ward},{" "}
              {order.address.district}, {order.address.city}
            </p>
            {order.address.note && (
              <p className="border-t border-neutral-100 pt-2 text-neutral-500">
                Ghi chú: {order.address.note}
              </p>
            )}
          </div>

          <div className="border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-3 mb-4">
              LỊCH SỬ TRẠNG THÁI ĐƠN HÀNG
            </h2>
            <ol className="relative border-l border-neutral-300 ml-2 space-y-5">
              {[...order.history].reverse().map((h, index) => (
                <li key={index} className="ml-4">
                  <span
                    className={`absolute -left-1.5 mt-1 h-3 w-3 rounded-full border ${
                      index === 0
                        ? "border-neutral-950 bg-neutral-950"
                        : "border-neutral-400 bg-white"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold uppercase text-neutral-900">
                      {ORDER_STATUS_META[h.status].label}
                    </span>
                    <span className="font-mono text-[10px] text-neutral-400">
                      {formatDateTime(h.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    {h.note}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center font-mono text-xs text-neutral-400 uppercase">
          ĐANG TẢI ĐƠN HÀNG...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
