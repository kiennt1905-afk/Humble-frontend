"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  PhoneCall,
  RotateCcw,
  Search,
  Store,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ApiOrderListItem,
  ApiOrderStatus,
  ApiPaymentMethod,
  ApiPaymentStatus,
  cancelOrderByStaffApi,
  confirmOrderPackingApi,
  deliverOrderApi,
  doneOrderPackingApi,
  fetchOrders,
  returnOrderApi,
  shipOrderApi,
} from "@/lib/api/ordersApi";
import { formatDateTime, formatVND } from "@/lib/format";

const PAGE_LIMIT = 10;

type ChannelTab = "pos" | "online";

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

const ORDER_STATUS_EN: Record<
  ApiOrderStatus,
  { label: string; badgeClass: string }
> = {
  PENDING_CONFIRMATION: {
    label: "Pending Confirmation",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  PENDING_PAYMENT: {
    label: "Pending Payment",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  PAID_PENDING_PROCESSING: {
    label: "Paid • Pending",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  PACKING: {
    label: "Packing",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  READY_TO_SHIP: {
    label: "Ready to Ship",
    badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
  },
  SHIPPING: {
    label: "Shipping",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  DELIVERED: {
    label: "Delivered",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
  },
  RETURNED: {
    label: "Returned",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  CANCELLED_BY_CUSTOMER: {
    label: "Customer Cancelled",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-300",
  },
  CANCELLED_EXPIRED: {
    label: "Expired",
    badgeClass: "bg-neutral-100 text-neutral-600 border-neutral-300",
  },
  REJECTED_BY_SHOP: {
    label: "Shop Rejected",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
};

const PAYMENT_STATUS_EN: Record<
  ApiPaymentStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  UNPAID: {
    label: "Unpaid",
    dotClass: "bg-neutral-400",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
  PAID: {
    label: "Paid",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  REFUND_PENDING: {
    label: "Refund Pending",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  REFUNDED: {
    label: "Refunded",
    dotClass: "bg-purple-500",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
};

const PAYMENT_METHOD_EN: Record<ApiPaymentMethod, string> = {
  COD: "COD",
  QR_TRANSFER: "QR Transfer",
  CASH: "Cash",
};

function shortenOrderCode(code: string): string {
  if (code.length <= 16) return code;
  return `${code.slice(0, 12)}…${code.slice(-4)}`;
}

export function ApiOrdersPanel() {
  const { showToast } = useStore();
  const [channelTab, setChannelTab] = useState<ChannelTab>("pos");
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
  const [packConfirmTarget, setPackConfirmTarget] =
    useState<ApiOrderListItem | null>(null);
  const [confirmedCustomerCall, setConfirmedCustomerCall] = useState(false);
  const [cancelAfterCallMode, setCancelAfterCallMode] = useState(false);
  const [staffCancelStatus, setStaffCancelStatus] = useState<
    "CANCELLED_BY_CUSTOMER" | "REJECTED_BY_SHOP"
  >("CANCELLED_BY_CUSTOMER");
  const [staffCancelReason, setStaffCancelReason] = useState("");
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
            : "Unable to load orders from server."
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
    return allowed.map((status) => ({
      status,
      label: ORDER_STATUS_EN[status].label,
    }));
  }, [channelTab]);

  const canConfirmPacking = (order: ApiOrderListItem) =>
    order.orderStatus === "PENDING_CONFIRMATION" ||
    order.orderStatus === "PAID_PENDING_PROCESSING";

  const canDonePacking = (order: ApiOrderListItem) =>
    order.orderStatus === "PACKING";

  const canShip = (order: ApiOrderListItem) =>
    order.orderStatus === "READY_TO_SHIP";

  const canDeliver = (order: ApiOrderListItem) =>
    order.orderStatus === "SHIPPING";

  const canReturn = (order: ApiOrderListItem) =>
    order.orderStatus === "SHIPPING" || order.orderStatus === "DELIVERED";

  const reloadList = () => {
    setSelectedOrder(null);
    setLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const openPackConfirmModal = (order: ApiOrderListItem) => {
    setPackConfirmTarget(order);
    setConfirmedCustomerCall(false);
    setCancelAfterCallMode(false);
    setStaffCancelStatus("CANCELLED_BY_CUSTOMER");
    setStaffCancelReason("");
  };

  const handleConfirmPacking = async (order: ApiOrderListItem) => {
    if (actingOrderId) return;
    setActingOrderId(order.orderId);
    try {
      await confirmOrderPackingApi(order.orderId);
      showToast(`Confirmed packing for order #${order.orderId}.`);
      setPackConfirmTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to confirm packing."
      );
    } finally {
      setActingOrderId(null);
    }
  };

  const handleStaffCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packConfirmTarget || actingOrderId) return;
    if (!staffCancelReason.trim()) {
      showToast("Please enter a cancellation reason.");
      return;
    }
    setActingOrderId(packConfirmTarget.orderId);
    try {
      await cancelOrderByStaffApi(packConfirmTarget.orderId, {
        orderStatus: staffCancelStatus,
        reason: staffCancelReason.trim(),
      });
      showToast(`Cancelled order #${packConfirmTarget.orderId}.`);
      setPackConfirmTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to cancel order."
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
      showToast(`Order #${order.orderId} is now Ready to Ship.`);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to mark packing complete."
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
      showToast("Please enter shipping provider and tracking code.");
      return;
    }
    setActingOrderId(shipTarget.orderId);
    try {
      await shipOrderApi(shipTarget.orderId, {
        shippingProvider,
        trackingCode,
      });
      showToast(
        `Handed order #${shipTarget.orderId} over to ${shippingProvider}.`
      );
      setShipTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to ship order."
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
      showToast(`Order #${order.orderId} marked as Delivered.`);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to mark delivered."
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
      showToast(`Order #${returnTarget.orderId} marked as Returned.`);
      setReturnTarget(null);
      reloadList();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to return order."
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
            onClick={() => openPackConfirmModal(order)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PackageCheck className="h-3.5 w-3.5" />
            )}
            <span>Confirm Pack</span>
          </button>
        )}

        {canDonePacking(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDonePacking(order)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Package className="h-3.5 w-3.5" />
            )}
            <span>Done Packing</span>
          </button>
        )}

        {canShip(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => openShipModal(order)}
            className="inline-flex items-center gap-1.5 rounded-full bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>Ship</span>
          </button>
        )}

        {canDeliver(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDeliverOrder(order)}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>Deliver</span>
          </button>
        )}

        {canReturn(order) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => openReturnModal(order)}
            className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Return</span>
          </button>
        )}
      </>
    );
  };

  return (
    <div className="space-y-4">
      {/* Channel tabs: POS Orders on the left, Online Orders on the right */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAED]">
        <div className="flex items-center gap-1">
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
            <span>POS Orders</span>
          </button>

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
            <span>Online Orders</span>
          </button>
        </div>

        <span className="pb-2 text-xs text-[#5F6368] tabular-nums">
          Total: <strong className="text-[#202124]">{total}</strong> orders
        </span>
      </div>

      {/* Status filter pills + Search */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectStatus(null)}
              className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === null
                  ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              All
            </button>

            {visibleStatusList.map((item) => {
              const active = selectedStatus === item.status;
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => handleSelectStatus(item.status)}
                  className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID or code..."
              className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-1.5 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadNonce((n) => n + 1);
            }}
            className="underline font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Clean, focused Order Table */}
      {loading ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white p-6 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-xl bg-[#F1F3F4]" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white py-16 px-4 text-center">
          <p className="text-xs font-medium text-[#5F6368]">
            No orders found
            {selectedStatus
              ? ` in "${ORDER_STATUS_EN[selectedStatus].label}"`
              : ""}
            .
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8EAED] bg-[#F8F9FA] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5F6368]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {filteredOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_EN[order.orderStatus] ?? {
                    label: order.orderStatus,
                    badgeClass:
                      "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const payMeta = PAYMENT_STATUS_EN[order.paymentStatus] ?? {
                    label: order.paymentStatus,
                    dotClass: "bg-neutral-400",
                    badgeClass:
                      "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const payMethodLabel =
                    PAYMENT_METHOD_EN[order.paymentMethod] ??
                    order.paymentMethod;
                  const totalNum = Number(order.totalAmount) || 0;

                  return (
                    <tr
                      key={order.orderId}
                      className="hover:bg-[#F8F9FA] transition-colors"
                    >
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="font-semibold text-[#202124]">
                          #{order.orderId}
                        </span>
                        <p
                          title={order.orderCode}
                          className="mt-0.5 font-mono text-[11px] text-[#80868B]"
                        >
                          {shortenOrderCode(order.orderCode)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#202124]">
                            {payMethodLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#5F6368]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${payMeta.dotClass}`}
                            />
                            {payMeta.label}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-right font-sans font-bold text-[#202124] tabular-nums whitespace-nowrap">
                        {formatVND(totalNum)}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-[#5F6368] tabular-nums whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {renderOrderActionButtons(order)}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {total > PAGE_LIMIT && (
            <div className="flex items-center justify-between border-t border-[#ECEEF1] px-4 py-3 text-xs text-[#5F6368]">
              <span className="tabular-nums">
                Page <strong className="text-[#202124]">{page}</strong> /{" "}
                {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-label="Previous page"
                  title="Previous page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p + 1);
                  }}
                  aria-label="Next page"
                  title="Next page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Order Details Modal (all fields shown here) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Order Details
                </h3>
                <p className="mt-0.5 font-mono text-xs text-[#5F6368] break-all">
                  {selectedOrder.orderCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Order ID
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#202124]">
                  #{selectedOrder.orderId}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Channel
                </dt>
                <dd className="mt-0.5 font-semibold text-[#202124]">
                  {selectedOrder.isOnlineOrder ? "Online" : "POS"} (
                  {selectedOrder.channel})
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Order Status
                </dt>
                <dd className="mt-1">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      ORDER_STATUS_EN[selectedOrder.orderStatus]?.badgeClass ??
                      "bg-neutral-100 text-neutral-700 border-neutral-200"
                    }`}
                  >
                    {ORDER_STATUS_EN[selectedOrder.orderStatus]?.label ??
                      selectedOrder.orderStatus}
                  </span>
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Payment
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#202124]">
                    {PAYMENT_METHOD_EN[selectedOrder.paymentMethod] ??
                      selectedOrder.paymentMethod}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      PAYMENT_STATUS_EN[selectedOrder.paymentStatus]
                        ?.badgeClass ??
                      "bg-neutral-100 text-neutral-700 border-neutral-200"
                    }`}
                  >
                    {PAYMENT_STATUS_EN[selectedOrder.paymentStatus]?.label ??
                      selectedOrder.paymentStatus}
                  </span>
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Total Amount
                </dt>
                <dd className="mt-0.5 font-sans text-sm font-bold text-[#202124] tabular-nums">
                  {formatVND(Number(selectedOrder.totalAmount) || 0)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Created At
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124] tabular-nums">
                  {formatDateTime(selectedOrder.createdAt)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Updated At
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124] tabular-nums">
                  {formatDateTime(selectedOrder.updatedAt)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F8F9FA] p-3">
                <dt className="text-[10.5px] uppercase text-[#80868B]">
                  Completed At
                </dt>
                <dd className="mt-0.5 font-medium text-[#202124] tabular-nums">
                  {selectedOrder.completedAt
                    ? formatDateTime(selectedOrder.completedAt)
                    : "—"}
                </dd>
              </div>
              {selectedOrder.expiresAt && (
                <div className="rounded-xl bg-[#F8F9FA] p-3 sm:col-span-2">
                  <dt className="text-[10.5px] uppercase text-[#80868B]">
                    Payment Expires At
                  </dt>
                  <dd className="mt-0.5 font-medium text-amber-700 tabular-nums">
                    {formatDateTime(selectedOrder.expiresAt)}
                  </dd>
                </div>
              )}
              {(selectedOrder.customerNameSnapshot ||
                selectedOrder.customerPhoneSnapshot ||
                selectedOrder.shippingAddressSnapshot) && (
                <div className="rounded-xl bg-[#F8F9FA] p-3 sm:col-span-2 space-y-1">
                  <dt className="text-[10.5px] uppercase text-[#80868B]">
                    Customer &amp; Shipping Address
                  </dt>
                  {selectedOrder.customerNameSnapshot && (
                    <dd className="font-semibold text-[#202124]">
                      {selectedOrder.customerNameSnapshot}
                    </dd>
                  )}
                  {selectedOrder.customerPhoneSnapshot && (
                    <dd className="text-[#3C4043]">
                      Phone: {selectedOrder.customerPhoneSnapshot}
                    </dd>
                  )}
                  {selectedOrder.shippingAddressSnapshot && (
                    <dd className="text-[#5F6368]">
                      {selectedOrder.shippingAddressSnapshot}
                    </dd>
                  )}
                </div>
              )}
            </dl>

            {(canConfirmPacking(selectedOrder) ||
              canDonePacking(selectedOrder) ||
              canShip(selectedOrder) ||
              canDeliver(selectedOrder) ||
              canReturn(selectedOrder)) && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-[#ECEEF1] pt-3">
                {renderOrderActionButtons(selectedOrder)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pre-Packing Customer Call Verification Modal */}
      {packConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Verify Customer Details Before Packing
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6368]">
                  Order #{packConfirmTarget.orderId} •{" "}
                  {shortenOrderCode(packConfirmTarget.orderCode)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPackConfirmTarget(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <PhoneCall className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  Call the customer to confirm phone number &amp; shipping
                  address before packing
                </span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Confirm recipient phone, delivery address, and order total (
                <strong className="font-sans tabular-nums">
                  {formatVND(Number(packConfirmTarget.totalAmount) || 0)}
                </strong>{" "}
                •{" "}
                {PAYMENT_METHOD_EN[packConfirmTarget.paymentMethod] ??
                  packConfirmTarget.paymentMethod}
                ) before starting packing.
              </p>
            </div>

            <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5F6368]">Customer:</span>
                <span className="font-semibold text-[#202124]">
                  {packConfirmTarget.customerNameSnapshot || "Online Customer"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5F6368]">Phone:</span>
                {packConfirmTarget.customerPhoneSnapshot ? (
                  <a
                    href={`tel:${packConfirmTarget.customerPhoneSnapshot}`}
                    className="inline-flex items-center gap-1 font-mono font-bold text-[#1A73E8] hover:underline"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>{packConfirmTarget.customerPhoneSnapshot}</span>
                  </a>
                ) : (
                  <span className="text-[#80868B] italic">
                    Verify phone directly with customer
                  </span>
                )}
              </div>
              <div className="flex items-start justify-between gap-3 pt-1 border-t border-[#E8EAED]">
                <span className="inline-flex items-center gap-1 text-[#5F6368] shrink-0">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Address:</span>
                </span>
                <span className="text-right font-medium text-[#202124]">
                  {packConfirmTarget.shippingAddressSnapshot ||
                    "Confirm shipping address during the call"}
                </span>
              </div>
            </div>

            {!cancelAfterCallMode ? (
              <>
                <label className="flex items-start gap-2.5 rounded-xl border border-[#DADCE0] bg-white p-3 cursor-pointer hover:border-[#1A73E8]">
                  <input
                    type="checkbox"
                    checked={confirmedCustomerCall}
                    onChange={(e) => setConfirmedCustomerCall(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1A73E8]"
                  />
                  <span className="text-xs font-medium text-[#202124] leading-relaxed">
                    I have called the customer and confirmed their{" "}
                    <strong>phone number</strong> and{" "}
                    <strong>shipping address</strong>.
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCancelAfterCallMode(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel / Reject</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPackConfirmTarget(null)}
                      className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={
                        !confirmedCustomerCall ||
                        actingOrderId === packConfirmTarget.orderId
                      }
                      onClick={() => handleConfirmPacking(packConfirmTarget)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {actingOrderId === packConfirmTarget.orderId ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <PackageCheck className="h-3.5 w-3.5" />
                      )}
                      <span>Start Packing</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <form
                onSubmit={handleStaffCancelOrder}
                className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4"
              >
                <p className="font-semibold text-red-800">
                  Cancel / Reject Order
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setStaffCancelStatus("CANCELLED_BY_CUSTOMER")
                    }
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                      staffCancelStatus === "CANCELLED_BY_CUSTOMER"
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-[#DADCE0] bg-white text-[#3C4043]"
                    }`}
                  >
                    Customer Cancelled
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffCancelStatus("REJECTED_BY_SHOP")}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                      staffCancelStatus === "REJECTED_BY_SHOP"
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-[#DADCE0] bg-white text-[#3C4043]"
                    }`}
                  >
                    Rejected by Shop
                  </button>
                </div>

                <textarea
                  rows={2}
                  required
                  maxLength={500}
                  value={staffCancelReason}
                  onChange={(e) => setStaffCancelReason(e.target.value)}
                  placeholder="Enter reason (e.g. Unreachable after 3 calls / Customer changed mind)..."
                  className="w-full rounded-xl border border-[#DADCE0] bg-white px-3 py-2 text-xs text-[#202124] focus:border-red-500 focus:outline-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCancelAfterCallMode(false)}
                    className="rounded-full border border-[#DADCE0] bg-white px-4 py-1.5 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={actingOrderId === packConfirmTarget.orderId}
                    className="inline-flex items-center gap-1 rounded-full bg-red-600 px-4 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                  >
                    {actingOrderId === packConfirmTarget.orderId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    <span>Confirm Cancel</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Ship Order Modal */}
      {shipTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleConfirmShip}
            className="w-full max-w-md rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Hand Over to Carrier
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6368]">
                  Order #{shipTarget.orderId}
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
                  Shipping Provider
                </label>
                <input
                  type="text"
                  required
                  value={shippingProvider}
                  onChange={(e) => setShippingProvider(e.target.value)}
                  placeholder="e.g. GHN, GHTK, Viettel Post"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                  Tracking Code
                </label>
                <input
                  type="text"
                  required
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="e.g. GHN123456789"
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
                Cancel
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
                <span>Confirm Shipment</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Return Order Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleConfirmReturn}
            className="w-full max-w-md rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202124]">
                  Confirm Return
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6368]">
                  Order #{returnTarget.orderId}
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
                Return Reason (optional)
              </label>
              <textarea
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="e.g. Customer refused delivery / unreachable..."
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Cancel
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
                <span>Confirm Return</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
