"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  User,
  X,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";
import { prefetchCategories } from "@/lib/api/catalogApi";
import { ShopMegaMenu } from "./ShopMegaMenu";
import { MobileNavMenu } from "./MobileNavMenu";
import { FloatingCartButton } from "./FloatingCartButton";

export { FloatingCartButton };

export function TopMegaHeader() {
  const router = useRouter();
  const { cart, currentUser, wishlistIds } = useStore();
  const [shopMegaOpen, setShopMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");

  // Tải sẵn danh mục ngay khi Header mount để rê chuột vào SHOP hiện danh mục tức thì
  useEffect(() => {
    prefetchCategories();
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlistIds.length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchKeyword.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <>
      <header
        className="sticky top-0 z-40 w-full bg-white border-b border-[#EFECE6]"
        onMouseLeave={() => setShopMegaOpen(false)}
      >
        <div className="mx-auto grid h-16 max-w-[1480px] grid-cols-12 items-center px-4 sm:px-8 lg:px-10">
          {/* Cột Trái: SHOP | ABOUT | FAQ */}
          <div className="col-span-3 sm:col-span-4 flex items-center gap-6">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center p-1 text-[#141413] lg:hidden cursor-pointer"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 stroke-[1.5]" />
              ) : (
                <Menu className="h-5 w-5 stroke-[1.5]" />
              )}
            </button>

            <nav className="hidden lg:flex items-center gap-7">
              <div
                className="py-5"
                onMouseEnter={() => setShopMegaOpen(true)}
              >
                <Link
                  href="/products"
                  onClick={() => setShopMegaOpen(false)}
                  className={`inline-flex items-center gap-1 text-xs font-medium tracking-[0.14em] uppercase transition-colors ${
                    shopMegaOpen
                      ? "text-[#141413] underline underline-offset-8"
                      : "text-[#141413] hover:opacity-70"
                  }`}
                >
                  <span>SHOP</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      shopMegaOpen ? "rotate-180" : ""
                    }`}
                  />
                </Link>
              </div>

              <Link
                href="/about"
                onMouseEnter={() => setShopMegaOpen(false)}
                className="text-xs font-normal tracking-[0.14em] text-neutral-700 uppercase hover:text-[#141413] transition-colors"
              >
                ABOUT
              </Link>

              <Link
                href="/faq"
                onMouseEnter={() => setShopMegaOpen(false)}
                className="text-xs font-normal tracking-[0.14em] text-neutral-700 uppercase hover:text-[#141413] transition-colors"
              >
                FAQ
              </Link>
            </nav>
          </div>

          {/* Cột Giữa: Logo HUMBLE NARCISSIST */}
          <div
            className="col-span-5 sm:col-span-4 flex justify-center"
            onMouseEnter={() => setShopMegaOpen(false)}
          >
            <Link
              href="/"
              className="inline-flex items-center justify-center py-2 transition-opacity hover:opacity-80"
              title={brandConfig.name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brandConfig.logos.black}
                alt={brandConfig.name}
                className="h-5 sm:h-6 md:h-7 w-auto object-contain select-none"
              />
            </Link>
          </div>

          {/* Cột Phải: Tìm kiếm + Tài khoản + Yêu thích */}
          <div
            className="col-span-4 sm:col-span-4 flex items-center justify-end gap-3.5 sm:gap-5"
            onMouseEnter={() => setShopMegaOpen(false)}
          >
            {searchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                className="hidden sm:flex items-center border-b border-[#141413] pb-0.5 w-40 lg:w-52"
              >
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm sản phẩm..."
                  autoFocus
                  className="w-full bg-transparent text-xs text-[#141413] placeholder:text-neutral-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchKeyword("");
                    setSearchOpen(false);
                  }}
                  className="text-neutral-400 hover:text-[#141413] px-1 cursor-pointer"
                  aria-label="Đóng tìm kiếm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  type="submit"
                  aria-label="Tìm"
                  className="text-[#141413] cursor-pointer"
                >
                  <Search className="h-4 w-4 stroke-[1.6]" />
                </button>
              </form>
            )}

            <Link
              href={currentUser ? "/account" : "/login"}
              className="relative inline-flex items-center justify-center p-1 text-[#141413] hover:opacity-65 transition-opacity"
              aria-label="Tài khoản"
              title={
                currentUser
                  ? `Tài khoản (${currentUser.fullName})`
                  : "Đăng nhập / Đăng ký"
              }
            >
              <User className="h-[19px] w-[19px] stroke-[1.55]" />
              {currentUser && (
                <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-600" />
              )}
            </Link>

            {!searchOpen && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center justify-center p-1 text-[#141413] hover:opacity-65 transition-opacity cursor-pointer"
                aria-label="Mở thanh tìm kiếm"
                title="Tìm kiếm"
              >
                <Search className="h-[19px] w-[19px] stroke-[1.55]" />
              </button>
            )}

            <Link
              href="/wishlist"
              className="relative inline-flex items-center justify-center p-1 text-[#141413] hover:opacity-65 transition-opacity"
              aria-label="Yêu thích"
              title="Danh sách yêu thích"
            >
              <Heart
                className={`h-[19px] w-[19px] stroke-[1.55] ${
                  wishlistCount > 0 ? "fill-[#141413]" : ""
                }`}
              />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-[#141413] bg-white px-1 text-[9px] font-semibold text-[#141413] leading-none">
                  {wishlistCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Ô tìm kiếm trên Mobile */}
        {searchOpen && (
          <div className="border-t border-[#F0EEE9] bg-white px-4 py-3 sm:hidden">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border border-[#D5D2CA] px-3 py-2"
            >
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Nhập tên sản phẩm..."
                autoFocus
                className="w-full text-xs text-[#141413] focus:outline-none"
              />
              <button type="submit" className="pl-2 text-[#141413]">
                <Search className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {shopMegaOpen && (
          <ShopMegaMenu
            onOpen={() => setShopMegaOpen(true)}
            onClose={() => setShopMegaOpen(false)}
          />
        )}

        {mobileMenuOpen && (
          <MobileNavMenu onClose={() => setMobileMenuOpen(false)} />
        )}
      </header>

      <Suspense fallback={null}>
        <FloatingCartButton totalItems={totalItems} />
      </Suspense>
    </>
  );
}

function HeaderByRoute() {
  const pathname = usePathname();
  const hideGlobalHeader =
    pathname === "/" ||
    pathname.startsWith("/staff") ||
    pathname.startsWith("/storage") ||
    pathname.startsWith("/admin");
  if (hideGlobalHeader) {
    return null;
  }
  return <TopMegaHeader />;
}

export function Header() {
  return (
    <Suspense fallback={null}>
      <HeaderByRoute />
    </Suspense>
  );
}
