"use client";

import React from "react";
import { X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Product } from "@/types/store";

interface SizeGuideModalProps {
  product: Product;
  onClose: () => void;
}

export function SizeGuideModal({ product, onClose }: SizeGuideModalProps) {
  const sizeColumns = product.sizeColumns ?? {
    lengthLabel: "Chiều dài",
    widthLabel: "Độ rộng",
    secondaryLabel: "Vai / Vòng eo",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-2xl bg-white border border-[#141413] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-[#E6E4DF] pb-4">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
              SIZE CHART & MEASUREMENTS
            </p>
            <h3 className="font-display text-lg font-medium tracking-[0.06em] uppercase mt-0.5 text-[#141413]">
              BẢNG SỐ ĐO — {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-neutral-500 hover:text-[#141413] cursor-pointer"
            aria-label="Đóng bảng size"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 overflow-x-auto border border-[#E6E4DF]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6E4DF] bg-[#FAF9F7] font-semibold uppercase tracking-wider text-[#141413]">
                <th className="py-3 px-3.5">Size</th>
                <th className="py-3 px-3.5">{sizeColumns.lengthLabel}</th>
                <th className="py-3 px-3.5">{sizeColumns.widthLabel}</th>
                <th className="py-3 px-3.5">{sizeColumns.secondaryLabel}</th>
                <th className="py-3 px-3.5">Gợi ý chiều cao & cân nặng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE9]">
              {product.sizeChart.map((row) => (
                <tr key={row.size} className="hover:bg-[#FAF9F7]">
                  <td className="py-3 px-3.5 font-semibold text-[#141413]">
                    {row.size}
                  </td>
                  <td className="py-3 px-3.5 text-neutral-700">{row.length}</td>
                  <td className="py-3 px-3.5 text-neutral-700">{row.width}</td>
                  <td className="py-3 px-3.5 text-neutral-700">
                    {row.shoulderOrWaist}
                  </td>
                  <td className="py-3 px-3.5 text-neutral-600">
                    {row.fitNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 bg-[#FAF9F7] p-4 space-y-1.5 text-xs text-neutral-600 leading-relaxed">
          <p className="font-medium text-[#141413]">Hướng dẫn lấy số đo:</p>
          {brandConfig.policies.measurementGuide.slice(0, 3).map((tip, idx) => (
            <p key={idx}>• {tip}</p>
          ))}
          <p className="pt-1 text-[11px] text-neutral-500">
            * Size: <strong>{product.sizeChart.map((r) => r.size).join(" / ")}</strong> ({product.modelInfo}). Sai số đo thủ công ±1 – 1.5cm.
          </p>
        </div>
      </div>
    </div>
  );
}
