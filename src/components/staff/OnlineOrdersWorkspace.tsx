"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  PackageCheck,
  PackageOpen,
  RotateCcw,
  Search,
  Truck,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime, formatVND, ORDER_STATUS_META } from "@/lib/format";
import { Order, ReturnParcelCondition } from "@/types/store";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import {
  generateSampleEvidenceDataUrl,
  readAndCompressImageFile,
} from "./imageUploadHelper";
import { OnlineOrderDetailModal } from "./OnlineOrderDetailModal";

type OnlineFilterTab =
  | "all"
  | "pending"
  | "preparing"
  | "shipping"
  | "returned"
  | "refund_queue"
  | "cancelled"
  | "delivered";

export function OnlineOrdersWorkspace() {
  const {
    orders,
    findSkuDetails,
    confirmQrPaymentWebhook,
    staffAcceptOrder,
    staffShipOrder,
    staffMarkDelivered,
    staffRejectOrderDefect,
    staffConfirmRefund,
    staffReceiveReturn,
    staffRequestPostDeliveryReturn,
    staffInspectReturn,
    showToast,
  } = useStore();

  const [filterTab, setFilterTab] = useState<OnlineFilterTab>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  const [shipOrderTarget, setShipOrderTarget] = useState<Order | null>(null);
  const [carrierName, setCarrierName] = useState("GHN");
  const [trackingCode, setTrackingCode] = useState("");

  const [rejectOrderTarget, setRejectOrderTarget] = useState<Order | null>(
    null
  );
  const [defectSku, setDefectSku] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const [refundOrderTarget, setRefundOrderTarget] = useState<Order | null>(
    null
  );
  const [refundProofImg, setRefundProofImg] = useState("");
  const [refundNote, setRefundNote] = useState("");

  const [inspectReturnTarget, setInspectReturnTarget] = useState<Order | null>(
    null
  );
  const [returnConditionImg, setReturnConditionImg] = useState("");
  const [returnCondition, setReturnCondition] =
    useState<ReturnParcelCondition>("INTACT");
  const [returnNote, setReturnNote] = useState("");

  const onlineOrders = useMemo(
    () => orders.filter((o) => (o.channel ?? "ONLINE") === "ONLINE"),
    [orders]
  );

  const detailOrder = useMemo(
    () => onlineOrders.find((o) => o.id === detailOrderId) ?? null,
    [detailOrderId, onlineOrders]
  );

  const isPendingStatus = (o: Order) =>
    o.status === "CHO_XAC_NHAN" ||
    o.status === "DA_THANH_TOAN_CHO_XU_LY" ||
    o.status === "CHO_THANH_TOAN";

  const isReturnedStatus = (o: Order) =>
    o.status === "DA_HOAN_TRA" ||
    (o.status === "CHO_HOAN_TIEN" &&
      Boolean(o.trackingCode) &&
      !o.returnInspection);

  const isCancelledStatus = (o: Order) =>
    o.status === "DA_HUY_KHACH_HUY" ||
    o.status === "DA_HUY_HET_HAN" ||
    o.status === "DA_HUY_SHOP_TU_CHOI" ||
    o.status === "DA_HOAN_TIEN";

  const counts = useMemo(
    () => ({
      all: onlineOrders.length,
      pending: onlineOrders.filter(isPendingStatus).length,
      preparing: onlineOrders.filter((o) => o.status === "DANG_CHUAN_BI_HANG")
        .length,
      shipping: onlineOrders.filter((o) => o.status === "DANG_GIAO_HANG")
        .length,
      returned: onlineOrders.filter(isReturnedStatus).length,
      refund_queue: onlineOrders.filter((o) => o.status === "CHO_HOAN_TIEN")
        .length,
      cancelled: onlineOrders.filter(isCancelledStatus).length,
      delivered: onlineOrders.filter((o) => o.status === "GIAO_THANH_CONG")
        .length,
    }),
    [onlineOrders]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const list = onlineOrders.filter((o) => {
      const matchTab =
        filterTab === "all"
          ? true
          : filterTab === "pending"
            ? isPendingStatus(o)
            : filterTab === "preparing"
              ? o.status === "DANG_CHUAN_BI_HANG"
              : filterTab === "shipping"
                ? o.status === "DANG_GIAO_HANG"
                : filterTab === "returned"
                  ? isReturnedStatus(o)
                  : filterTab === "refund_queue"
                    ? o.status === "CHO_HOAN_TIEN"
                    : filterTab === "cancelled"
                      ? isCancelledStatus(o)
                      : filterTab === "delivered"
                        ? o.status === "GIAO_THANH_CONG"
                        : true;
      if (!matchTab) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.address.fullName.toLowerCase().includes(q) ||
        o.address.phone.toLowerCase().includes(q) ||
        (o.trackingCode ?? "").toLowerCase().includes(q)
      );
    });

    // Ở tab Chờ duyệt: ưu tiên đơn QR đã thanh toán lên trước để Staff đóng gói sớm
    if (filterTab === "pending") {
      const rank = (o: Order) =>
        o.status === "DA_THANH_TOAN_CHO_XU_LY"
          ? 0
          : o.status === "CHO_XAC_NHAN"
            ? 1
            : 2;
      return [...list].sort((a, b) => rank(a) - rank(b));
    }

    return list;
  }, [filterTab, onlineOrders, orderSearch]);

  const openShipModal = (order: Order) => {
    setShipOrderTarget(order);
    setCarrierName("GHN");
    setTrackingCode(`GHN-${order.id.replace("HN-", "")}VN`);
  };

  const handleConfirmShip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipOrderTarget) return;
    const res = staffShipOrder(shipOrderTarget.id, carrierName, trackingCode);
    if (!res.ok && res.message) {
      showToast(res.message);
      return;
    }
    setShipOrderTarget(null);
  };

  const openRejectModal = (order: Order) => {
    setRejectOrderTarget(order);
    setDefectSku(order.items[0]?.sku ?? "");
    setRejectReason("");
  };

  const handleConfirmRejectDefect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectOrderTarget) return;
    const res = staffRejectOrderDefect({
      orderId: rejectOrderTarget.id,
      defectiveSku: defectSku,
      defectiveQty: 1,
      reason: rejectReason,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setRejectOrderTarget(null);
  };

  const openRefundModal = (order: Order) => {
    setRefundOrderTarget(order);
    setRefundProofImg("");
    setRefundNote("");
  };

  const handleConfirmRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrderTarget) return;
    const res = staffConfirmRefund({
      orderId: refundOrderTarget.id,
      proofImageUrl: refundProofImg,
      note: refundNote,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setRefundOrderTarget(null);
  };

  const openInspectReturnModal = (order: Order) => {
    setInspectReturnTarget(order);
    setReturnConditionImg("");
    setReturnCondition("INTACT");
    setReturnNote("");
  };

  const handleConfirmReturnInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectReturnTarget) return;
    const res = staffInspectReturn({
      orderId: inspectReturnTarget.id,
      conditionImageUrl: returnConditionImg,
      condition: returnCondition,
      note: returnNote,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setInspectReturnTarget(null);
  };

  const tabItems: Array<{
    id: OnlineFilterTab;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "Tất cả", count: counts.all },
    { id: "pending", label: "Chờ duyệt", count: counts.pending },
    { id: "preparing", label: "Đang chuẩn bị", count: counts.preparing },
    { id: "shipping", label: "Đang giao", count: counts.shipping },
    { id: "refund_queue", label: "Chờ hoàn tiền", count: counts.refund_queue },
    { id: "returned", label: "Đã hoàn trả", count: counts.returned },
    { id: "cancelled", label: "Đơn đã hủy", count: counts.cancelled },
    { id: "delivered", label: "Đã giao", count: counts.delivered },
  ];

  return (
    <div className="space-y-4">
      {/* Thanh 7 tab trạng thái + ô tìm kiếm đơn */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap gap-1.5">
          {tabItems.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums ${
                    active
                      ? "bg-[#1A73E8] text-white"
                      : "bg-white text-[#5F6368]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên, SĐT..."
            className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          />
          {orderSearch && (
            <button
              type="button"
              onClick={() => setOrderSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
              aria-label="Xóa tìm kiếm"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Danh sách đơn hàng gọn nhẹ — bấm Chi tiết để xem đầy đủ */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white py-16 px-4 text-center">
          <p className="text-xs font-medium text-[#5F6368]">
            Không có đơn hàng nào.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E8EAED] bg-white divide-y divide-[#ECEEF1] overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const firstItem = order.items[0];
            const liveFirst = firstItem
              ? findSkuDetails(firstItem.sku)
              : null;
            const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);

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
                (order.status === "CHO_HOAN_TIEN" &&
                  Boolean(order.trackingCode)));

            return (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8F9FA] transition-colors"
              >
                {/* Trái: Ảnh đại diện + Mã đơn + Khách + SP */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {firstItem && (
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F1F3F4] border border-[#E8EAED]">
                      <GarmentVisual
                        silhouette={firstItem.silhouette}
                        colorHex={firstItem.colorHex}
                        colorName={firstItem.colorName}
                        imageUrl={
                          firstItem.imageUrl ?? liveFirst?.color.images?.[0]
                        }
                        compact
                        className="h-full w-full"
                      />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#202124]">
                        {order.id}
                      </span>
                      {order.paymentMethod === "QR" ? (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                            order.paidAt ||
                            order.status === "DA_THANH_TOAN_CHO_XU_LY"
                              ? "bg-emerald-600 text-white"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {order.paidAt ||
                          order.status === "DA_THANH_TOAN_CHO_XU_LY"
                            ? "QR • Đã trả tiền"
                            : "QR • Chưa TT"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#F1F3F4] px-2.5 py-0.5 text-[10.5px] font-medium text-[#3C4043]">
                          COD
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      {order.status === "DA_THANH_TOAN_CHO_XU_LY" && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Ưu tiên đóng gói
                        </span>
                      )}
                      {canInspectReturn && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Chờ kiểm hàng
                        </span>
                      )}
                      <span className="text-[11px] text-[#80868B]">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-[#3C4043] truncate">
                      <strong className="text-[#202124]">
                        {order.address.fullName}
                      </strong>{" "}
                      • {order.address.phone} •{" "}
                      {firstItem?.productName}
                      {order.items.length > 1
                        ? ` (+${order.items.length - 1} SP)`
                        : ""}{" "}
                      ({totalQty} món)
                    </p>
                  </div>
                </div>

                {/* Phải: Tổng tiền + Chi tiết + Thao tác chính */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-[#202124] mr-2 tabular-nums">
                    {formatVND(order.totalAmount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setDetailOrderId(order.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Chi tiết</span>
                  </button>

                  {isUnpaidQr && (
                    <button
                      type="button"
                      onClick={() => confirmQrPaymentWebhook(order.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Xác nhận CK</span>
                    </button>
                  )}

                  {canAccept && (
                    <button
                      type="button"
                      onClick={() => staffAcceptOrder(order.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Duyệt đơn</span>
                    </button>
                  )}

                  {isPreparing && (
                    <>
                      <button
                        type="button"
                        onClick={() => openShipModal(order)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>Giao ĐVVC</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openRejectModal(order)}
                        className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Báo lỗi</span>
                      </button>
                    </>
                  )}

                  {isShipping && (
                    <>
                      <button
                        type="button"
                        onClick={() => staffMarkDelivered(order.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#188038] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#137333] cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Đã giao</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => staffReceiveReturn(order.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Hủy giao</span>
                      </button>
                    </>
                  )}

                  {isDelivered && (
                    <button
                      type="button"
                      onClick={() => staffRequestPostDeliveryReturn(order.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-3.5 py-1.5 text-xs font-medium text-orange-900 hover:bg-orange-100 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Yêu cầu hoàn</span>
                    </button>
                  )}

                  {canInspectReturn && (
                    <button
                      type="button"
                      onClick={() => openInspectReturnModal(order)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#202124] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3C4043] cursor-pointer"
                    >
                      <PackageOpen className="h-3.5 w-3.5" />
                      <span>Kiểm hàng hoàn</span>
                    </button>
                  )}

                  {isWaitingRefund && (
                    <button
                      type="button"
                      onClick={() => openRefundModal(order)}
                      className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      <span>Hoàn tiền</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CHI TIẾT ĐƠN HÀNG */}
      {detailOrder && (
        <OnlineOrderDetailModal
          order={detailOrder}
          onClose={() => setDetailOrderId(null)}
          onAccept={staffAcceptOrder}
          onConfirmQrPaid={confirmQrPaymentWebhook}
          onOpenShip={openShipModal}
          onOpenReject={openRejectModal}
          onMarkDelivered={staffMarkDelivered}
          onCancelShipping={staffReceiveReturn}
          onRequestPostDeliveryReturn={staffRequestPostDeliveryReturn}
          onOpenInspectReturn={openInspectReturnModal}
          onOpenRefund={openRefundModal}
        />
      )}

      {/* MODAL BÀN GIAO ĐVVC */}
      {shipOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setShipOrderTarget(null)}
          />
          <form
            onSubmit={handleConfirmShip}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Giao ĐVVC • {shipOrderTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setShipOrderTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                Đơn vị vận chuyển
              </label>
              <select
                value={carrierName}
                onChange={(e) => {
                  const next = e.target.value;
                  setCarrierName(next);
                  setTrackingCode(
                    `${next}-${shipOrderTarget.id.replace("HN-", "")}VN`
                  );
                }}
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 focus:border-[#1A73E8] focus:outline-none"
              >
                <option value="GHN">Giao Hàng Nhanh (GHN)</option>
                <option value="GHTK">Giao Hàng Tiết Kiệm (GHTK)</option>
                <option value="VTP">Viettel Post</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                Mã vận đơn *
              </label>
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 font-mono focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 rounded-full bg-[#1A73E8] py-2.5 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setShipOrderTarget(null)}
                className="rounded-full border border-[#DADCE0] px-5 py-2.5 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL TỪ CHỐI ĐƠN DO HÀNG LỖI */}
      {rejectOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setRejectOrderTarget(null)}
          />
          <form
            onSubmit={handleConfirmRejectDefect}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Từ chối hàng lỗi • {rejectOrderTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setRejectOrderTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                SKU lỗi *
              </label>
              <select
                value={defectSku}
                onChange={(e) => setDefectSku(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 font-mono focus:border-[#1A73E8] focus:outline-none"
              >
                {rejectOrderTarget.items.map((it) => (
                  <option key={it.sku} value={it.sku}>
                    {it.sku} — {it.productName} (Size {it.size})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                Lý do từ chối *
              </label>
              <textarea
                required
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập chi tiết lỗi sản phẩm..."
                className="w-full rounded-xl border border-[#DADCE0] p-3 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!rejectReason.trim()}
                className="flex-1 rounded-full bg-red-600 py-2.5 font-semibold text-white hover:bg-red-700 disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed cursor-pointer"
              >
                Xác nhận từ chối
              </button>
              <button
                type="button"
                onClick={() => setRejectOrderTarget(null)}
                className="rounded-full border border-[#DADCE0] px-5 py-2.5 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL HOÀN TIỀN KÈM ẢNH CHỨNG TỪ */}
      {refundOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setRefundOrderTarget(null)}
          />
          <form
            onSubmit={handleConfirmRefundSubmit}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Hoàn tiền • {refundOrderTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setRefundOrderTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-3.5 space-y-1">
              <p>
                Khách: <strong>{refundOrderTarget.address.fullName}</strong> (
                {refundOrderTarget.address.phone})
              </p>
              <p>
                Số tiền hoàn:{" "}
                <span className="text-base font-bold text-orange-700">
                  {formatVND(refundOrderTarget.totalAmount)}
                </span>
              </p>
            </div>

            <div className="space-y-2">
              <label className="block font-medium text-[#3C4043]">
                Ảnh chứng từ chuyển khoản *
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 font-medium text-[#202124] cursor-pointer hover:bg-[#F1F3F4]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Tải ảnh</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const compressed = await readAndCompressImageFile(f);
                      setRefundProofImg(compressed);
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setRefundProofImg(
                      generateSampleEvidenceDataUrl({
                        title: "BIÊN LAI CHUYỂN KHOẢN HOÀN TIỀN",
                        orderId: refundOrderTarget.id,
                        subtitle: `${formatVND(refundOrderTarget.totalAmount)} - ${refundOrderTarget.address.fullName}`,
                        accentHex: "#0F766E",
                      })
                    )
                  }
                  className="rounded-full border border-dashed border-[#DADCE0] px-3.5 py-2 text-[11px] text-[#5F6368] hover:border-[#1A73E8] hover:text-[#1A73E8] cursor-pointer"
                >
                  Tạo biên lai mẫu
                </button>
              </div>

              {refundProofImg ? (
                <div className="mt-2 rounded-2xl border border-[#E8EAED] p-2 bg-[#F8F9FA]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={refundProofImg}
                    alt="Chứng từ hoàn tiền"
                    className="max-h-48 w-auto mx-auto rounded-xl object-contain"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-red-600">
                  * Bắt buộc tải ảnh chứng từ chuyển khoản trước khi xác nhận.
                </p>
              )}
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                Ghi chú
              </label>
              <input
                type="text"
                value={refundNote}
                onChange={(e) => setRefundNote(e.target.value)}
                placeholder="Mã giao dịch ngân hàng..."
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!refundProofImg}
                className="flex-1 rounded-full bg-[#188038] py-2.5 font-semibold text-white hover:bg-[#137333] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed cursor-pointer"
              >
                Xác nhận đã hoàn tiền
              </button>
              <button
                type="button"
                onClick={() => setRefundOrderTarget(null)}
                className="rounded-full border border-[#DADCE0] px-5 py-2.5 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL KIỂM ĐỊNH HÀNG HOÀN */}
      {inspectReturnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setInspectReturnTarget(null)}
          />
          <form
            onSubmit={handleConfirmReturnInspection}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Kiểm hàng hoàn • {inspectReturnTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setInspectReturnTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block font-medium text-[#3C4043]">
                1. Ảnh chụp hiện trạng hàng hoàn (Bắt buộc) *
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 font-medium text-[#202124] cursor-pointer hover:bg-[#F1F3F4]">
                  <Camera className="h-3.5 w-3.5" />
                  <span>Chụp / Tải ảnh</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const compressed = await readAndCompressImageFile(f);
                      setReturnConditionImg(compressed);
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setReturnConditionImg(
                      generateSampleEvidenceDataUrl({
                        title: "ẢNH HIỆN TRẠNG HÀNG HOÀN",
                        orderId: inspectReturnTarget.id,
                        subtitle:
                          returnCondition === "INTACT"
                            ? "Còn nguyên vẹn"
                            : "Bị bẩn / rách / hỏng",
                        accentHex:
                          returnCondition === "INTACT" ? "#1A73E8" : "#B91C1C",
                      })
                    )
                  }
                  className="rounded-full border border-dashed border-[#DADCE0] px-3.5 py-2 text-[11px] text-[#5F6368] hover:border-[#1A73E8] hover:text-[#1A73E8] cursor-pointer"
                >
                  Tạo ảnh mẫu
                </button>
              </div>

              {returnConditionImg ? (
                <div className="mt-2 rounded-2xl border border-[#E8EAED] p-2 bg-[#F8F9FA]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={returnConditionImg}
                    alt="Ảnh hiện trạng hàng hoàn"
                    className="max-h-44 w-auto mx-auto rounded-xl object-contain"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-red-600">
                  * Bắt buộc chụp hoặc tải ảnh hiện trạng hàng hoàn trước khi xác nhận.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block font-medium text-[#3C4043]">
                2. Phân loại tình trạng sản phẩm *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReturnCondition("INTACT")}
                  className={`rounded-2xl border p-3 text-left cursor-pointer ${
                    returnCondition === "INTACT"
                      ? "border-emerald-600 bg-emerald-50/70"
                      : "border-[#DADCE0] bg-white"
                  }`}
                >
                  <p className="font-semibold text-emerald-900">Còn nguyên vẹn</p>
                  <p className="mt-0.5 text-[11px] text-[#5F6368]">
                    + Cộng lại Tồn khả dụng
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setReturnCondition("DAMAGED")}
                  className={`rounded-2xl border p-3 text-left cursor-pointer ${
                    returnCondition === "DAMAGED"
                      ? "border-red-600 bg-red-50/70"
                      : "border-[#DADCE0] bg-white"
                  }`}
                >
                  <p className="font-semibold text-red-800">Bị bẩn / rách / hỏng</p>
                  <p className="mt-0.5 text-[11px] text-[#5F6368]">
                    Chuyển vào Kho hàng lỗi
                  </p>
                </button>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1.5">
                Ghi chú
              </label>
              <input
                type="text"
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                placeholder="Ghi chú thêm..."
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!returnConditionImg}
                className="flex-1 rounded-full bg-[#1A73E8] py-2.5 font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed cursor-pointer"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setInspectReturnTarget(null)}
                className="rounded-full border border-[#DADCE0] px-5 py-2.5 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
