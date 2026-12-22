"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime, formatVND, ORDER_STATUS_META } from "@/lib/format";
import { Order, OrderStatus } from "@/types/store";

type PeriodMode = "day" | "month" | "year" | "all";
type ChannelFilter = "ALL" | "ONLINE" | "POS";
type OrderGroupFilter =
  | "ALL"
  | "COMPLETED"
  | "IN_PROGRESS"
  | "CANCELLED"
  | "RETURNED";

function getOrderReportGroup(
  status: OrderStatus
): "COMPLETED" | "IN_PROGRESS" | "CANCELLED" | "RETURNED" {
  if (status === "HOAN_TAT" || status === "GIAO_THANH_CONG") {
    return "COMPLETED";
  }
  if (status === "DA_HOAN_TRA") {
    return "RETURNED";
  }
  if (
    status === "DA_HUY_KHACH_HUY" ||
    status === "DA_HUY_HET_HAN" ||
    status === "DA_HUY_SHOP_TU_CHOI" ||
    status === "DA_HOAN_TIEN"
  ) {
    return "CANCELLED";
  }
  return "IN_PROGRESS";
}

function isNetRevenueEligible(order: Order): boolean {
  const ch = order.channel ?? "ONLINE";
  if (ch === "POS") return order.status === "HOAN_TAT";
  return order.status === "GIAO_THANH_CONG";
}

export function AdminReportsView() {
  const { orders } = useStore();

  const today = new Date();
  const defaultDay = today.toISOString().slice(0, 10);
  const defaultMonth = today.toISOString().slice(0, 7);
  const defaultYear = String(today.getFullYear());

  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("ALL");
  const [groupFilter, setGroupFilter] = useState<OrderGroupFilter>("ALL");
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const periodOrders = useMemo(() => {
    return orders.filter((o) => {
      const ch = o.channel ?? "ONLINE";
      if (channelFilter !== "ALL" && ch !== channelFilter) return false;

      if (periodMode === "all") return true;
      const d = new Date(o.createdAt);
      const isoDay = d.toISOString().slice(0, 10);
      const isoMonth = d.toISOString().slice(0, 7);
      const isoYear = String(d.getFullYear());

      if (periodMode === "day") return isoDay === selectedDay;
      if (periodMode === "month") return isoMonth === selectedMonth;
      return isoYear === selectedYear;
    });
  }, [
    channelFilter,
    orders,
    periodMode,
    selectedDay,
    selectedMonth,
    selectedYear,
  ]);

  const metrics = useMemo(() => {
    let completedCount = 0;
    let inProgressCount = 0;
    let cancelledCount = 0;
    let returnedCount = 0;

    let netRevenueTotal = 0;
    let netRevenueOnline = 0;
    let netRevenuePos = 0;
    let excludedAmount = 0;

    for (const o of periodOrders) {
      const g = getOrderReportGroup(o.status);
      if (g === "COMPLETED") completedCount += 1;
      else if (g === "IN_PROGRESS") inProgressCount += 1;
      else if (g === "CANCELLED") cancelledCount += 1;
      else returnedCount += 1;

      if (isNetRevenueEligible(o)) {
        netRevenueTotal += o.totalAmount;
        if ((o.channel ?? "ONLINE") === "POS") {
          netRevenuePos += o.totalAmount;
        } else {
          netRevenueOnline += o.totalAmount;
        }
      } else {
        excludedAmount += o.totalAmount;
      }
    }

    return {
      totalOrders: periodOrders.length,
      completedCount,
      inProgressCount,
      cancelledCount,
      returnedCount,
      netRevenueTotal,
      netRevenueOnline,
      netRevenuePos,
      excludedAmount,
    };
  }, [periodOrders]);

  const visibleOrders = useMemo(() => {
    if (groupFilter === "ALL") return periodOrders;
    return periodOrders.filter(
      (o) => getOrderReportGroup(o.status) === groupFilter
    );
  }, [groupFilter, periodOrders]);

  const onlineSharePct =
    metrics.netRevenueTotal > 0
      ? Math.round((metrics.netRevenueOnline / metrics.netRevenueTotal) * 100)
      : 0;
  const posSharePct =
    metrics.netRevenueTotal > 0 ? 100 - onlineSharePct : 0;

  return (
    <div className="space-y-5">
      {/* Thanh bộ lọc Thời gian (Ngày / Tháng / Năm) & Kênh bán (Tất cả / Online / POS) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-4 shadow-[0_1px_2px_rgba(60,64,67,0.04)] text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#F1F3F4] p-1">
            {(
              [
                { id: "day", label: "Ngày" },
                { id: "month", label: "Tháng" },
                { id: "year", label: "Năm" },
                { id: "all", label: "Tất cả" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPeriodMode(m.id)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition-all cursor-pointer ${
                  periodMode === m.id
                    ? "bg-white text-[#1A73E8] font-semibold shadow-xs"
                    : "text-[#5F6368] hover:text-[#202124]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {periodMode === "day" && (
            <input
              type="date"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3.5 py-1.5 font-mono focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
          )}
          {periodMode === "month" && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3.5 py-1.5 font-mono focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
          )}
          {periodMode === "year" && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3.5 py-1.5 font-mono focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2027">2027</option>
            </select>
          )}
        </div>

        {/* Bộ lọc kênh bán */}
        <div className="inline-flex rounded-full bg-[#F1F3F4] p-1">
          {(
            [
              { id: "ALL", label: "Tất cả kênh" },
              { id: "ONLINE", label: "Online" },
              { id: "POS", label: "POS (Tại quầy)" },
            ] as const
          ).map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChannelFilter(ch.id)}
              className={`rounded-full px-3.5 py-1.5 font-medium transition-all cursor-pointer ${
                channelFilter === ch.id
                  ? "bg-[#202124] text-white font-semibold"
                  : "text-[#5F6368] hover:text-[#202124]"
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* KHỐI DOANH THU THỰC (NET REVENUE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-[0_1px_2px_rgba(60,64,67,0.05)] flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#5F6368]">
                Doanh thu thực (Net Revenue)
              </p>
              <p className="mt-2 text-3xl font-bold text-[#188038] tabular-nums">
                {formatVND(metrics.netRevenueTotal)}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-[#188038]">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>

          <div className="space-y-2 border-t border-[#ECEEF1] pt-3.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5F6368]">
                POS Hoàn tất ({posSharePct}%)
              </span>
              <span className="font-semibold text-[#202124] tabular-nums">
                {formatVND(metrics.netRevenuePos)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6368]">
                Online Giao thành công ({onlineSharePct}%)
              </span>
              <span className="font-semibold text-[#202124] tabular-nums">
                {formatVND(metrics.netRevenueOnline)}
              </span>
            </div>

            {/* Thanh tỷ trọng Online vs POS */}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F3F4] flex">
              {posSharePct > 0 && (
                <div
                  style={{ width: `${posSharePct}%` }}
                  className="bg-[#7A2029] transition-all"
                />
              )}
              {onlineSharePct > 0 && (
                <div
                  style={{ width: `${onlineSharePct}%` }}
                  className="bg-[#1A73E8] transition-all"
                />
              )}
            </div>

            <p className="text-[11px] text-[#80868B] pt-1">
              * Loại trừ hoàn toàn đơn COD đang giao, chờ xử lý, đơn hủy, hoàn
              trả và đã hoàn tiền (giá trị loại trừ:{" "}
              <strong>{formatVND(metrics.excludedAmount)}</strong>).
            </p>
          </div>
        </div>

        {/* 4 NHÓM TRẠNG THÁI ĐƠN HÀNG THEO ĐẶC TẢ */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() =>
              setGroupFilter((g) => (g === "COMPLETED" ? "ALL" : "COMPLETED"))
            }
            className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
              groupFilter === "COMPLETED"
                ? "border-emerald-600 bg-emerald-50/50"
                : "border-[#E8EAED] bg-white hover:border-emerald-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-medium text-emerald-700">
                Tính Net Revenue
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#202124] tabular-nums">
              {metrics.completedCount}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#5F6368]">
              Hoàn tất / Giao thành công
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setGroupFilter((g) =>
                g === "IN_PROGRESS" ? "ALL" : "IN_PROGRESS"
              )
            }
            className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
              groupFilter === "IN_PROGRESS"
                ? "border-[#1A73E8] bg-[#F4F8FE]"
                : "border-[#E8EAED] bg-white hover:border-[#1A73E8]/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8]">
                <Clock className="h-5 w-5" />
              </span>
              <span className="text-[11px] text-[#80868B]">Chưa ghi nhận DT</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#202124] tabular-nums">
              {metrics.inProgressCount}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#5F6368]">
              Đang xử lý / Đang giao
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setGroupFilter((g) => (g === "CANCELLED" ? "ALL" : "CANCELLED"))
            }
            className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
              groupFilter === "CANCELLED"
                ? "border-red-500 bg-red-50/50"
                : "border-[#E8EAED] bg-white hover:border-red-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700">
                <XCircle className="h-5 w-5" />
              </span>
              <span className="text-[11px] text-[#80868B]">Hủy / Đã hoàn tiền</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#202124] tabular-nums">
              {metrics.cancelledCount}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#5F6368]">Đã hủy</p>
          </button>

          <button
            type="button"
            onClick={() =>
              setGroupFilter((g) => (g === "RETURNED" ? "ALL" : "RETURNED"))
            }
            className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
              groupFilter === "RETURNED"
                ? "border-amber-500 bg-amber-50/50"
                : "border-[#E8EAED] bg-white hover:border-amber-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-amber-800">
                <RotateCcw className="h-5 w-5" />
              </span>
              <span className="text-[11px] text-[#80868B]">Hoàn về kho</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#202124] tabular-nums">
              {metrics.returnedCount}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#5F6368]">
              Đã hoàn trả
            </p>
          </button>
        </div>
      </div>

      {/* BẢNG CHI TIẾT ĐƠN HÀNG TRONG KỲ */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEEF1] px-5 py-3.5 text-xs">
          <p className="font-semibold text-[#202124]">
            Danh sách đơn hàng trong kỳ ({visibleOrders.length})
          </p>
          {groupFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setGroupFilter("ALL")}
              className="text-[#1A73E8] font-medium hover:underline cursor-pointer"
            >
              Xem tất cả ({metrics.totalOrders})
            </button>
          )}
        </div>

        {visibleOrders.length === 0 ? (
          <div className="py-14 text-center text-xs text-[#80868B]">
            Không có đơn hàng nào trong khoảng thời gian đã chọn.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Kênh</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Giá trị</th>
                  <th className="py-3 px-4 text-center">Doanh thu thực</th>
                  <th className="py-3 px-4 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {visibleOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status];
                  const eligible = isNetRevenueEligible(ord);
                  const ch = ord.channel ?? "ONLINE";
                  return (
                    <tr key={ord.id} className="hover:bg-[#F8F9FA]">
                      <td className="py-3 px-4 font-mono font-bold text-[#202124] whitespace-nowrap">
                        {ord.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {formatDateTime(ord.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                            ch === "POS"
                              ? "bg-[#F5E8E9] text-[#7A2029]"
                              : "bg-[#E8F0FE] text-[#1967D2]"
                          }`}
                        >
                          {ch === "POS" ? "POS" : "Online"} •{" "}
                          {ord.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatVND(ord.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {eligible ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                            ✓ Tính DT
                          </span>
                        ) : (
                          <span className="text-[#9AA0A6]">Loại trừ</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(ord)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL CHI TIẾT ĐƠN ĐỐI SOÁT */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setDetailOrder(null)}
          />
          <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold text-[#202124]">
                  {detailOrder.id}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    ORDER_STATUS_META[detailOrder.status].badgeClass
                  }`}
                >
                  {ORDER_STATUS_META[detailOrder.status].label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] p-4 space-y-1">
              <p>
                <strong>Khách:</strong>{" "}
                {detailOrder.posCustomer?.fullName ??
                  detailOrder.address.fullName}{" "}
                ({detailOrder.address.phone})
              </p>
              <p>
                <strong>Kênh / Thanh toán:</strong>{" "}
                {(detailOrder.channel ?? "ONLINE") === "POS" ? "POS" : "Online"}{" "}
                • {detailOrder.paymentMethod}
              </p>
              <p>
                <strong>Tổng tiền:</strong>{" "}
                <strong className="text-sm">
                  {formatVND(detailOrder.totalAmount)}
                </strong>
              </p>
              {detailOrder.handledByStaffName && (
                <p>
                  <strong>Nhân viên xử lý:</strong>{" "}
                  {detailOrder.handledByStaffName}
                </p>
              )}
            </div>

            <div className="divide-y divide-[#ECEEF1] rounded-2xl border border-[#ECEEF1] px-4 py-1">
              {detailOrder.items.map((it) => (
                <div
                  key={it.sku}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-semibold text-[#202124]">
                      {it.productName}
                    </p>
                    <p className="font-mono text-[11px] text-[#5F6368]">
                      {it.sku} • Size {it.size} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-semibold">
                    {formatVND(it.unitPrice * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {detailOrder.refundProof && (
              <div className="space-y-1.5">
                <p className="font-semibold text-teal-900">
                  Ảnh chứng từ hoàn tiền
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={detailOrder.refundProof.imageUrl}
                  alt="Chứng từ hoàn tiền"
                  className="max-h-52 rounded-xl border border-teal-200 object-contain"
                />
              </div>
            )}

            {detailOrder.returnInspection && (
              <div className="space-y-1.5">
                <p className="font-semibold text-[#202124]">
                  Ảnh hiện trạng hàng hoàn (
                  {detailOrder.returnInspection.condition === "INTACT"
                    ? "Nguyên vẹn"
                    : "Bẩn / Hỏng"}
                  )
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={detailOrder.returnInspection.imageUrl}
                  alt="Ảnh hiện trạng hàng hoàn"
                  className="max-h-52 rounded-xl border border-[#DADCE0] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
