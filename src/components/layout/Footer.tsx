"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone, RotateCcw } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";

function InstagramIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function FooterContent() {
  const { resetDemoData } = useStore();

  return (
    <footer className="border-t border-[#E6E4DF] bg-[#FAF9F7] text-[#141413] mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Cột 1: Thương hiệu & Follow Us */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brandConfig.logos.black}
                alt={brandConfig.name}
                className="h-5 w-auto object-contain"
              />
            </Link>

            <p className="text-xs leading-relaxed text-neutral-600 max-w-sm">
              {brandConfig.name} theo đuổi ngôn ngữ thiết kế tối giản đương đại — tập trung vào
              chất liệu, tỷ lệ phom dáng chuẩn xác và những chi tiết thủ công tinh tế.
            </p>

            <div className="pt-1 space-y-2.5">
              <p className="font-display text-xs font-medium tracking-[0.16em] uppercase text-[#141413]">
                FOLLOW US
              </p>
              <div className="flex items-center gap-4">
                <a
                  href={brandConfig.socials.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title={`Instagram (${brandConfig.socials.instagram.handle})`}
                  className="text-[#141413] hover:opacity-55 transition-opacity"
                >
                  <InstagramIcon className="h-[22px] w-[22px]" />
                </a>
                <a
                  href={brandConfig.socials.facebook.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title={`Facebook (${brandConfig.socials.facebook.handle})`}
                  className="text-[#141413] hover:opacity-55 transition-opacity"
                >
                  <FacebookIcon className="h-[22px] w-[22px]" />
                </a>
              </div>
            </div>
          </div>

          {/* Cột 2: Mua sắm */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-medium tracking-[0.16em] uppercase mb-4 text-[#141413]">
              MUA SẮM
            </h3>
            <ul className="space-y-2.5 text-xs text-neutral-600">
              <li>
                <Link href="/products" className="hover:text-[#141413] transition-colors">
                  Tất cả sản phẩm
                </Link>
              </li>
              <li>
                <Link href="/products?gender=men" className="hover:text-[#141413] transition-colors">
                  Thời trang Nam
                </Link>
              </li>
              <li>
                <Link href="/products?gender=women" className="hover:text-[#141413] transition-colors">
                  Thời trang Nữ
                </Link>
              </li>
              <li>
                <Link href="/products?category=tops" className="hover:text-[#141413] transition-colors">
                  Áo Thun Gân & Tank Top
                </Link>
              </li>
              <li>
                <Link href="/products?category=bottoms" className="hover:text-[#141413] transition-colors">
                  Quần Short & Quần Âu
                </Link>
              </li>
              <li>
                <Link href="/products?category=accessories" className="hover:text-[#141413] transition-colors">
                  Túi Tote & Phụ kiện
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ & Chính sách */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-medium tracking-[0.16em] uppercase mb-4 text-[#141413]">
              HỖ TRỢ & CHÍNH SÁCH
            </h3>
            <ul className="space-y-2.5 text-xs text-neutral-600">
              <li>
                <Link href="/about" className="hover:text-[#141413] transition-colors">
                  Về Humble Narcissist
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#141413] transition-colors">
                  Câu hỏi thường gặp (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/faq#size-guide" className="hover:text-[#141413] transition-colors">
                  Bảng size & Hướng dẫn số đo
                </Link>
              </li>
              <li>
                <Link href="/faq#return-policy" className="hover:text-[#141413] transition-colors">
                  Chính sách bảo hành & Đổi trả
                </Link>
              </li>
              <li>
                <Link href="/faq#care-guide" className="hover:text-[#141413] transition-colors">
                  Hướng dẫn bảo quản trang phục
                </Link>
              </li>
              <li>
                <Link href="/faq#shipping-contact" className="hover:text-[#141413] transition-colors">
                  Chính sách vận chuyển & Thanh toán
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-[#141413] transition-colors">
                  Danh sách yêu thích
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[#141413] transition-colors">
                  Giỏ hàng của tôi
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-[#141413] transition-colors">
                  Tài khoản & Lịch sử mua hàng
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 4: Thông tin liên hệ */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-xs font-medium tracking-[0.16em] uppercase mb-4 text-[#141413]">
              THÔNG TIN LIÊN HỆ
            </h3>

            <div className="space-y-2.5 text-xs text-neutral-600">
              <p className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#141413] mt-0.5 stroke-[1.5]" />
                <span>
                  Email:{" "}
                  <a
                    href={`mailto:${brandConfig.contact.email}`}
                    className="font-medium text-[#141413] underline underline-offset-4 hover:opacity-75"
                  >
                    {brandConfig.contact.email}
                  </a>
                </span>
              </p>

              <p className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#141413] mt-0.5 stroke-[1.5]" />
                <span>
                  Hotline: <strong className="text-[#141413]">{brandConfig.contact.hotline}</strong>
                  <br />
                  <span className="text-neutral-500">{brandConfig.contact.hours}</span>
                </span>
              </p>

              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#141413] mt-0.5 stroke-[1.5]" />
                <span>{brandConfig.contact.storeAddress}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-[#E6E4DF] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-500">
          <span>© 2026 {brandConfig.name}. All rights reserved.</span>

          <div className="flex items-center gap-4">
            <Link
              href="/staff"
              className="text-[11px] text-neutral-400 hover:text-[#141413] transition-colors"
              title="Cổng vận hành Nhân viên (POS & Đơn Online)"
            >
              Staff
            </Link>

            <Link
              href="/storage"
              className="text-[11px] text-neutral-400 hover:text-[#141413] transition-colors"
              title="Cổng Quản lý kho (Storage Manager)"
            >
              Storage
            </Link>

            <Link
              href="/admin"
              className="text-[11px] text-neutral-400 hover:text-[#141413] transition-colors"
              title="Cổng Quản trị (Admin)"
            >
              Admin
            </Link>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-[#141413] transition-colors cursor-pointer"
              title="Khôi phục dữ liệu tồn kho mặc định"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Làm mới kho mẫu</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterByRoute() {
  const pathname = usePathname();
  if (
    pathname.startsWith("/staff") ||
    pathname.startsWith("/storage") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }
  return <FooterContent />;
}

export function Footer() {
  return (
    <Suspense fallback={null}>
      <FooterByRoute />
    </Suspense>
  );
}
