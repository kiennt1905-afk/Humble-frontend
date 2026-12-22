"use client";

import React from "react";
import { GarmentSilhouette } from "@/types/store";

export type GarmentViewAngle = "front" | "back" | "detail" | "spec";

interface GarmentVisualProps {
  silhouette: GarmentSilhouette;
  colorHex: string;
  colorName?: string;
  productCode?: string;
  angle?: GarmentViewAngle;
  imageUrl?: string;
  className?: string;
  compact?: boolean;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export function GarmentVisual({
  silhouette,
  colorHex,
  colorName,
  angle = "front",
  imageUrl,
  className = "",
  compact = false,
}: GarmentVisualProps) {
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden bg-[#F7F6F3] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={colorName ?? "Humble Narcissist Garment"}
          className="h-full w-full object-cover object-center"
          loading="lazy"
        />
      </div>
    );
  }

  const light = isLightHex(colorHex);
  const strokeColor = light ? "#2A2927" : "#EAE8E3";

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#F7F6F3] select-none ${className}`}
    >
      <svg
        viewBox="0 0 240 280"
        className={`relative z-10 transition-transform duration-500 ${
          compact ? "h-[74%] w-[74%]" : "h-[64%] w-[64%]"
        }`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {(silhouette === "tee" ||
          silhouette === "polo" ||
          silhouette === "shirt") && (
          <path
            d="M78 46 C96 58, 144 58, 162 46 L210 78 L192 126 L167 114 L167 232 L73 232 L73 114 L48 126 L30 78 Z"
            fill={colorHex}
            stroke="#262626"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {silhouette === "tank" && (
          <path
            d="M86 44 C98 74, 142 74, 154 44 L168 44 C164 88, 174 106, 174 126 L172 232 L68 232 L66 126 C66 106, 76 88, 72 44 Z"
            fill={colorHex}
            stroke="#262626"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {(silhouette === "hoodie" || silhouette === "jacket") && (
          <g>
            <path
              d="M88 52 C86 24, 154 24, 152 52 Z"
              fill={colorHex}
              stroke="#262626"
              strokeWidth="1.4"
            />
            <path
              d="M84 50 L156 50 L210 92 L190 218 L168 214 L166 122 L166 230 L74 230 L74 122 L72 214 L50 218 L30 92 Z"
              fill={colorHex}
              stroke="#262626"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {angle !== "back" && (
              <line
                x1="120"
                y1="52"
                x2="120"
                y2="230"
                stroke={strokeColor}
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            )}
          </g>
        )}

        {silhouette === "pants" && (
          <path
            d="M74 36 L166 36 L182 244 L132 244 L120 110 L108 244 L58 244 Z"
            fill={colorHex}
            stroke="#262626"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {(silhouette === "shorts" || silhouette === "jorts") && (
          <path
            d="M72 56 L168 56 L180 184 L128 184 L120 122 L112 184 L60 184 Z"
            fill={colorHex}
            stroke="#262626"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {silhouette === "bag" && (
          <g>
            <path
              d="M92 92 C92 54, 148 54, 148 92"
              stroke="#262626"
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M58 92 L182 92 L172 216 L68 216 Z"
              fill={colorHex}
              stroke="#262626"
              strokeWidth="1.4"
            />
          </g>
        )}

        {silhouette === "cap" && (
          <g>
            <path
              d="M56 154 C56 96, 174 92, 178 154 Z"
              fill={colorHex}
              stroke="#262626"
              strokeWidth="1.4"
            />
            <path
              d="M54 154 C96 148, 166 152, 206 168 C176 176, 108 170, 54 154 Z"
              fill={colorHex}
              stroke="#262626"
              strokeWidth="1.4"
            />
          </g>
        )}
      </svg>

      {!compact && (
        <span className="mt-2 text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
          HUMBLE NARCISSIST ARCHIVE
        </span>
      )}
    </div>
  );
}
