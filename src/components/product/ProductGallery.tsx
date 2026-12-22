"use client";

import React from "react";
import { Product, ProductColor } from "@/types/store";
import { GarmentViewAngle, GarmentVisual } from "./GarmentVisual";

interface ProductGalleryProps {
  product: Product;
  activeColor?: ProductColor;
  activeImageIdx: number;
  onSelectImage: (idx: number) => void;
}

const FALLBACK_ANGLES: GarmentViewAngle[] = ["front", "back", "detail", "spec"];

export function ProductGallery({
  product,
  activeColor,
  activeImageIdx,
  onSelectImage,
}: ProductGalleryProps) {
  const colorImages = activeColor?.images ?? [];

  if (colorImages.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {FALLBACK_ANGLES.map((angle) => (
          <div key={angle} className="aspect-[3/4] overflow-hidden bg-[#F7F6F3]">
            <GarmentVisual
              silhouette={product.silhouette}
              colorHex={activeColor?.hex ?? "#1F1F1F"}
              colorName={activeColor?.name}
              productCode={product.code}
              angle={angle}
              className="h-full w-full"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Mobile / Tablet: Ảnh chính lớn + hàng thumbnail chọn nhanh */}
      <div className="lg:hidden space-y-3">
        <div className="aspect-[3/4] w-full overflow-hidden bg-[#F7F6F3]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={colorImages[activeImageIdx] ?? colorImages[0]}
            alt={`${product.name} - ${activeImageIdx + 1}`}
            className="h-full w-full object-cover object-center"
          />
        </div>
        {colorImages.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {colorImages.map((imgUrl, idx) => (
              <button
                key={imgUrl}
                type="button"
                onClick={() => onSelectImage(idx)}
                className={`aspect-[3/4] overflow-hidden bg-[#F7F6F3] border transition-all cursor-pointer ${
                  idx === activeImageIdx
                    ? "border-[#141413]"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`Thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop: Editorial Lookbook Stream */}
      <div className="hidden lg:grid lg:grid-cols-2 lg:gap-3">
        {colorImages.map((imgUrl, idx) => (
          <div
            key={imgUrl}
            className={`overflow-hidden bg-[#F7F6F3] ${
              colorImages.length % 2 === 1 && idx === 0
                ? "col-span-2 aspect-[4/5]"
                : "aspect-[3/4]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl}
              alt={`${product.name} view ${idx + 1}`}
              loading={idx < 2 ? "eager" : "lazy"}
              className="h-full w-full object-cover object-center hover:scale-[1.02] transition-transform duration-700"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
