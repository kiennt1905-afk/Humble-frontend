"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Loader2,
  Lock,
  Truck,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime, formatVND } from "@/lib/format";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import {
  API_ORDER_STATUS_MAP,
  API_PAYMENT_METHOD_LABELS,
  API_PAYMENT_STATUS_MAP,
  ApiMyOrderDetail,
  ApiOrderStatus,
  cancelMyOrderApi,
  fetchMyOrderDetailApi,
} from "@/lib/api/ordersApi";

const CANCELLABLE_STATUSES: ApiOrderStatus[] = [
  "PENDING_PAYMENT",
  "PENDING_CONFIRMATION",
  "PAID_PENDING_PROCESSING",
];

const LOCKED_CANCEL_STATUSES: ApiOrderStatus[] = [
  "PACKING",
  "READY_TO_SHIP",
  "SHIPPING",
];

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params.id;

  const { hydrated, currentUser, findSkuDetails, addToCart, showToast } =
    useStore();

  const [order, setOrder] = useState<ApiMyOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace(`/login?redirect=${encodeURIComponent(`/orders/${orderId}`)}`);
    }
  }, [hydrated, currentUser, orderId, router]);

  useEffect(() => {
    if (!hydrated || !currentUser || !orderId) return;
    const controller = new AbortController();

    fetchMyOrderDetailApi(orderId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setOrder(data);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setOrder(null);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Không thể tải chi tiết đơn hàng."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [hydrated, currentUser, orderId, reloadNonce]);

  const handleReload = () => {
    setLoading(true);
    setErrorMsg(null);
    setReloadNonce((n) => n + 1);
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setCancelError(null);
    setCancelling(true);
    try {
      const res = await cancelMyOrderApi(order.orderId, {
        reason: cancelReason.trim() || undefined,
      });
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              orderStatus: res.orderStatus,
              paymentStatus: res.paymentStatus,
              cancelOrRejectReason: res.reason ?? prev.cancelOrRejectReason,
            }
          : prev
      );
      setConfirmingCancel(false);
      setCancelReason("");
      showToast("Đã hủy đơn hàng thành công.");
    } catch (err: unknown) {
      setCancelError(
        err instanceof Error ? err.message : "Hủy đơn hàng thất bại."
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = () => {
    if (!order) return;
    let added = 0;
    for (const item of order.items) {
      const matched = findSkuDetails(item.skuCodeSnapshot);
      if (!matched) continue;
      const res = addToCart(
        matched.product.id,
        item.skuCodeSnapshot,
        item.quantity
      );
      if (res.ok) added += 1;
    }
    if (added > 0) {
      router.push("/cart");
    } else {
      showToast("Sản phẩm trong đơn hiện không còn khả dụng để mua lại.");
    }
  };

  if (!hydrated || !currentUser || (loading && !order)) {
    return (
      <div className="py-24 text-center space-y-2">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-neutral-400" />
        <p className="text-xs tracking-[0.14em] text-neutral-400 uppercase">
          Đang tải chi tiết đơn hàng...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <p className="text-xs tracking-[0.14em] text-neutral-400 uppercase">
          KHÔNG TÌM THẤY ĐƠN HÀNG
        </p>
        <h1 className="text-lg font-semibold text-[#141413]">
          {errorMsg || "Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn."}
        </h1>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleReload}
            className="border border-[#141413] px-5 py-3 text-xs font-semibold tracking-[0.14em] text-[#141413] uppercase hover:bg-[#FAF9F7] cursor-pointer"
          >
            THỬ LẠI
          </button>
          <Link
            href="/account/orders"
            className="bg-[#141413] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800"
          >
            QUAY LẠI LỊCH SỬ MUA HÀNG
          </Link>
        </div>
      </div>
    );
  }

  const statusMeta = API_ORDER_STATUS_MAP[order.orderStatus] ?? {
    label: order.orderStatus,
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-300",
  };
  const paymentStatusMeta = API_PAYMENT_STATUS_MAP[order.paymentStatus] ?? {
    label: order.paymentStatus,
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
  };
  const paymentMethodLabel =
    API_PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod;

  const canCancel = CANCELLABLE_STATUSES.includes(order.orderStatus);
  const isCancelLocked = LOCKED_CANCEL_STATUSES.includes(order.orderStatus);
  const isCompleted =
    order.orderStatus === "DELIVERED" || order.orderStatus === "COMPLETED";

  const totalAmountNum = Number(order.totalAmount || 0);
  const totalQty = order.items.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Thanh điều hướng quay lại */}
      <div className="mb-5">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] uppercase text-neutral-600 hover:text-[#141413] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Lịch sử mua hàng</span>
        </Link>
      </div>

      {/* Header trạng thái đơn hàng */}
      <div className="border border-[#E6E4DF] bg-white p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase text-[#141413]">
              CHI TIẾT ĐƠN HÀNG
            </h1>
            {(order.shippingProvider || order.trackingCode) && (
              <p className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
                <Truck className="h-3.5 w-3.5 text-neutral-500" />
                {order.shippingProvider && <span>{order.shippingProvider} •</span>}
                {order.trackingCode && (
                  <span>
                    Mã vận đơn:{" "}
                    <strong className="font-mono text-[#141413]">
                      {order.trackingCode}
                    </strong>
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span
              className={`inline-block border px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            <span
              className={`inline-block border px-2.5 py-1.5 text-[11px] font-medium tracking-[0.08em] uppercase ${paymentStatusMeta.badgeClass}`}
            >
              {paymentStatusMeta.label}
            </span>
            {canCancel && !confirmingCancel && (
              <button
                type="button"
                onClick={() => {
                  setConfirmingCancel(true);
                  setCancelError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 border border-red-600 bg-white px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-red-700 uppercase hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Hủy đơn hàng</span>
              </button>
            )}
            {isCompleted && (
              <button
                type="button"
                onClick={handleReorder}
                className="inline-flex items-center justify-center bg-[#141413] px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span>Mua lại</span>
              </button>
            )}
          </div>
        </div>

        {order.cancelOrRejectReason && (
          <div className="border-l-2 border-red-600 bg-red-50/70 px-4 py-2.5 text-xs text-red-800">
            <strong>Lý do hủy / từ chối:</strong> {order.cancelOrRejectReason}
          </div>
        )}

        {canCancel && confirmingCancel && (
          <form
            onSubmit={handleConfirmCancel}
            className="border border-red-200 bg-red-50/40 p-4 space-y-3"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-red-800">
              Xác nhận hủy đơn hàng
            </p>
            {cancelError && (
              <div className="border border-red-200 bg-white px-3 py-2 text-xs text-red-700">
                {cancelError}
              </div>
            )}
            <input
              type="text"
              maxLength={500}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn (VD: Muốn đổi size, đổi địa chỉ giao hàng...)"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2 text-xs focus:border-[#141413] focus:outline-none"
            />
            <div className="flex items-center gap-2.5">
              <button
                type="submit"
                disabled={cancelling}
                className="bg-red-700 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                {cancelling ? "ĐANG HỦY..." : "XÁC NHẬN HỦY"}
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => {
                  setConfirmingCancel(false);
                  setCancelError(null);
                }}
                className="border border-[#D5D2CA] bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-[#141413] cursor-pointer"
              >
                Giữ lại đơn
              </button>
            </div>
          </form>
        )}

        {isCancelLocked && (
          <div className="flex items-center gap-2.5 border border-[#E6E4DF] bg-[#FAF9F7] px-4 py-3 text-xs text-neutral-600">
            <Lock className="h-4 w-4 shrink-0 text-[#141413]" />
            <span>
              Đơn hàng đang được đóng gói hoặc vận chuyển nên không thể hủy trực
              tuyến.
            </span>
          </div>
        )}
      </div>

      {/* Chi tiết sản phẩm & Địa chỉ giao hàng */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="border border-[#E6E4DF] bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.14em] uppercase border-b border-[#EFECE6] pb-3 mb-4 text-[#141413]">
              SẢN PHẨM TRONG ĐƠN ({totalQty})
            </h2>

            <ul className="divide-y divide-[#F0EEE9]">
              {order.items.map((item) => {
                const matched = findSkuDetails(item.skuCodeSnapshot);
                const thumbUrl = matched?.color.images?.[0];
                const unitPrice = Number(item.unitPriceSnapshot || 0);
                return (
                  <li key={item.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#F7F6F3]">
                      <GarmentVisual
                        silhouette={matched?.product.silhouette ?? "shirt"}
                        colorHex={matched?.color.hex ?? "#141413"}
                        colorName={item.colorSnapshot}
                        imageUrl={thumbUrl}
                        compact
                        className="h-full w-full"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm font-medium tracking-[0.04em] uppercase text-[#141413]">
                        {item.productNameSnapshot}
                      </p>
                      <p className="mt-1 text-xs text-neutral-600">
                        {item.colorSnapshot} / Size{" "}
                        <strong className="text-[#141413]">
                          {item.sizeSnapshot}
                        </strong>{" "}
                        ×{" "}
                        <strong className="text-[#141413]">
                          {item.quantity}
                        </strong>
                      </p>
                    </div>

                    <div className="text-right font-sans text-sm font-bold text-[#141413] tabular-nums">
                      {formatVND(unitPrice * item.quantity)}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 border-t border-[#EFECE6] pt-4">
              <div className="flex items-baseline justify-between text-sm font-bold text-[#141413]">
                <span>TỔNG THANH TOÁN ({paymentMethodLabel})</span>
                <span className="font-sans text-base font-bold tabular-nums">
                  {formatVND(totalAmountNum)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 space-y-2 text-xs">
            <h2 className="font-semibold tracking-[0.14em] uppercase border-b border-[#E6E4DF] pb-3 mb-3 text-[#141413]">
              THÔNG TIN GIAO HÀNG
            </h2>
            {order.customerNameSnapshot && (
              <p className="font-semibold text-[#141413]">
                {order.customerNameSnapshot}
              </p>
            )}
            {order.customerPhoneSnapshot && (
              <p className="text-neutral-600">
                SĐT: <span className="font-medium text-[#141413]">{order.customerPhoneSnapshot}</span>
              </p>
            )}
            {order.shippingAddressSnapshot ? (
              <p className="text-neutral-600 leading-relaxed">
                {order.shippingAddressSnapshot}
              </p>
            ) : (
              <p className="text-neutral-400">Chưa có thông tin địa chỉ.</p>
            )}
          </div>

          <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 space-y-2.5 text-xs">
            <h2 className="font-semibold tracking-[0.14em] uppercase border-b border-[#E6E4DF] pb-3 mb-3 text-[#141413]">
              THÔNG TIN THỜI GIAN
            </h2>
            <div className="flex justify-between text-neutral-600">
              <span>Ngày đặt hàng</span>
              <span className="font-medium text-[#141413] tabular-nums">
                {formatDateTime(order.createdAt)}
              </span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>Cập nhật gần nhất</span>
              <span className="font-medium text-[#141413] tabular-nums">
                {formatDateTime(order.updatedAt)}
              </span>
            </div>
            {order.completedAt && (
              <div className="flex justify-between text-neutral-600">
                <span>Hoàn tất lúc</span>
                <span className="font-medium text-[#141413] tabular-nums">
                  {formatDateTime(order.completedAt)}
                </span>
              </div>
            )}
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
        <div className="py-20 text-center text-xs tracking-[0.14em] text-neutral-400 uppercase">
          Đang tải đơn hàng...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
