"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "@/types/store";
import { formatVND } from "@/lib/format";
import { useStore } from "@/context/StoreContext";
import { GarmentVisual } from "./GarmentVisual";

export function ProductCard({ product }: { product: Product }) {
  const { isInWishlist, toggleWishlist } = useStore();
  const [selectedColorCode, setSelectedColorCode] = useState(
    product.colors[0]?.code ?? ""
  );
  const [brokenUrls, setBrokenUrls] = useState<Record<string, true>>({});

  const wishlisted = isInWishlist(product.id);

  const activeColor =
    product.colors.find((c) => c.code === selectedColorCode) ??
    product.colors[0];

  const totalAvailable = product.skus.reduce(
    (sum, s) => sum + s.availableStock,
    0
  );
  const isCompletelySoldOut = totalAvailable === 0;

  const markBroken = (url: string) => {
    setBrokenUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const activeValidImages = (activeColor?.images ?? []).filter(
    (u) => Boolean(u) && !brokenUrls[u]
  );
  const fallbackValidImage = product.colors
    .flatMap((c) => c.images ?? [])
    .find((u) => Boolean(u) && !brokenUrls[u]);

  const primaryImage = activeValidImages[0] ?? fallbackValidImage;
  const hoverImage =
    activeValidImages[1] && activeValidImages[1] !== primaryImage
      ? activeValidImages[1]
      : undefined;

  return (
    <div className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F6F3]">
        <Link
          href={`/products/${product.slug}?color=${activeColor?.code ?? ""}`}
          className="block h-full w-full"
        >
          {primaryImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={primaryImage}
                alt={product.name}
                loading="lazy"
                onError={() => markBroken(primaryImage)}
                className={`h-full w-full object-cover object-center transition-all duration-700 ${
                  hoverImage
                    ? "group-hover:opacity-0"
                    : "group-hover:scale-[1.03]"
                }`}
              />
              {hoverImage && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={hoverImage}
                  alt={`${product.name} alternate view`}
                  loading="lazy"
                  onError={() => markBroken(hoverImage)}
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-all duration-700 group-hover:opacity-100 group-hover:scale-[1.03]"
                />
              )}
            </>
          ) : (
            <GarmentVisual
              silhouette={product.silhouette}
              colorHex={activeColor?.hex ?? "#1F1F1F"}
              colorName={activeColor?.name}
              productCode={product.code}
              className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-1">
          {isCompletelySoldOut ? (
            <span className="bg-[#141413]/90 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-white uppercase">
              SOLD OUT
            </span>
          ) : (
            product.isNewDrop && (
              <span className="bg-white/90 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-medium tracking-[0.16em] text-[#141413] uppercase">
                NEW
              </span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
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
          href={`/products/${product.slug}?color=${activeColor?.code ?? ""}`}
          className="font-display text-[14px] sm:text-[15px] font-normal tracking-[0.05em] text-[#141413] uppercase group-hover:opacity-70 transition-opacity line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`font-sans text-[13px] sm:text-sm tabular-nums ${
                isCompletelySoldOut
                  ? "text-neutral-400 line-through font-normal"
                  : "text-[#141413] font-semibold"
              }`}
            >
              {formatVND(product.price)}
            </span>
            {isCompletelySoldOut && (
              <span className="text-[11px] font-semibold tracking-[0.12em] text-red-600 uppercase">
                SOLD OUT
              </span>
            )}
          </div>

          {product.colors.length > 1 && (
            <div className="flex items-center gap-1.5">
              {product.colors.map((c) => {
                const active = c.code === activeColor?.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSelectedColorCode(c.code)}
                    title={c.name}
                    aria-label={`Chọn màu ${c.name}`}
                    className={`h-3 w-3 rounded-full border transition-all cursor-pointer ${
                      active
                        ? "border-[#141413] ring-1 ring-[#141413] ring-offset-1"
                        : "border-neutral-300 hover:border-neutral-500"
                    }`}
                    style={{ backgroundColor: c.hex }}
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
