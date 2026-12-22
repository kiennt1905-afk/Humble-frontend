"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { brandConfig } from "@/config/brand";
import { ProductCard } from "@/components/product/ProductCard";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";

export default function WishlistPage() {
  const { wishlistProducts, clearWishlist } = useStore();

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E6E4DF] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
              SAVED ITEMS
            </p>
            <h1 className="font-display mt-1 text-3xl sm:text-4xl font-medium tracking-[0.05em] uppercase text-[#141413]">
              DANH SÁCH YÊU THÍCH ({wishlistProducts.length})
            </h1>
          </div>

          <div className="flex items-center gap-5 text-xs">
            <Link
              href="/products"
              className="text-neutral-600 hover:text-[#141413] underline underline-offset-4"
            >
              ← Tiếp tục mua sắm
            </Link>
            {wishlistProducts.length > 0 && (
              <button
                type="button"
                onClick={clearWishlist}
                className="text-neutral-400 hover:text-red-700 underline underline-offset-4 cursor-pointer"
              >
                Xóa tất cả
              </button>
            )}
          </div>
        </div>

        {wishlistProducts.length === 0 ? (
          <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-20 px-4 text-center">
            <Heart className="mx-auto h-7 w-7 text-neutral-300 stroke-[1.3]" />
            <p className="font-display mt-4 text-lg font-medium tracking-[0.1em] text-[#141413] uppercase">
              CHƯA CÓ SẢN PHẨM YÊU THÍCH
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-neutral-500 leading-relaxed">
              Nhấn vào biểu tượng trái tim trên bất kỳ thiết kế nào của {brandConfig.name} để lưu lại tại đây.
            </p>
            <Link
              href="/products"
              className="font-display mt-7 inline-flex items-center gap-2.5 bg-[#141413] px-8 py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 transition-colors"
            >
              <span>KHÁM PHÁ SẢN PHẨM</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 sm:gap-x-6">
            {wishlistProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      <RecentlyViewedSection />
    </div>
  );
}
