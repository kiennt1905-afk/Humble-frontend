"use client";

import React from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "./ProductCard";

interface RecentlyViewedSectionProps {
  excludeProductId?: string;
  showWhenEmpty?: boolean;
  className?: string;
}

export function RecentlyViewedSection({
  excludeProductId,
  showWhenEmpty = false,
  className = "",
}: RecentlyViewedSectionProps) {
  const { hydrated, recentlyViewedProducts, clearRecentlyViewed } = useStore();

  if (!hydrated) return null;

  const items = recentlyViewedProducts
    .filter((p) => p.id !== excludeProductId)
    .slice(0, 4);

  if (items.length === 0 && !showWhenEmpty) {
    return null;
  }

  return (
    <section className={`border-t border-[#E6E4DF] ${className}`}>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
          <div>
            <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
              RECENTLY VIEWED
            </p>
            <h2 className="font-display mt-1 text-xl sm:text-2xl font-medium tracking-[0.06em] uppercase text-[#141413]">
              SẢN PHẨM ĐÃ XEM GẦN ĐÂY
            </h2>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearRecentlyViewed}
              className="text-[11px] tracking-[0.12em] text-neutral-400 uppercase underline underline-offset-4 hover:text-[#141413] transition-colors cursor-pointer"
            >
              Xóa lịch sử xem
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="border border-[#E6E4DF] bg-[#FAF9F7] px-6 py-10 text-center">
            <Clock className="mx-auto h-5 w-5 text-neutral-400 stroke-[1.4]" />
            <p className="mt-2.5 text-xs text-neutral-600">
              Bạn chưa xem chi tiết sản phẩm nào trong phiên duyệt này. Các thiết kế bạn ghé xem sẽ tự động lưu lại tại đây để tiện so sánh và chọn lại.
            </p>
            <Link
              href="/products"
              className="font-display mt-4 inline-block border border-[#141413] px-5 py-2 text-xs font-medium tracking-[0.14em] uppercase text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
            >
              KHÁM PHÁ SẢN PHẨM
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 sm:gap-x-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
