"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  PackageCheck,
  PackageOpen,
  RotateCcw,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime, formatVND, ORDER_STATUS_META } from "@/lib/format";
import { Order } from "@/types/store";
import { GarmentVisual } from "@/components/product/GarmentVisual";

interface OnlineOrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onAccept: (orderId: string) => void;
  onConfirmQrPaid: (orderId: string) => void;
  onOpenShip: (order: Order) => void;
  onOpenReject: (order: Order) => void;
  onMarkDelivered: (orderId: string) => void;
  onCancelShipping: (orderId: string) => void;
  onRequestPostDeliveryReturn: (orderId: string) => void;
  onOpenInspectReturn: (order: Order) => void;
  onOpenRefund: (order: Order) => void;
}

export function OnlineOrderDetailModal({
  order,
  onClose,
  onAccept,
  onConfirmQrPaid,
  onOpenShip,
  onOpenReject,
  onMarkDelivered,
  onCancelShipping,
  onRequestPostDeliveryReturn,
  onOpenInspectReturn,
  onOpenRefund,
}: OnlineOrderDetailModalProps) {
  const { findSkuDetails } = useStore();
  const meta = ORDER_STATUS_META[order.status];

  const isUnpaidQr = order.status === "CHO_THANH_TOAN";
  const canAccept =
    order.status === "CHO_XAC_NHAN" ||
    order.status === "DA_THANH_TOAN_CHO_XU_LY";
  const isPreparing = order.status === "DANG_CHUAN_BI_HANG";
  const isShipping = order.status === "DANG_GIAO_HANG";
  const isDelivered = order.status === "GIAO_THANH_CONG";
  const isWaitingRefund = order.status === "CHO_HOAN_TIEN";
  const canInspectReturn =
    !order.returnInspection &&
    (order.status === "DA_HOAN_TRA" ||
      (order.status === "CHO_HOAN_TIEN" && Boolean(order.trackingCode)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-5 text-xs">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-mono text-base font-bold text-[#202124]">
                {order.id}
              </h3>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <span className="rounded-full bg-[#F1F3F4] px-2.5 py-0.5 text-[11px] font-medium text-[#3C4043]">
                {order.paymentMethod === "QR" ? "Chuyển khoản QR" : "COD"}
              </span>
            </div>
            <p className="text-[11px] text-[#5F6368]">
              Tạo lúc {formatDateTime(order.createdAt)}
              {order.handledByStaffName
                ? ` • Phụ trách: ${order.handledByStaffName}`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Thông tin người nhận & vận đơn */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#F8F9FA] border border-[#ECEEF1] p-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-[#5F6368] uppercase">
              Người nhận
            </p>
            <p className="font-semibold text-[#202124]">
              {order.address.fullName} • {order.address.phone}
            </p>
            {order.customerEmail && (
              <p className="text-[#5F6368]">{order.customerEmail}</p>
            )}
            <p className="text-[#3C4043]">
              {order.address.streetAddress}, {order.address.ward},{" "}
              {order.address.district}, {order.address.city}
            </p>
            {order.address.note && (
              <p className="text-[#5F6368]">Ghi chú: {order.address.note}</p>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-[#5F6368] uppercase">
              Thanh toán & Vận chuyển
            </p>
            <p className="text-[#3C4043]">
              Tạm tính: <strong>{formatVND(order.subtotal)}</strong> • Ship:{" "}
              <strong>
                {order.shippingFee === 0
                  ? "Miễn phí"
                  : formatVND(order.shippingFee)}
              </strong>
            </p>
            <p className="text-sm font-bold text-[#202124]">
              Tổng cộng: {formatVND(order.totalAmount)}
            </p>
            {order.trackingCode && (
              <p className="text-[#1967D2] font-medium pt-1">
                {order.carrierName ?? "ĐVVC"} • Mã vận đơn:{" "}
                <span className="font-mono font-bold">{order.trackingCode}</span>
              </p>
            )}
            {order.cancelReason && (
              <p className="text-red-700 pt-1">Lý do: {order.cancelReason}</p>
            )}
          </div>
        </div>

        {/* Danh sách sản phẩm & tồn kho 3 ngăn */}
        <div className="space-y-2">
          <p className="font-semibold text-[#202124]">
            Sản phẩm ({order.items.reduce((s, i) => s + i.quantity, 0)})
          </p>
          <div className="divide-y divide-[#ECEEF1] rounded-2xl border border-[#ECEEF1] px-4 py-1">
            {order.items.map((item) => {
              const liveSku = findSkuDetails(item.sku);
              return (
                <div
                  key={item.sku}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F8F9FA] border border-[#E8EAED]">
                      <GarmentVisual
                        silhouette={item.silhouette}
                        colorHex={item.colorHex}
                        colorName={item.colorName}
                        imageUrl={item.imageUrl ?? liveSku?.color.images?.[0]}
                        compact
                        className="h-full w-full"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#202124]">
                        {item.productName}
                      </p>
                      <p className="font-mono text-[11px] text-[#5F6368]">
                        {item.sku} • {item.colorName} • Size {item.size} ×{" "}
                        <strong className="text-[#202124]">
                          {item.quantity}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-[#202124]">
                      {formatVND(item.unitPrice * item.quantity)}
                    </p>
                    {liveSku && (
                      <p className="font-mono text-[10.5px] text-[#5F6368]">
                        Khả dụng: {liveSku.sku.availableStock} • Tạm giữ:{" "}
                        {liveSku.sku.reservedStock} • Lỗi:{" "}
                        {liveSku.sku.defectiveStock}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Email / Kiểm định hàng hoàn / Chứng từ hoàn tiền */}
        {order.emailNotification && (
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5 space-y-1">
            <p className="flex items-center gap-1.5 font-semibold text-red-900">
              <Mail className="h-3.5 w-3.5" />
              <span>Đã gửi Email tới {order.emailNotification.to}</span>
            </p>
            <p className="text-[11px] text-red-800 whitespace-pre-line">
              {order.emailNotification.body}
            </p>
          </div>
        )}

        {order.returnInspection && (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={order.returnInspection.imageUrl}
              alt="Ảnh hiện trạng hàng hoàn"
              className="h-24 w-32 rounded-xl object-cover border border-[#DADCE0]"
            />
            <div className="space-y-1">
              <p className="font-semibold text-[#202124]">
                Kiểm định hàng hoàn
              </p>
              <p className="text-[#3C4043]">
                {order.returnInspection.condition === "INTACT"
                  ? "Còn nguyên vẹn (đã nhập lại kho khả dụng)"
                  : "Bị bẩn/rách/hỏng (đã chuyển Kho hàng lỗi)"}
              </p>
              {order.returnInspection.note && (
                <p className="text-[#5F6368]">
                  Ghi chú: {order.returnInspection.note}
                </p>
              )}
              <p className="text-[11px] text-[#80868B]">
                {order.returnInspection.staffName} •{" "}
                {formatDateTime(order.returnInspection.inspectedAt)}
              </p>
            </div>
          </div>
        )}

        {order.refundProof && (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={order.refundProof.imageUrl}
              alt="Ảnh chứng từ hoàn tiền"
              className="h-24 w-32 rounded-xl object-cover border border-teal-300"
            />
            <div className="space-y-1">
              <p className="font-semibold text-teal-900">
                Chứng từ chuyển khoản hoàn tiền
              </p>
              {order.refundProof.note && (
                <p className="text-teal-800">{order.refundProof.note}</p>
              )}
              <p className="text-[11px] text-teal-700">
                {order.refundProof.staffName} •{" "}
                {formatDateTime(order.refundProof.uploadedAt)}
              </p>
            </div>
          </div>
        )}

        {/* Lịch sử trạng thái */}
        <div className="space-y-2">
          <p className="font-semibold text-[#202124]">Lịch sử đơn hàng</p>
          <div className="space-y-2 rounded-2xl border border-[#ECEEF1] bg-[#F8F9FA] p-3.5">
            {order.history.map((entry, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1A73E8]" />
                <div className="min-w-0">
                  <p className="text-[#202124]">{entry.note}</p>
                  <p className="text-[11px] text-[#80868B]">
                    {formatDateTime(entry.timestamp)}
                    {entry.actorName ? ` • ${entry.actorName}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Các thao tác */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#ECEEF1] pt-4">
          {isUnpaidQr && (
            <button
              type="button"
              onClick={() => {
                onConfirmQrPaid(order.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Xác nhận đã CK</span>
            </button>
          )}

          {canAccept && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReject(order);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-4 py-2 font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Từ chối đơn / Báo lỗi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAccept(order.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                <PackageCheck className="h-3.5 w-3.5" />
                <span>Duyệt đơn</span>
              </button>
            </>
          )}

          {isPreparing && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReject(order);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-4 py-2 font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Từ chối đơn / Báo lỗi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShip(order);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Giao ĐVVC</span>
              </button>
            </>
          )}

          {isShipping && (
            <>
              <button
                type="button"
                onClick={() => {
                  onCancelShipping(order.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Hủy giao</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onMarkDelivered(order.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#188038] px-4 py-2 font-semibold text-white hover:bg-[#137333] cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Đã giao</span>
              </button>
            </>
          )}

          {isDelivered && (
            <button
              type="button"
              onClick={() => {
                onRequestPostDeliveryReturn(order.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-4 py-2 font-medium text-orange-900 hover:bg-orange-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Yêu cầu hoàn</span>
            </button>
          )}

          {canInspectReturn && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInspectReturn(order);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#202124] px-4 py-2 font-semibold text-white hover:bg-[#3C4043] cursor-pointer"
            >
              <PackageOpen className="h-3.5 w-3.5" />
              <span>Kiểm hàng hoàn</span>
            </button>
          )}

          {isWaitingRefund && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRefund(order);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Hoàn tiền</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
