"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ApiCategory,
  fetchCategories,
  getCachedCategories,
} from "@/lib/api/catalogApi";

interface MobileNavMenuProps {
  onClose: () => void;
}

export function MobileNavMenu({ onClose }: MobileNavMenuProps) {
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
        // ignore
      });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [categories.length]);

  return (
    <div className="border-t border-[#F0EEE9] bg-white px-5 py-6 lg:hidden">
      <div className="space-y-4 text-xs tracking-[0.14em] uppercase">
        <Link
          href="/products"
          onClick={onClose}
          className="block font-semibold text-[#141413]"
        >
          SHOP ALL
        </Link>

        <div className="border-t border-[#F0EEE9] pt-3 space-y-2">
          <p className="text-[10px] text-neutral-400">CATEGORIES</p>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-700">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?categories=${encodeURIComponent(cat.id)}`}
                onClick={onClose}
                className="py-0.5 hover:text-[#141413]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="border-t border-[#F0EEE9] pt-3 flex items-center gap-5 text-neutral-600">
          <Link href="/about" onClick={onClose}>
            ABOUT
          </Link>
          <Link href="/faq" onClick={onClose}>
            FAQ
          </Link>
        </div>
      </div>
    </div>
  );
}
