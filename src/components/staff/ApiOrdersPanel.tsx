"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Loader2,
  Package,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  API_ORDER_STATUS_LIST,
  API_ORDER_STATUS_MAP,
  API_PAYMENT_METHOD_LABELS,
  API_PAYMENT_STATUS_MAP,
  ApiOrderListItem,
  ApiOrderStatus,
  confirmOrderPackingApi,
  deliverOrderApi,
  doneOrderPackingApi,
  fetchOrders,
  returnOrderApi,
  shipOrderApi,
} from "@/lib/api/ordersApi";
import { formatDateTime, formatVND } from "@/lib/format";

const PAGE_LIMIT = 10;

type ChannelTab = "online" | "pos";

const ONLINE_STATUS_KEYS: ApiOrderStatus[] = [
  "PENDING_CONFIRMATION",
  "PENDING_PAYMENT",
  "PAID_PENDING_PROCESSING",
  "PACKING",
  "READY_TO_SHIP",
  "SHIPPING",
  "DELIVERED",
  "RETURNED",
];

const POS_STATUS_KEYS: ApiOrderStatus[] = ["PENDING_PAYMENT", "COMPLETED"];

export function ApiOrdersPanel() {
  const { showToast } = useStore();
  const [channelTab, setChannelTab] = useState<ChannelTab>("online");
  const [selectedStatus, setSelectedStatus] = useState<ApiOrderStatus | null>(
    null
  );
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  const [orders, setOrders] = useState<ApiOrderListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ApiOrderListItem | null>(
    null
  );
  const [actingOrderId, setActingOrderId] = useState<string | null>(null);
  const [shipTarget, setShipTarget] = useState<ApiOrderListItem | null>(null);
  const [shippingProvider, setShippingProvider] = useState("GHN");
  const [trackingCode, setTrackingCode] = useState("");
  const [returnTarget, setReturnTarget] = useState<ApiOrderListItem | null>(
    null
  );
  const [returnReason, setReturnReason] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    const isOnlineOrder = channelTab === "online";

    fetchOrders(
      {
        page,
        limit: PAGE_LIMIT,
        isOnlineOrder,
        orderStatus: selectedStatus,
      },
      controller.signal
    )
      .then((res) => {
        if (!mounted) return;
        setOrders(res.orders);
        setTotal(res.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!mounted || controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách đơn hàng từ server."
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [channelTab, page, reloadNonce, selectedStatus]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(q) ||
        o.orderId.toLowerCase().includes(q) ||
        o.orderStatus.toLowerCase().includes(q) ||
        o.paymentMethod.toLowerCase().includes(q) ||
        o.paymentStatus.toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  const handleSelectStatus = (status: ApiOrderStatus | null) => {
    if (status === selectedStatus && page === 1) return;
    setSelectedStatus(status);
    setPage(1);
    setLoading(true);
  };

  const handleSelectChannel = (next: ChannelTab) => {
    if (next === channelTab) return;
    setChannelTab(next);
    setSelectedStatus(null);
    setPage(1);
    setLoading(true);
  };

  const visibleStatusList = useMemo(() => {
    const allowed =
      channelTab === "pos" ? POS_STATUS_KEYS : ONLINE_STATUS_KEYS;
    return API_ORDER_STATUS_LIST.filter((item) =>
      allowed.includes(item.status)
    );
  }, [channelTab]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const canConfirmPacking = (order: ApiOrderListItem) =>
    order.orderStatus === "PENDING_CONFIRMATION" ||
    order.orderStatus === "PAID_PENDING_PROCESSING";

  const canDonePacking = (order: ApiOrderListItem) =>
    order.orderStatus === "PACKING";

  const canShip = (order: ApiOrderListItem) =>
    order.orderStatus === "READY_TO_SHIP";

  const canDeliverOrReturn = (order: ApiOrderListItem) =>
    order.orderStatus === "SHIPPING";

  const reloadList = () => {
    setSelectedOrder(null);
    setLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const handleConfirmPacking = async (order: ApiOrderListItem) => {
    if (actingOrderId) return;
    setActingOrderId(order.orderId);
    try {
      await confirmOrderPackingApi(order.orderId);
      showToast(`Đã xác nhận đóng gói cho đơn ${order.orderCode}.`);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Xác nhận gói hàng thất bại."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const handleDonePacking = async (order: ApiOrderListItem) => {
    if (actingOrderId) return;
    setActingOrderId(order.orderId);
    try {
      await doneOrderPackingApi(order.orderId);
      showToast(`Đơn ${order.orderCode} đã đóng gói xong (Sẵn sàng giao).`);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : "Cập nhật đóng gói xong thất bại."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const openShipModal = (order: ApiOrderListItem) => {
    setShipTarget(order);
    setShippingProvider("GHN");
    setTrackingCode(`GHN${order.orderId.padStart(6, "0")}`);
  };

  const handleConfirmShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipTarget || actingOrderId) return;
    if (!shippingProvider.trim() || !trackingCode.trim()) {
      showToast("Vui lòng nhập đơn vị vận chuyển và mã vận đơn.");
      return;
    }
    setActingOrderId(shipTarget.orderId);
    try {
      await shipOrderApi(shipTarget.orderId, {
        shippingProvider,
        trackingCode,
      });
      showToast(`Đã bàn giao đơn ${shipTarget.orderCode} cho ${shippingProvider}.`);
      setShipTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Bàn giao vận chuyển thất bại."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const handleDeliverOrder = async (order: ApiOrderListItem) => {
    if (actingOrderId) return;
    setActingOrderId(order.orderId);
    try {
      await deliverOrderApi(order.orderId);
      showToast(`Đơn ${order.orderCode} đã chuyển sang Đã giao.`);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Xác nhận đã giao thất bại."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const openReturnModal = (order: ApiOrderListItem) => {
    setReturnTarget(order);
    setReturnReason("");
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget || actingOrderId) return;
    setActingOrderId(returnTarget.orderId);
    try {
      await returnOrderApi(returnTarget.orderId, {
        reason: returnReason.trim() || undefined,
      });
      showToast(`Đã xác nhận hoàn hàng cho đơn ${returnTarget.orderCode}.`);
      setReturnTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Xác nhận hoàn hàng thất bại."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const renderOrderActionButtons = (order: ApiOrderListItem) => {
    const busy = actingOrderId === order.orderId;
    return (
      <>
        {canConfirmPacking(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleConfirmPacking(order)}
            className="inline-flex items-center gap-1 rounded-full bg-[#1A73E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PackageCheck className="h-3.5 w-3.5" />
            )}
            <span>Xác nhận gói hàng</span>
          </button>
        )}

        {canDonePacking(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDonePacking(order)}
            className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Package className="h-3.5 w-3.5" />
            )}
            <span>Đóng gói xong</span>
          </button>
        )}

        {canShip(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => openShipModal(order)}
            className="inline-flex items-center gap-1 rounded-full bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>Giao ĐVVC</span>
          </button>
        )}

        {canDeliverOrReturn(order) && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDeliverOrder(order)}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Đã giao</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => openReturnModal(order)}
              className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Hoàn hàng</span>
            </button>
          </>
        )}
      </>
    );
  };

  return (
    <div className="space-y-4">
      {/* Tách riêng 2 tab: Đơn hàng Online & Đơn tại quầy (POS) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAED]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleSelectChannel("online")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              channelTab === "online"
                ? "border-[#1A73E8] text-[#1A73E8]"
                : "border-transparent text-[#5F6368] hover:text-[#202124]"
            }`}
          >
            <Globe className="h-4 w-4" />
            <span>Đơn hàng Online</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectChannel("pos")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              channelTab === "pos"
                ? "border-[#1A73E8] text-[#1A73E8]"
                : "border-transparent text-[#5F6368] hover:text-[#202124]"
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Đơn tại quầy (POS)</span>
          </button>
        </div>

        <span className="pb-2 text-xs text-[#5F6368] tabular-nums">
          Tổng ({channelTab === "online" ? "Online" : "POS"}):{" "}
          <strong className="text-[#202124]">{total}</strong> đơn
        </span>
      </div>

      {/* Thanh lọc trạng thái + tìm kiếm + làm mới */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectStatus(null)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === null
                  ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              Tất cả
            </button>

            {visibleStatusList.map((item) => {
              const active = selectedStatus === item.status;
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => handleSelectStatus(item.status)}
                  title={item.status}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                      : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã đơn, orderId..."
                className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-1.5 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Làm mới</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-white px-3 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* Bảng danh sách đơn hàng hiển thị đầy đủ các trường */}
      {loading ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white p-6 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-14 rounded-xl bg-[#F1F3F4]" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white py-16 px-4 text-center">
          <p className="text-xs font-medium text-[#5F6368]">
            Không có đơn hàng nào
            {selectedStatus
              ? ` ở trạng thái "${API_ORDER_STATUS_MAP[selectedStatus].label}" (${selectedStatus})`
              : ""}
            .
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8EAED] bg-[#F8F9FA] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5F6368]">
                <tr>
                  <th className="px-4 py-3">Mã đơn / ID</th>
                  <th className="px-4 py-3">Kênh</th>
                  <th className="px-4 py-3">Trạng thái đơn</th>
                  <th className="px-4 py-3">Thanh toán</th>
                  <th className="px-4 py-3 text-right">Tổng tiền</th>
                  <th className="px-4 py-3">Tạo lúc</th>
                  <th className="px-4 py-3">Cập nhật / Hạn</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {filteredOrders.map((order) => {
                  const statusMeta = API_ORDER_STATUS_MAP[order.orderStatus] ?? {
                    label: order.orderStatus,
                    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const payMeta = API_PAYMENT_STATUS_MAP[order.paymentStatus] ?? {
                    label: order.paymentStatus,
                    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const payMethodLabel =
                    API_PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                    order.paymentMethod;
                  const totalNum = Number(order.totalAmount) || 0;

                  return (
                    <tr
                      key={order.orderId}
                      className="hover:bg-[#F8F9FA] transition-colors"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-mono font-bold text-[#202124]">
                          {order.orderCode}
                        </p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-[#80868B]">
                          ID: {order.orderId}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                            order.isOnlineOrder
                              ? "bg-blue-50 text-blue-700"
                              : "bg-purple-50 text-purple-700"
                          }`}
                        >
                          {order.channel}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-[#80868B]">
                          {order.orderStatus}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top space-y-1">
                        <p className="font-medium text-[#202124]">
                          {payMethodLabel}
                        </p>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${payMeta.badgeClass}`}
                        >
                          {payMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right font-bold text-[#202124] tabular-nums whitespace-nowrap">
                        {formatVND(totalNum)}
                      </td>

                      <td className="px-4 py-3.5 align-top text-[#3C4043] whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 align-top text-[11px] text-[#5F6368] space-y-0.5 whitespace-nowrap">
                        <p>Cập nhật: {formatDateTime(order.updatedAt)}</p>
                        {order.completedAt && (
                          <p className="text-emerald-700">
                            Hoàn tất: {formatDateTime(order.completedAt)}
                          </p>
                        )}
                        {order.expiresAt && (
                          <p className="text-amber-700">
                            Hết hạn: {formatDateTime(order.expiresAt)}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {renderOrderActionButtons(order)}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Chi tiết</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Phân trang */}
          {total > PAGE_LIMIT && (
            <div className="flex items-center justify-between border-t border-[#ECEEF1] px-4 py-3 text-xs text-[#5F6368]">
              <span>
                Trang <strong className="text-[#202124]">{page}</strong> /{" "}
                {totalPages} ({total} đơn)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p + 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 cursor-pointer"
                >
                  <span>Sau</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal xem đầy đủ mọi field của 1 đơn hàng từ API */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Chi tiết đơn hàng
                </h3>
                <p className="mt-0.5 font-mono text-xs text-[#5F6368]">
                  {selectedOrder.orderCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Order ID
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#202124] break-all">
                  {selectedOrder.orderId}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Order Code
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#202124] break-all">
                  {selectedOrder.orderCode}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Kênh bán (channel / isOnlineOrder)
                </dt>
                <dd className="mt-0.5 font-semibold text-[#202124]">
                  {selectedOrder.channel} (
                  {selectedOrder.isOnlineOrder ? "Online" : "POS"})
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Trạng thái đơn (orderStatus)
                </dt>
                <dd className="mt-0.5 font-semibold text-[#202124]">
                  {API_ORDER_STATUS_MAP[selectedOrder.orderStatus]?.label ??
                    selectedOrder.orderStatus}{" "}
                  <span className="font-mono text-[10.5px] text-[#5F6368]">
                    ({selectedOrder.orderStatus})
                  </span>
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Phương thức thanh toán
                </dt>
                <dd className="mt-0.5 font-semibold text-[#202124]">
                  {API_PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod] ??
                    selectedOrder.paymentMethod}{" "}
                  ({selectedOrder.paymentMethod})
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Trạng thái thanh toán
                </dt>
                <dd className="mt-0.5 font-semibold text-[#202124]">
                  {API_PAYMENT_STATUS_MAP[selectedOrder.paymentStatus]?.label ??
                    selectedOrder.paymentStatus}{" "}
                  ({selectedOrder.paymentStatus})
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Tổng tiền (totalAmount)
                </dt>
                <dd className="mt-0.5 font-bold text-[#202124]">
                  {formatVND(Number(selectedOrder.totalAmount) || 0)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Ngày tạo (createdAt)
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124]">
                  {formatDateTime(selectedOrder.createdAt)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Cập nhật lúc (updatedAt)
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124]">
                  {formatDateTime(selectedOrder.updatedAt)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Hoàn tất lúc (completedAt)
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124]">
                  {selectedOrder.completedAt
                    ? formatDateTime(selectedOrder.completedAt)
                    : "—"}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3 sm:col-span-2">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Hết hạn thanh toán (expiresAt)
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124]">
                  {selectedOrder.expiresAt
                    ? formatDateTime(selectedOrder.expiresAt)
                    : "—"}
                </dd>
              </div>
            </dl>

            {(canConfirmPacking(selectedOrder) ||
              canDonePacking(selectedOrder) ||
              canShip(selectedOrder) ||
              canDeliverOrReturn(selectedOrder)) && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-[#ECEEF1] pt-3">
                {renderOrderActionButtons(selectedOrder)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal bàn giao ĐVVC (PATCH /api/v1/orders/:orderId/shipping) */}
      {shipTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleConfirmShip}
            className="w-full max-w-md rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Bàn giao đơn vị vận chuyển
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6368]">
                  {shipTarget.orderCode} (ID: {shipTarget.orderId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShipTarget(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                  Đơn vị vận chuyển (shippingProvider) *
                </label>
                <input
                  type="text"
                  required
                  value={shippingProvider}
                  onChange={(e) => setShippingProvider(e.target.value)}
                  placeholder="VD: GHN, GHTK, Viettel Post"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                  Mã vận đơn (trackingCode) *
                </label>
                <input
                  type="text"
                  required
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="VD: GHN123456789"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShipTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actingOrderId === shipTarget.orderId}
                className="inline-flex items-center gap-1.5 rounded-full bg-cyan-700 px-5 py-2 font-semibold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer"
              >
                {actingOrderId === shipTarget.orderId ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Truck className="h-3.5 w-3.5" />
                )}
                <span>Xác nhận giao ĐVVC</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal hoàn hàng (PATCH /api/v1/orders/:orderId/return) */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleConfirmReturn}
            className="w-full max-w-md rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Xác nhận hoàn hàng
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6368]">
                  {returnTarget.orderCode} (ID: {returnTarget.orderId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                Lý do hoàn hàng (tùy chọn)
              </label>
              <textarea
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="VD: Khách từ chối nhận hàng / không liên lạc được..."
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actingOrderId === returnTarget.orderId}
                className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
              >
                {actingOrderId === returnTarget.orderId ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                <span>Xác nhận hoàn hàng</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
