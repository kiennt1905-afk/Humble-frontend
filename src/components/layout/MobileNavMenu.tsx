"use client";

import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";

export function MobileNavMenu({ onClose }: { onClose: () => void }) {
  return (
    <div className="border-t border-[#E6E4DF] bg-white px-5 py-6 lg:hidden">
      <div className="flex flex-col space-y-3.5 text-xs tracking-[0.15em] uppercase">
        <Link
          href="/products"
          onClick={onClose}
          className="font-semibold text-[#141413]"
        >
          SHOP ALL
        </Link>
        <Link
          href="/products?drop=new"
          onClick={onClose}
          className="text-neutral-700"
        >
          NEW ARRIVALS
        </Link>
        <Link
          href="/products?essential=true"
          onClick={onClose}
          className="text-neutral-700"
        >
          ESSENTIALS
        </Link>
        <Link
          href="/products?category=tops"
          onClick={onClose}
          className="text-neutral-700"
        >
          TOP
        </Link>
        <Link
          href="/products?category=bottoms"
          onClick={onClose}
          className="text-neutral-700"
        >
          BOTTOM
        </Link>

        <div className="border-t border-[#F0EEE9] pt-3 space-y-2">
          <p className="text-[10px] text-neutral-400">COLLECTION</p>
          {brandConfig.collections.map((col) => (
            <Link
              key={col.slug}
              href={`/products?collection=${col.slug}`}
              onClick={onClose}
              className="block text-neutral-700 py-0.5"
            >
              {col.name}
            </Link>
          ))}
        </div>

        <div className="border-t border-[#F0EEE9] pt-3 flex items-center gap-5 text-neutral-600">
          <Link href="/policies" onClick={onClose}>
            ABOUT
          </Link>
          <Link href="/policies#return-policy" onClick={onClose}>
            FAQ
          </Link>
        </div>
      </div>
    </div>
  );
}
