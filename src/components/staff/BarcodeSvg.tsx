"use client";

import React from "react";

/**
 * Sinh mã vạch 1D (Barcode) trực quan theo mã SKU để in/xem tem mác sản phẩm.
 */
export function BarcodeSvg({
  value,
  height = 56,
  className = "",
}: {
  value: string;
  height?: number;
  className?: string;
}) {
  // Tạo chuỗi thanh vạch đen/trắng ổn định theo mã SKU (tương thích hiển thị tem barcode 1D)
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 8;

  // Vạch bắt đầu chuẩn barcode
  bars.push({ x: cursor, w: 2 });
  cursor += 3;
  bars.push({ x: cursor, w: 1 });
  cursor += 3;

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const b1 = (code % 3) + 1;
    const g1 = ((code >> 2) % 2) + 1;
    const b2 = ((code >> 3) % 2) + 1;
    const g2 = ((code >> 4) % 2) + 1;

    bars.push({ x: cursor, w: b1 });
    cursor += b1 + g1;
    bars.push({ x: cursor, w: b2 });
    cursor += b2 + g2;
  }

  // Vạch kết thúc chuẩn barcode
  bars.push({ x: cursor, w: 1 });
  cursor += 2;
  bars.push({ x: cursor, w: 2 });
  cursor += 10;

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      <svg
        viewBox={`0 0 ${cursor} ${height}`}
        className="w-full max-w-[240px]"
        style={{ height }}
        aria-label={`Barcode ${value}`}
      >
        <rect x="0" y="0" width={cursor} height={height} fill="#FFFFFF" />
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={4}
            width={bar.w}
            height={height - 8}
            fill="#141413"
          />
        ))}
      </svg>
      <span className="mt-1.5 font-mono text-xs font-semibold tracking-[0.2em] text-[#202124]">
        {value}
      </span>
    </div>
  );
}
