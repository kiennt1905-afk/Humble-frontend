/**
 * Cấu hình trung tâm của thương hiệu HUMBLE NARCISSIST.
 * Đã tách nhỏ theo từng lĩnh vực để dễ chỉnh sửa & bảo trì:
 * - ./collections.ts: Danh sách Collection, ảnh Hero 50/50, Mega-Menu & danh mục lọc
 * - ./commerce.ts: Tài khoản VietQR, phí ship, liên hệ & mạng xã hội
 * - ./policies.ts: Chính sách đổi trả, bảo quản & hướng dẫn đo size
 */
import { collectionsConfig } from "./collections";
import { commerceConfig } from "./commerce";
import { policiesConfig } from "./policies";

export const brandConfig = {
  name: "HUMBLE NARCISSIST",
  shortName: "HN",
  tagline: "INTIMATE SILHOUETTES • QUIET CONFIDENCE",
  seasonTag: "SS26 — COASTAL & INTIMATE ARCHIVE",
  logos: {
    black: "/images/brand/logo-black.png",
    white: "/images/brand/logo-white.png",
    original: "/images/brand/logo-original.jpg",
  },
  ...collectionsConfig,
  ...commerceConfig,
  policies: policiesConfig,
} as const;
