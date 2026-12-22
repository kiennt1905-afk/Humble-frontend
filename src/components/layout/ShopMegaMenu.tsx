"use client";

import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";

interface ShopMegaMenuProps {
  onOpen: () => void;
  onClose: () => void;
}

/**
 * Dropdown Mega-Menu khi rê chuột vào chữ "SHOP" trên thanh Header:
 * Nền trắng ngà mờ bán trong suốt để nhìn thấy ảnh Hero mờ nhẹ phía sau.
 */
export function ShopMegaMenu({ onOpen, onClose }: ShopMegaMenuProps) {
  return (
    <div
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      className="hidden lg:block absolute top-full inset-x-0 z-50 bg-[#F4F1EA]/42 backdrop-blur-[7px] text-[#141413] border-t border-white/45 border-b border-[#E2DED5]/75 shadow-[0_20px_48px_rgba(20,20,19,0.08)]"
    >
      <div className="mx-auto max-w-[1480px] px-10 py-9">
        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Cụm 4 cột chữ bên trái (7/12 cột) */}
          <div className="col-span-7 grid grid-cols-4 gap-6 [text-shadow:0_1px_12px_rgba(255,255,255,0.65)]">
            <div className="space-y-6">
              <div>
                <Link
                  href="/products?drop=new"
                  onClick={onClose}
                  className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
                >
                  NEW ARRIVALS
                </Link>
              </div>
              <div>
                <Link
                  href="/products?essential=true"
                  onClick={onClose}
                  className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
                >
                  ESSENTIALS
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <Link
                href="/products?category=tops"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                TOP
              </Link>
              <ul className="space-y-2 text-xs font-medium tracking-[0.1em] text-[#22211F] uppercase">
                <li>
                  <Link
                    href="/products?category=tops&q=raglan"
                    onClick={onClose}
                    className="hover:text-black hover:underline underline-offset-4"
                  >
                    RIBBED RAGLAN
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?category=tops&gender=women"
                    onClick={onClose}
                    className="hover:text-black hover:underline underline-offset-4"
                  >
                    BABY TEE
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?category=tops&q=tank"
                    onClick={onClose}
                    className="hover:text-black hover:underline underline-offset-4"
                  >
                    TANKTOP & VEST
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <Link
                href="/products?category=bottoms"
                onClick={onClose}
                className="font-display text-sm font-semibold tracking-[0.14em] uppercase text-[#141413] hover:opacity-60 transition-opacity block"
              >
                BOTTOM
              </Link>
              <ul className="space-y-2 text-xs font-medium tracking-[0.1em] text-[#22211F] uppercase">
                <li>
                  <Link
                    href="/products?category=bottoms&q=trousers"
                    onClick={onClose}
                    className="hover:text-black hover:underline underline-offset-4"
                  >
                    TROUSERS
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?category=bottoms&q=shorts"
                    onClick={onClose}
                    className="hover:text-black hover:underline underline-offset-4"
                  >
                    BEADED SHORTS
                  </Link>
                </li>
              </ul>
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
                      href={`/products?collection=${col.slug}`}
                      onClick={onClose}
                      className="hover:text-black hover:underline underline-offset-4 block leading-snug"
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
            <Link
              href={brandConfig.megaMenuSpotlight.hotItem.href}
              onClick={onClose}
              className="group block"
            >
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

            <Link
              href={brandConfig.megaMenuSpotlight.essentials.href}
              onClick={onClose}
              className="group block"
            >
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
