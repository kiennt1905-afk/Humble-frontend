"use client";

import React from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { brandConfig } from "@/config/brand";

interface ShopFilterSidebarProps {
  activeCategory: string;
  onlyNewDrop: boolean;
  onlyEssentials: boolean;
  isShopAllActive: boolean;
  onApplyFilter: (updates: Record<string, string | null>) => void;
  onCloseMobile: () => void;
}

export function ShopFilterSidebar({
  activeCategory,
  onlyNewDrop,
  onlyEssentials,
  isShopAllActive,
  onApplyFilter,
  onCloseMobile,
}: ShopFilterSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-block py-1 hover:opacity-75 transition-opacity"
            title="Về trang chủ"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brandConfig.logos.black}
              alt={brandConfig.name}
              className="h-5 w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 text-[#141413] lg:hidden cursor-pointer"
            aria-label="Đóng bộ lọc"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>

        <div className="space-y-2.5 pt-1">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#141413] uppercase">
            SHOP
          </p>
          <ul className="space-y-1.5 text-[11.5px] tracking-[0.12em] uppercase">
            <li>
              <button
                type="button"
                onClick={() =>
                  onApplyFilter({
                    category: null,
                    collection: null,
                    drop: null,
                    essential: null,
                  })
                }
                className={`text-left transition-colors cursor-pointer ${
                  isShopAllActive
                    ? "font-semibold text-[#141413] underline underline-offset-4"
                    : "text-neutral-500 hover:text-[#141413]"
                }`}
              >
                ALL
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() =>
                  onApplyFilter({
                    drop: "new",
                    essential: null,
                    collection: null,
                    category: null,
                  })
                }
                className={`text-left transition-colors cursor-pointer ${
                  onlyNewDrop
                    ? "font-semibold text-[#141413] underline underline-offset-4"
                    : "text-neutral-500 hover:text-[#141413]"
                }`}
              >
                NEW ARRIVALS
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() =>
                  onApplyFilter({
                    essential: "true",
                    drop: null,
                    collection: null,
                    category: null,
                  })
                }
                className={`text-left transition-colors cursor-pointer ${
                  onlyEssentials
                    ? "font-semibold text-[#141413] underline underline-offset-4"
                    : "text-neutral-500 hover:text-[#141413]"
                }`}
              >
                ESSENTIALS
              </button>
            </li>
            {[
              { id: "tops", label: "TOPS" },
              { id: "bottoms", label: "PANTS & SHORTS" },
              { id: "outerwear", label: "OUTERWEAR" },
              { id: "accessories", label: "ACCESSORIES" },
            ].map((item) => {
              const active =
                activeCategory === item.id && !onlyNewDrop && !onlyEssentials;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyFilter({
                        category: item.id,
                        drop: null,
                        essential: null,
                      })
                    }
                    className={`text-left transition-colors cursor-pointer ${
                      active
                        ? "font-semibold text-[#141413] underline underline-offset-4"
                        : "text-neutral-500 hover:text-[#141413]"
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
