"use client";

import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";

/**
 * Khung ảnh đôi 50/50 tràn màn hình đầu Trang chủ (responsive xếp dọc không đè nhau trên điện thoại).
 */
export function HeroSplitBanner() {
  return (
    <section className="w-full overflow-hidden bg-[#EAE8E2]">
      <div className="grid grid-cols-1 md:h-[calc(100svh-64px)] md:min-h-[560px] md:grid-cols-2">
        <Link
          href="/products?collection=signature-ribbed"
          className="group relative block aspect-[3/4] w-full overflow-hidden bg-[#ECEAE4] md:aspect-auto md:h-full md:min-h-0"
          title="Khám phá Signature Ribbed Series"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.heroSplit.leftImage}
            alt={brandConfig.heroSplit.leftAlt}
            className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
          />
        </Link>

        <Link
          href="/products?collection=signature-ribbed"
          className="group relative block aspect-[3/4] w-full overflow-hidden bg-[#2C2B27] md:aspect-auto md:h-full md:min-h-0"
          title="Khám phá Signature Ribbed Series"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.heroSplit.rightImage}
            alt={brandConfig.heroSplit.rightAlt}
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
          />
        </Link>
      </div>
    </section>
  );
}
