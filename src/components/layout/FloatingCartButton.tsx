"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";

export function FloatingCartButton({
  totalItems,
  desktopOnly = false,
}: {
  totalItems: number;
  desktopOnly?: boolean;
}) {
  const pathname = usePathname();
  const isShopRoute = pathname.startsWith("/products");

  if (!isShopRoute) {
    return null;
  }

  return (
    <Link
      href="/cart"
      aria-label="Giỏ hàng"
      title={`Giỏ hàng (${totalItems})`}
      className={`${
        desktopOnly ? "hidden lg:flex" : "flex"
      } fixed right-2.5 bottom-5 sm:right-6 sm:bottom-6 z-40 h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-[#141413] bg-[#EFEBE2]/90 text-[#141413] backdrop-blur-xl shadow-[0_10px_28px_-4px_rgba(20,20,19,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:border-black hover:bg-[#E6E0D4] hover:shadow-[0_14px_32px_-4px_rgba(20,20,19,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]`}
    >
      <ShoppingBag className="h-5 w-5 stroke-[1.55]" />
      {totalItems > 0 && (
        <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-[#F5F2EB] bg-[#2C2A27] px-1 text-[10px] font-semibold leading-none text-[#FAF9F6] tabular-nums shadow-sm">
          {totalItems}
        </span>
      )}
    </Link>
  );
}
