"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { formatVND } from "@/lib/format";

export type ShopSortOption =
  | "default"
  | "newest"
  | "price-asc"
  | "price-desc";

const SORT_OPTIONS: Array<{ id: ShopSortOption; label: string }> = [
  { id: "newest", label: "Mới nhất" },
  { id: "price-asc", label: "Giá: Thấp → Cao" },
  { id: "price-desc", label: "Giá: Cao → Thấp" },
];

interface ShopSortAndPriceFilterProps {
  sortBy: ShopSortOption;
  minLimit: number;
  maxLimit: number;
  minPrice: number;
  maxPrice: number;
  onApply: (next: {
    sortBy: ShopSortOption;
    minPrice: number;
    maxPrice: number;
  }) => void;
  onReset: () => void;
}

const PRICE_STEP = 50000;

export function ShopSortAndPriceFilter({
  sortBy,
  minLimit,
  maxLimit,
  minPrice,
  maxPrice,
  onApply,
  onReset,
}: ShopSortAndPriceFilterProps) {
  const [open, setOpen] = useState(false);
  const [draftSortBy, setDraftSortBy] = useState<ShopSortOption>(sortBy);
  const [draftMinPrice, setDraftMinPrice] = useState<number>(minPrice);
  const [draftMaxPrice, setDraftMaxPrice] = useState<number>(maxPrice);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleToggleOpen = () => {
    if (!open) {
      setDraftSortBy(sortBy);
      setDraftMinPrice(minPrice);
      setDraftMaxPrice(maxPrice);
    }
    setOpen((v) => !v);
  };

  const safeSpan = Math.max(1, maxLimit - minLimit);
  const leftPercent = Math.min(
    100,
    Math.max(0, ((draftMinPrice - minLimit) / safeSpan) * 100)
  );
  const rightPercent = Math.min(
    100,
    Math.max(0, 100 - ((draftMaxPrice - minLimit) / safeSpan) * 100)
  );

  const hasDraftOrAppliedFilter =
    draftSortBy !== "default" ||
    draftMinPrice > minLimit ||
    draftMaxPrice < maxLimit ||
    sortBy !== "default" ||
    minPrice > minLimit ||
    maxPrice < maxLimit;

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === sortBy)?.label ?? null;

  const handleDraftMin = (val: number) => {
    const clamped = Math.min(val, draftMaxPrice);
    setDraftMinPrice(Math.max(minLimit, clamped));
  };

  const handleDraftMax = (val: number) => {
    const clamped = Math.max(val, draftMinPrice);
    setDraftMaxPrice(Math.min(maxLimit, clamped));
  };

  const handleApplyClick = () => {
    onApply({
      sortBy: draftSortBy,
      minPrice: draftMinPrice,
      maxPrice: draftMaxPrice,
    });
    setOpen(false);
  };

  const handleResetClick = () => {
    setDraftSortBy("default");
    setDraftMinPrice(minLimit);
    setDraftMaxPrice(maxLimit);
    onReset();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Giữ nguyên nền trắng, không đổi màu đen khi mở hoặc khi đang lọc */}
      <button
        type="button"
        onClick={handleToggleOpen}
        className="inline-flex items-center gap-2 border border-[#D5D2CA] bg-white px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#141413] hover:border-[#141413] transition-colors cursor-pointer"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.6]" />
        <span>
          {activeSortLabel ? `Sắp xếp: ${activeSortLabel}` : "Sắp xếp"}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-40 w-80 max-w-[calc(100vw-2rem)] border border-[#E2DED5] bg-white p-5 shadow-[0_18px_42px_rgba(20,20,19,0.12)] space-y-5 text-xs">
          {/* 1. Lọc sắp xếp */}
          <div className="space-y-2">
            <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
              SẮP XẾP THEO
            </p>
            <div className="space-y-1">
              {SORT_OPTIONS.map((opt) => {
                const active = draftSortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setDraftSortBy(active ? "default" : opt.id)
                    }
                    className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F4F1EA] text-[#141413] font-semibold"
                        : "text-[#141413] hover:bg-[#FAF9F7]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5 text-[#141413]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Chọn mức giá tối thiểu - tối đa (chỉ áp dụng khi bấm Xong) */}
          <div className="border-t border-[#EFECE6] pt-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                KHOẢNG GIÁ
              </p>
              <span className="font-sans text-xs font-semibold text-[#141413] tabular-nums">
                {formatVND(draftMinPrice)} – {formatVND(draftMaxPrice)}
              </span>
            </div>

            {/* Thanh ngang kéo 2 đầu */}
            <div className="relative h-6 flex items-center select-none">
              <div className="relative h-[3px] w-full rounded-full bg-[#E6E4DF]">
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-[#141413]"
                  style={{
                    left: `${leftPercent}%`,
                    right: `${rightPercent}%`,
                  }}
                />
              </div>

              <input
                type="range"
                min={minLimit}
                max={maxLimit}
                step={PRICE_STEP}
                value={draftMinPrice}
                onChange={(e) => handleDraftMin(Number(e.target.value))}
                aria-label="Mức giá tối thiểu"
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#141413] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#141413] [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                style={{
                  zIndex: draftMinPrice >= maxLimit - PRICE_STEP ? 5 : 3,
                }}
              />

              <input
                type="range"
                min={minLimit}
                max={maxLimit}
                step={PRICE_STEP}
                value={draftMaxPrice}
                onChange={(e) => handleDraftMax(Number(e.target.value))}
                aria-label="Mức giá tối đa"
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#141413] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#141413] [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                style={{ zIndex: 4 }}
              />
            </div>

            {/* Ô nhập số trực tiếp Tối thiểu & Tối đa */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] tracking-[0.12em] text-neutral-500 uppercase mb-1">
                  Tối thiểu (₫)
                </label>
                <input
                  type="number"
                  min={minLimit}
                  max={draftMaxPrice}
                  step={PRICE_STEP}
                  value={draftMinPrice}
                  onChange={(e) =>
                    handleDraftMin(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full border border-[#D5D2CA] px-2.5 py-1.5 font-sans text-xs font-semibold text-[#141413] tabular-nums focus:border-[#141413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.12em] text-neutral-500 uppercase mb-1">
                  Tối đa (₫)
                </label>
                <input
                  type="number"
                  min={draftMinPrice}
                  max={maxLimit}
                  step={PRICE_STEP}
                  value={draftMaxPrice}
                  onChange={(e) =>
                    handleDraftMax(
                      Math.min(maxLimit, Number(e.target.value) || maxLimit)
                    )
                  }
                  className="w-full border border-[#D5D2CA] px-2.5 py-1.5 font-sans text-xs font-semibold text-[#141413] tabular-nums focus:border-[#141413] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Nút Đặt lại & Xong */}
          <div className="flex items-center justify-between gap-2 border-t border-[#EFECE6] pt-3.5">
            <button
              type="button"
              disabled={!hasDraftOrAppliedFilter}
              onClick={handleResetClick}
              className="text-[11px] font-medium tracking-[0.1em] uppercase text-neutral-500 hover:text-[#141413] disabled:opacity-35 cursor-pointer"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              className="font-display border border-[#141413] bg-white px-5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#141413] uppercase hover:bg-[#FAF9F7] cursor-pointer"
            >
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
