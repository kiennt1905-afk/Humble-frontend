"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Scale,
  Search,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime } from "@/lib/format";
import { StockAdjustmentType } from "@/types/store";

export function StorageVouchersView() {
  const { products, stockLedger, smAdjustStockVoucher, showToast } = useStore();

  const allSkus = useMemo(
    () =>
      products.flatMap((p) =>
        p.skus.map((s) => {
          const color = p.colors.find((c) => c.code === s.colorCode);
          return {
            sku: s.sku,
            productName: p.name,
            colorName: color?.name ?? s.colorCode,
            size: s.size,
            availableStock: s.availableStock,
            reservedStock: s.reservedStock,
            defectiveStock: s.defectiveStock,
          };
        })
      ),
    [products]
  );

  const [selectedSkuCode, setSelectedSkuCode] = useState(
    () => allSkus[0]?.sku ?? ""
  );
  const [voucherType, setVoucherType] =
    useState<StockAdjustmentType>("IMPORT_BATCH");
  const [stocktakeBucket, setStocktakeBucket] = useState<
    "AVAILABLE" | "DEFECTIVE"
  >("AVAILABLE");
  const [stocktakeMode, setStocktakeMode] = useState<"delta" | "actual">(
    "delta"
  );
  const [amountInput, setAmountInput] = useState("5");
  const [reason, setReason] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | StockAdjustmentType>(
    "all"
  );

  const activeSku =
    allSkus.find((s) => s.sku === selectedSkuCode) ?? allSkus[0] ?? null;

  const targetBucket =
    voucherType === "IMPORT_BATCH"
      ? "AVAILABLE"
      : voucherType === "DISPOSE_DEFECTIVE"
        ? "DEFECTIVE"
        : stocktakeBucket;

  const currentBalance = activeSku
    ? targetBucket === "AVAILABLE"
      ? activeSku.availableStock
      : activeSku.defectiveStock
    : 0;

  const rawNum = Math.trunc(Number(amountInput) || 0);
  const effectiveDelta =
    voucherType === "IMPORT_BATCH"
      ? Math.abs(rawNum)
      : voucherType === "DISPOSE_DEFECTIVE"
        ? -Math.abs(rawNum)
        : stocktakeMode === "actual"
          ? rawNum - currentBalance
          : rawNum;

  const previewAfter = currentBalance + effectiveDelta;

  const smVouchers = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return stockLedger.filter((entry) => {
      const isSmVoucher =
        Boolean(entry.voucherType) ||
        entry.actorRole === "SM" ||
        entry.actorRole === "ADMIN";
      if (!isSmVoucher) return false;
      if (typeFilter !== "all" && entry.voucherType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.sku.toLowerCase().includes(q) ||
        (entry.referenceId ?? "").toLowerCase().includes(q) ||
        entry.reason.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q)
      );
    });
  }, [historySearch, stockLedger, typeFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSku) return;

    const res = smAdjustStockVoucher({
      sku: activeSku.sku,
      voucherType,
      bucket: targetBucket,
      delta:
        voucherType === "DISPOSE_DEFECTIVE"
          ? Math.abs(rawNum)
          : effectiveDelta,
      reason,
    });

    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }

    setReason("");
    setAmountInput(voucherType === "IMPORT_BATCH" ? "5" : "1");
  };

  return (
    <div className="space-y-6">
      {/* FORM LẬP PHIẾU ĐIỀU CHỈNH TỒN KHO (KHÔNG SỬA ĐÈ TRỰC TIẾP) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E8EAED] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(60,64,67,0.05)] space-y-5 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEEF1] pb-3.5">
          <h2 className="text-sm font-semibold text-[#202124]">
            Tạo phiếu điều chỉnh tồn kho (Sổ cái kho)
          </h2>
          <span className="rounded-full bg-[#F1F3F4] px-3 py-1 text-[11px] font-medium text-[#5F6368]">
            Cộng/trừ theo độ lệch (±Δ) • Bắt buộc lý do
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chọn loại phiếu */}
          <div className="lg:col-span-5 space-y-3">
            <label className="block font-medium text-[#3C4043]">
              1. Chọn loại phiếu *
            </label>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setVoucherType("IMPORT_BATCH");
                  setAmountInput("10");
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  voucherType === "IMPORT_BATCH"
                    ? "border-emerald-600 bg-emerald-50/70"
                    : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
                }`}
              >
                <ArrowDownCircle className="h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold text-[#202124]">
                    Phiếu Nhập lô mới (+)
                  </p>
                  <p className="text-[11px] text-[#5F6368]">
                    Cộng (+) trực tiếp vào Tồn kho khả dụng
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVoucherType("DISPOSE_DEFECTIVE");
                  setAmountInput("1");
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  voucherType === "DISPOSE_DEFECTIVE"
                    ? "border-red-600 bg-red-50/70"
                    : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
                }`}
              >
                <ArrowUpCircle className="h-5 w-5 shrink-0 text-red-700" />
                <div>
                  <p className="font-semibold text-[#202124]">
                    Phiếu Xuất hủy từ Kho hàng lỗi (-)
                  </p>
                  <p className="text-[11px] text-[#5F6368]">
                    Trừ (-) số lượng hỏng đã thanh lý/hủy khỏi Kho lỗi
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVoucherType("STOCKTAKE_ADJUST");
                  setStocktakeMode("delta");
                  setAmountInput("1");
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  voucherType === "STOCKTAKE_ADJUST"
                    ? "border-[#1A73E8] bg-[#F4F8FE]"
                    : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
                }`}
              >
                <Scale className="h-5 w-5 shrink-0 text-[#1A73E8]" />
                <div>
                  <p className="font-semibold text-[#202124]">
                    Phiếu Kiểm kê cân bằng kho (+/-)
                  </p>
                  <p className="text-[11px] text-[#5F6368]">
                    Điều chỉnh độ lệch (±Δ) sau kiểm kê thực tế
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Chọn SKU, nhập số lượng & lý do */}
          <div className="lg:col-span-7 space-y-3.5">
            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                2. Chọn mã SKU *
              </label>
              <select
                value={activeSku?.sku ?? ""}
                onChange={(e) => setSelectedSkuCode(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2.5 font-mono text-xs focus:border-[#1A73E8] focus:outline-none"
              >
                {allSkus.map((s) => (
                  <option key={s.sku} value={s.sku}>
                    {s.sku} — {s.productName} ({s.size}) | Khả dụng:{" "}
                    {s.availableStock} • Tạm giữ: {s.reservedStock} • Lỗi:{" "}
                    {s.defectiveStock}
                  </option>
                ))}
              </select>
            </div>

            {activeSku && (
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F8F9FA] border border-[#ECEEF1] p-3 text-center">
                <div>
                  <p className="text-[10.5px] text-[#5F6368]">Khả dụng</p>
                  <p className="font-mono text-base font-bold text-emerald-700">
                    {activeSku.availableStock}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#5F6368]">Tạm giữ</p>
                  <p className="font-mono text-base font-bold text-amber-800">
                    {activeSku.reservedStock}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#5F6368]">Kho lỗi</p>
                  <p className="font-mono text-base font-bold text-red-700">
                    {activeSku.defectiveStock}
                  </p>
                </div>
              </div>
            )}

            {voucherType === "STOCKTAKE_ADJUST" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="grid grid-cols-2 gap-1 rounded-full bg-[#F1F3F4] p-1">
                  <button
                    type="button"
                    onClick={() => setStocktakeBucket("AVAILABLE")}
                    className={`rounded-full py-1.5 font-medium cursor-pointer ${
                      stocktakeBucket === "AVAILABLE"
                        ? "bg-white text-[#1A73E8] font-semibold shadow-xs"
                        : "text-[#5F6368]"
                    }`}
                  >
                    Tồn khả dụng
                  </button>
                  <button
                    type="button"
                    onClick={() => setStocktakeBucket("DEFECTIVE")}
                    className={`rounded-full py-1.5 font-medium cursor-pointer ${
                      stocktakeBucket === "DEFECTIVE"
                        ? "bg-white text-red-700 font-semibold shadow-xs"
                        : "text-[#5F6368]"
                    }`}
                  >
                    Kho hàng lỗi
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-full bg-[#F1F3F4] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStocktakeMode("delta");
                      setAmountInput("1");
                    }}
                    className={`rounded-full py-1.5 font-medium cursor-pointer ${
                      stocktakeMode === "delta"
                        ? "bg-white text-[#202124] font-semibold shadow-xs"
                        : "text-[#5F6368]"
                    }`}
                  >
                    Nhập độ lệch ±Δ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStocktakeMode("actual");
                      setAmountInput(String(currentBalance));
                    }}
                    className={`rounded-full py-1.5 font-medium cursor-pointer ${
                      stocktakeMode === "actual"
                        ? "bg-white text-[#202124] font-semibold shadow-xs"
                        : "text-[#5F6368]"
                    }`}
                  >
                    Nhập đếm thực tế
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  {voucherType === "IMPORT_BATCH"
                    ? "Số lượng nhập lô (+) *"
                    : voucherType === "DISPOSE_DEFECTIVE"
                      ? "Số lượng xuất hủy (-) *"
                      : stocktakeMode === "actual"
                        ? "Số lượng đếm thực tế *"
                        : "Độ lệch kiểm kê (±Δ) *"}
                </label>
                <input
                  type="number"
                  required
                  min={
                    voucherType === "STOCKTAKE_ADJUST"
                      ? stocktakeMode === "actual"
                        ? 0
                        : undefined
                      : 1
                  }
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-sm font-bold focus:border-[#1A73E8] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] px-3 py-2 text-center">
                <p className="text-[10.5px] text-[#5F6368]">
                  Dự kiến tồn sau phiếu (
                  {targetBucket === "AVAILABLE" ? "Khả dụng" : "Kho lỗi"})
                </p>
                <p
                  className={`font-mono text-sm font-bold ${
                    previewAfter < 0 ? "text-red-600" : "text-[#202124]"
                  }`}
                >
                  {currentBalance}{" "}
                  <span
                    className={
                      effectiveDelta >= 0 ? "text-emerald-700" : "text-red-700"
                    }
                  >
                    ({effectiveDelta >= 0 ? `+${effectiveDelta}` : effectiveDelta})
                  </span>{" "}
                  → {previewAfter}
                </p>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                3. Lý do lập phiếu (Bắt buộc) *
              </label>
              <textarea
                required
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập rõ chứng từ nhập hàng, lý do xuất hủy hoặc chênh lệch kiểm kê..."
                className="w-full rounded-xl border border-[#DADCE0] p-3 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  !activeSku ||
                  !reason.trim() ||
                  effectiveDelta === 0 ||
                  previewAfter < 0
                }
                className="rounded-full bg-[#1A73E8] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed cursor-pointer"
              >
                Xác nhận lập phiếu & Ghi sổ cái
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* LỊCH SỬ PHIẾU ĐIỀU CHỈNH KHO */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEF1] p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "Tất cả phiếu" },
                { id: "IMPORT_BATCH", label: "Nhập lô (+)" },
                { id: "DISPOSE_DEFECTIVE", label: "Xuất hủy lỗi (-)" },
                { id: "STOCKTAKE_ADJUST", label: "Kiểm kê (+/-)" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                  typeFilter === f.id
                    ? "bg-[#202124] text-white font-semibold"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Tìm mã phiếu, SKU, lý do..."
              className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-1.5 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
            {historySearch && (
              <button
                type="button"
                onClick={() => setHistorySearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {smVouchers.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#80868B]">
            Chưa có phiếu điều chỉnh tồn kho nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Mã phiếu</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Ngăn kho</th>
                  <th className="py-3 px-4 text-right">Độ lệch (±Δ)</th>
                  <th className="py-3 px-4 text-right">Tồn sau</th>
                  <th className="py-3 px-4">Lý do</th>
                  <th className="py-3 px-4">Người lập</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {smVouchers.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F8F9FA]">
                    <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#1967D2] whitespace-nowrap">
                      {entry.referenceId ?? "—"}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#202124] whitespace-nowrap">
                      {entry.sku}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          entry.bucket === "AVAILABLE"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {entry.bucket === "AVAILABLE" ? "Khả dụng" : "Kho lỗi"}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-bold whitespace-nowrap ${
                        entry.delta > 0 ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {entry.balanceAfter}
                    </td>
                    <td className="py-3 px-4 text-[#3C4043]">{entry.reason}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                      {entry.actorName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
