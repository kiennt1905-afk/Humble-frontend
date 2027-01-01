"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { GroupedApiProduct, resolveColorHex } from "@/lib/api/catalogApi";
import { formatVND } from "@/lib/format";
import { useStore } from "@/context/StoreContext";
import { GarmentVisual } from "./GarmentVisual";

interface ApiProductCardProps {
  item: GroupedApiProduct;
}

export function ApiProductCard({ item }: ApiProductCardProps) {
  const { isInWishlist, toggleWishlist } = useStore();
  const [selectedColorId, setSelectedColorId] = useState(
    item.variants[0]?.colorId ?? ""
  );
  const [brokenUrls, setBrokenUrls] = useState<Record<string, true>>({});

  const activeVariant =
    item.variants.find((v) => v.colorId === selectedColorId) ??
    item.variants[0];

  const primaryUrl =
    activeVariant?.imageUrl && !brokenUrls[activeVariant.imageUrl]
      ? activeVariant.imageUrl
      : item.variants.find((v) => v.imageUrl && !brokenUrls[v.imageUrl])
          ?.imageUrl ?? "";

  const markBroken = (url: string) => {
    setBrokenUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const storeProductId = `api-${item.productId}`;
  const wishlisted = isInWishlist(storeProductId);

  const priceNum = Number(item.basePrice) || 0;
  const detailHref = `/products/${item.slug}?productId=${encodeURIComponent(
    item.productId
  )}${activeVariant ? `&color=${encodeURIComponent(activeVariant.colorCode)}` : ""}`;

  return (
    <div className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F6F3]">
        <Link href={detailHref} className="block h-full w-full">
          {primaryUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={primaryUrl}
              alt={item.name}
              loading="lazy"
              onError={() => markBroken(primaryUrl)}
              className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <GarmentVisual
              silhouette="tee"
              colorHex={resolveColorHex(activeVariant?.colorCode)}
              colorName={activeVariant?.colorCode}
              className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
            />
          )}
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(storeProductId);
          }}
          aria-label={wishlisted ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
          title={wishlisted ? "Bỏ khỏi Yêu thích" : "Lưu vào Yêu thích"}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#141413] backdrop-blur-xs transition-all hover:bg-white cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 stroke-[1.6] transition-transform ${
              wishlisted ? "fill-[#141413] text-[#141413] scale-105" : ""
            }`}
          />
        </button>
      </div>

      <div className="mt-3.5 flex flex-col gap-1">
        <Link
          href={detailHref}
          className="font-display text-[14px] sm:text-[15px] font-normal tracking-[0.05em] text-[#141413] uppercase group-hover:opacity-70 transition-opacity line-clamp-1"
        >
          {item.name}
        </Link>

        <div className="flex items-center justify-between gap-2">
          <span className="font-sans text-[13px] sm:text-sm font-semibold text-[#141413] tabular-nums">
            {formatVND(priceNum)}
          </span>

          {item.variants.length > 0 && (
            <div className="flex items-center gap-1.5">
              {item.variants.map((v) => {
                const active = v.colorId === activeVariant?.colorId;
                return (
                  <button
                    key={v.colorId}
                    type="button"
                    onClick={() => setSelectedColorId(v.colorId)}
                    title={v.colorCode}
                    aria-label={`Chọn màu ${v.colorCode}`}
                    className={`h-3 w-3 rounded-full border transition-all cursor-pointer ${
                      active
                        ? "border-[#141413] ring-1 ring-[#141413] ring-offset-1"
                        : "border-neutral-300 hover:border-neutral-500"
                    }`}
                    style={{ backgroundColor: resolveColorHex(v.colorCode) }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
