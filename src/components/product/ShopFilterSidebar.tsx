"use client";

import React, { useMemo } from "react";
import { X } from "lucide-react";
import { ApiCategory, classifyCategoryGroup } from "@/lib/api/catalogApi";

export type CategoryGroupKey = "top" | "bottom" | "accessories";

interface ShopFilterSidebarProps {
  categories: ApiCategory[];
  categoriesLoading?: boolean;
  activeCategoryId: string | null;
  activeGroup: CategoryGroupKey | null;
  onSelectAll: () => void;
  onSelectGroup: (group: CategoryGroupKey) => void;
  onSelectCategory: (categoryId: string) => void;
  onCloseMobile: () => void;
}

const SIDEBAR_BG_IMAGE = "/images/products/raglan-tee-1.jpg";

export function ShopFilterSidebar({
  categories,
  categoriesLoading = false,
  activeCategoryId,
  activeGroup,
  onSelectAll,
  onSelectGroup,
  onSelectCategory,
  onCloseMobile,
}: ShopFilterSidebarProps) {
  const grouped = useMemo(() => {
    const top: ApiCategory[] = [];
    const bottom: ApiCategory[] = [];
    const accessories: ApiCategory[] = [];

    for (const cat of categories) {
      const group = classifyCategoryGroup(cat);
      if (group === "top") top.push(cat);
      else if (group === "bottom") bottom.push(cat);
      else accessories.push(cat);
    }

    return { top, bottom, accessories };
  }, [categories]);

  const sections: Array<{
    key: CategoryGroupKey;
    title: string;
    items: ApiCategory[];
  }> = [
    { key: "top", title: "TOP", items: grouped.top },
    { key: "bottom", title: "BOTTOM", items: grouped.bottom },
    { key: "accessories", title: "ACCESSORIES", items: grouped.accessories },
  ];

  const isAllActive = !activeCategoryId && !activeGroup;

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-white">
      {/* Nền ảnh quần áo trọn vẹn ở nửa dưới sidebar, chuyển sắc mềm từ nền trắng phía trên giống trang Staff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] overflow-hidden select-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SIDEBAR_BG_IMAGE}
          alt=""
          className="h-full w-full object-cover object-[54%_60%] opacity-90 scale-[1.02]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.96) 18%, rgba(255,255,255,0.68) 42%, rgba(255,255,255,0.14) 72%, rgba(255,255,255,0) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 flex h-full flex-col overflow-y-auto px-6 py-7 lg:px-8 lg:py-9">
        <div className="space-y-6 pb-20">
          <div className="flex items-center justify-between lg:hidden border-b border-[#EFECE6] pb-3">
            <span className="font-display text-xs font-semibold tracking-[0.18em] text-[#141413] uppercase">
              FILTER
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1 text-[#141413] cursor-pointer"
              aria-label="Đóng bộ lọc"
            >
              <X className="h-5 w-5 stroke-[1.5]" />
            </button>
          </div>

          {/* ALL ITEMS */}
          <div>
            <button
              type="button"
              onClick={onSelectAll}
              className={`text-left text-[12px] tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                isAllActive
                  ? "font-semibold text-[#141413] underline underline-offset-4"
                  : "font-medium text-neutral-600 hover:text-[#141413]"
              }`}
            >
              ALL ITEMS
            </button>
          </div>

          {categoriesLoading && categories.length === 0 ? (
            <p className="text-[11px] tracking-[0.12em] text-neutral-400 uppercase">
              ĐANG TẢI...
            </p>
          ) : (
            <div className="space-y-6">
              {sections.map((section) => {
                const isGroupActive =
                  activeGroup === section.key && !activeCategoryId;
                return (
                  <div key={section.key} className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectGroup(section.key)}
                      className={`font-display text-left text-[12px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                        isGroupActive
                          ? "text-[#141413] underline underline-offset-4"
                          : "text-[#141413] hover:opacity-65"
                      }`}
                    >
                      {section.title}
                    </button>

                    {section.items.length > 0 && (
                      <ul className="space-y-2 pl-2 text-[11.5px] tracking-[0.12em]">
                        {section.items.map((cat) => {
                          const active = activeCategoryId === cat.id;
                          return (
                            <li key={cat.id}>
                              <button
                                type="button"
                                onClick={() => onSelectCategory(cat.id)}
                                className={`text-left uppercase transition-colors cursor-pointer ${
                                  active
                                    ? "font-semibold text-[#141413] underline underline-offset-4"
                                    : "text-neutral-600 hover:text-[#141413]"
                                }`}
                              >
                                {cat.name.toUpperCase()}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
