"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";
import {
  ApiCategory,
  classifyCategoryGroup,
  fetchCategories,
  getCachedCategories,
} from "@/lib/api/catalogApi";

interface ShopMegaMenuProps {
  onOpen: () => void;
  onClose: () => void;
}

/**
 * Dropdown Mega-Menu khi rê chuột vào chữ "SHOP" trên thanh Header:
 * Chia các mục từ API GET /api/v1/categories thành TOP, BOTTOM và ACCESSORIES.
 */
export function ShopMegaMenu({ onOpen, onClose }: ShopMegaMenuProps) {
  const [categories, setCategories] = useState<ApiCategory[]>(() =>
    getCachedCategories()
  );

  useEffect(() => {
    if (categories.length > 0) return;
    const controller = new AbortController();
    let mounted = true;
    fetchCategories(controller.signal)
      .then((list) => {
        if (mounted) setCategories(list);
      })
      .catch(() => {
        // Bỏ qua lỗi mạng nhẹ ở dropdown
      });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [categories.length]);

  const grouped = useMemo(() => {
    const top: ApiCategory[] = [];
    const bottom: ApiCategory[] = [];
    const accessories: ApiCategory[] = [];
    for (const cat of categories) {
      const g = classifyCategoryGroup(cat);
      if (g === "top") top.push(cat);
      else if (g === "bottom") bottom.push(cat);
      else accessories.push(cat);
    }
    return { top, bottom, accessories };
  }, [categories]);

  return (
    <div
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      className="hidden lg:block absolute top-full inset-x-0 z-50 bg-[#F4F1EA]/42 backdrop-blur-[7px] text-[#141413] border-t border-white/45 border-b border-[#E2DED5]/75 shadow-[0_20px_48px_rgba(20,20,19,0.08)]"
    >
      <div className="mx-auto max-w-[1480px] px-10 py-9">
        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Cụm 4 cột bên trái: TOP | BOTTOM | ACCESSORIES | COLLECTION */}
          <div className="col-span-7 grid grid-cols-4 gap-6 [text-shadow:0_1px_12px_rgba(255,255,255,0.65)]">
            <div className="space-y-3">
              <Link
                href="/products?group=top"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                TOP
              </Link>
              <ul className="space-y-2 text-xs font-medium tracking-[0.1em] text-[#22211F] uppercase">
                {grouped.top.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/products?categories=${encodeURIComponent(cat.id)}`}
                      onClick={onClose}
                      className="hover:text-black hover:underline underline-offset-4 block uppercase"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <Link
                href="/products?group=bottom"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                BOTTOM
              </Link>
              <ul className="space-y-2 text-xs font-medium tracking-[0.1em] text-[#22211F] uppercase">
                {grouped.bottom.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/products?categories=${encodeURIComponent(cat.id)}`}
                      onClick={onClose}
                      className="hover:text-black hover:underline underline-offset-4 block uppercase"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <Link
                href="/products?group=accessories"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                ACCESSORIES
              </Link>
              {grouped.accessories.length > 0 && (
                <ul className="space-y-2 text-xs font-medium tracking-[0.1em] text-[#22211F] uppercase">
                  {grouped.accessories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/products?categories=${encodeURIComponent(cat.id)}`}
                        onClick={onClose}
                        className="hover:text-black hover:underline underline-offset-4 block uppercase"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3">
              <Link
                href="/products"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                COLLECTION
              </Link>
              <ul className="space-y-2 text-xs font-medium tracking-[0.08em] text-[#22211F] uppercase">
                {brandConfig.collections.map((col) => (
                  <li key={col.slug}>
                    <Link
                      href="/products"
                      onClick={onClose}
                      className="hover:text-black hover:underline underline-offset-4 block leading-snug uppercase"
                    >
                      {col.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Cụm phải (5/12 cột): 2 khung ảnh HOT ITEM và ESSENTIALS */}
          <div className="col-span-5 grid grid-cols-2 gap-5">
            <Link href="/products" onClick={onClose} className="group block">
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#E5E1D8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brandConfig.megaMenuSpotlight.hotItem.image}
                  alt={brandConfig.megaMenuSpotlight.hotItem.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 font-display text-xs font-semibold tracking-[0.16em] text-[#141413] uppercase [text-shadow:0_1px_10px_rgba(255,255,255,0.75)]">
                {brandConfig.megaMenuSpotlight.hotItem.label}
              </p>
            </Link>

            <Link href="/products" onClick={onClose} className="group block">
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#E5E1D8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brandConfig.megaMenuSpotlight.essentials.image}
                  alt={brandConfig.megaMenuSpotlight.essentials.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 font-display text-xs font-semibold tracking-[0.16em] text-[#141413] uppercase [text-shadow:0_1px_10px_rgba(255,255,255,0.75)]">
                {brandConfig.megaMenuSpotlight.essentials.label}
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
