"use client";

import React from "react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";
import { TopMegaHeader } from "@/components/layout/Header";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";
import { HeroSplitBanner } from "./HeroSplitBanner";
import { HomeCollectionSection } from "./HomeCollectionSection";

export function HomePageView() {
  const { products } = useStore();

  return (
    <div className="bg-white">
      <TopMegaHeader />
      <HeroSplitBanner />

      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:px-12 space-y-20">
        {brandConfig.collections.map((col) => {
          const collectionProducts = products
            .filter((p) => !p.isDiscontinued && p.collectionSlug === col.slug)
            .slice(0, 4);

          return (
            <HomeCollectionSection
              key={col.slug}
              slug={col.slug}
              number={col.number}
              season={col.season}
              name={col.name}
              products={collectionProducts}
            />
          );
        })}
      </div>

      <RecentlyViewedSection />
    </div>
  );
}
