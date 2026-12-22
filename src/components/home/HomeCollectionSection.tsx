"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface HomeCollectionSectionProps {
  slug: string;
  number: string;
  season: string;
  name: string;
  products: Product[];
}

export function HomeCollectionSection({
  slug,
  number,
  season,
  name,
  products,
}: HomeCollectionSectionProps) {
  const collectionHref = `/products?collection=${slug}`;

  return (
    <section className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E4DF] pb-4">
        <div>
          <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
            {number} • {season}
          </p>
          <Link href={collectionHref} className="group inline-block">
            <h2 className="font-display mt-1 text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase text-[#141413] group-hover:opacity-70 transition-opacity">
              {name}
            </h2>
          </Link>
        </div>

        <Link
          href={collectionHref}
          className="font-display inline-flex items-center gap-1.5 text-xs tracking-[0.15em] uppercase text-[#141413] underline underline-offset-4 hover:opacity-70 transition-opacity"
        >
          <span>XEM COLLECTION ({products.length})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 sm:gap-x-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
