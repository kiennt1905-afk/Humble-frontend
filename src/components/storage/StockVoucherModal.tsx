"use client";

import React, { useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Scale, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { StockAdjustmentType } from "@/types/store";

interface StockVoucherModalProps {
  sku: string;
  productName: string;
  availableStock: number;
  reservedStock: number;
  defectiveStock: number;
  defaultVoucherType?: StockAdjustmentType;
  onClose: () => void;
}

export function StockVoucherModal({
  sku,
  productName,
  availableStock,
  reservedStock,
  defectiveStock,
  defaultVoucherType = "IMPORT_BATCH",
  onClose,
}: StockVoucherModalProps) {
  const { smAdjustStockVoucher, showToast } = useStore();

  const [voucherType, setVoucherType] =
    useState<StockAdjustmentType>(defaultVoucherType);
  const [stocktakeBucket, setStocktakeBucket] = useState<
    "AVAILABLE" | "DEFECTIVE"
  >("AVAILABLE");
  const [amountInput, setAmountInput] = useState("1");
  const [reason, setReason] = useState("");

  const numericVal = Math.trunc(Number(amountInput) || 0);
  const effectiveDelta =
    voucherType === "IMPORT_BATCH"
      ? Math.abs(numericVal)
      : voucherType === "DISPOSE_DEFECTIVE"
        ? -Math.abs(numericVal)
        : numericVal;

  const targetBucket =
    voucherType === "IMPORT_BATCH"
      ? "AVAILABLE"
      : voucherType === "DISPOSE_DEFECTIVE"
        ? "DEFECTIVE"
        : stocktakeBucket;

  const currentBalance =
    targetBucket === "AVAILABLE" ? availableStock : defectiveStock;
  const previewAfter = currentBalance + effectiveDelta;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = smAdjustStockVoucher({
      sku,
      voucherType,
      bucket: targetBucket,
      delta: voucherType === "DISPOSE_DEFECTIVE" ? Math.abs(numericVal) : effectiveDelta,
      reason,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-start justify-between border-b border-[#ECEEF1] pb-3.5">
          <div>
            <p className="font-mono text-sm font-bold text-[#202124]">{sku}</p>
            <p className="text-[#5F6368] mt-0.5">{productName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tồn hiện tại 3 ngăn */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F8F9FA] border border-[#ECEEF1] p-3 text-center">
          <div>
            <p className="text-[10.5px] text-[#5F6368]">Khả dụng</p>
            <p className="font-mono text-base font-bold text-emerald-700">
              {availableStock}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] text-[#5F6368]">Tạm giữ</p>
            <p className="font-mono text-base font-bold text-amber-800">
              {reservedStock}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] text-[#5F6368]">Kho lỗi</p>
            <p className="font-mono text-base font-bold text-red-700">
              {defectiveStock}
            </p>
          </div>
        </div>

        {/* Chọn 1 trong 3 loại phiếu */}
        <div className="space-y-2">
          <label className="block font-medium text-[#3C4043]">
            Loại phiếu điều chỉnh *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setVoucherType("IMPORT_BATCH");
                setAmountInput("5");
              }}
              className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                voucherType === "IMPORT_BATCH"
                  ? "border-emerald-600 bg-emerald-50"
                  : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
              }`}
            >
              <ArrowDownCircle className="h-4 w-4 text-emerald-700 mb-1" />
              <p className="font-semibold text-[#202124]">Nhập lô mới (+)</p>
              <p className="text-[10.5px] text-[#5F6368]">+ Khả dụng</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setVoucherType("DISPOSE_DEFECTIVE");
                setAmountInput(defectiveStock > 0 ? "1" : "0");
              }}
              className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                voucherType === "DISPOSE_DEFECTIVE"
                  ? "border-red-600 bg-red-50"
                  : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
              }`}
            >
              <ArrowUpCircle className="h-4 w-4 text-red-700 mb-1" />
              <p className="font-semibold text-[#202124]">Xuất hủy lỗi (-)</p>
              <p className="text-[10.5px] text-[#5F6368]">- Kho hàng lỗi</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setVoucherType("STOCKTAKE_ADJUST");
                setAmountInput("1");
              }}
              className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                voucherType === "STOCKTAKE_ADJUST"
                  ? "border-[#1A73E8] bg-[#F4F8FE]"
                  : "border-[#DADCE0] bg-white hover:bg-[#F8F9FA]"
              }`}
            >
              <Scale className="h-4 w-4 text-[#1A73E8] mb-1" />
              <p className="font-semibold text-[#202124]">Kiểm kê (+/-)</p>
              <p className="text-[10.5px] text-[#5F6368]">Cân bằng kho</p>
            </button>
          </div>
        </div>

        {voucherType === "STOCKTAKE_ADJUST" && (
          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Ngăn kho kiểm kê
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F1F3F4] p-1">
              <button
                type="button"
                onClick={() => setStocktakeBucket("AVAILABLE")}
                className={`rounded-full py-1.5 font-medium cursor-pointer ${
                  stocktakeBucket === "AVAILABLE"
                    ? "bg-white text-[#1A73E8] font-semibold shadow-xs"
                    : "text-[#5F6368]"
                }`}
              >
                Tồn khả dụng ({availableStock})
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
                Kho hàng lỗi ({defectiveStock})
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 items-end">
          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              {voucherType === "IMPORT_BATCH"
                ? "Số lượng nhập (+) *"
                : voucherType === "DISPOSE_DEFECTIVE"
                  ? "Số lượng xuất hủy (-) *"
                  : "Độ lệch kiểm kê (±Δ) *"}
            </label>
            <input
              type="number"
              required
              min={voucherType === "STOCKTAKE_ADJUST" ? undefined : 1}
              max={
                voucherType === "DISPOSE_DEFECTIVE"
                  ? Math.max(0, defectiveStock)
                  : undefined
              }
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={voucherType === "STOCKTAKE_ADJUST" ? "VD: +2 hoặc -1" : "VD: 10"}
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-sm font-bold focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] px-3 py-2 text-center">
            <p className="text-[10.5px] text-[#5F6368]">
              {targetBucket === "AVAILABLE" ? "Khả dụng sau phiếu" : "Kho lỗi sau phiếu"}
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
            Lý do lập phiếu (Bắt buộc) *
          </label>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              voucherType === "IMPORT_BATCH"
                ? "VD: Nhập lô xưởng may đợt 03/2026..."
                : voucherType === "DISPOSE_DEFECTIVE"
                  ? "VD: Thanh lý / xuất hủy hàng rách không thể tái bán..."
                  : "VD: Chênh lệch kiểm kê định kỳ cuối tháng..."
            }
            className="w-full rounded-xl border border-[#DADCE0] p-3 focus:border-[#1A73E8] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DADCE0] px-5 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={!reason.trim() || effectiveDelta === 0 || previewAfter < 0}
            className="rounded-full bg-[#1A73E8] px-6 py-2 font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed cursor-pointer"
          >
            Xác nhận lập phiếu
          </button>
        </div>
      </form>
    </div>
  );
}
