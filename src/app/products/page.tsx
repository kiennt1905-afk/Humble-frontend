"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingBag, SlidersHorizontal } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";
import { ShopFilterSidebar } from "@/components/product/ShopFilterSidebar";
import { FloatingCartButton } from "@/components/layout/FloatingCartButton";

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { products, cart } = useStore();

  const activeCategory = searchParams.get("category") ?? "all";
  const activeGender = searchParams.get("gender") ?? "all";
  const activeCollection = searchParams.get("collection") ?? "";
  const onlyNewDrop = searchParams.get("drop") === "new";
  const onlyEssentials = searchParams.get("essential") === "true";
  const urlQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const totalCartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  const applyFilterParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "all") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
    setMobileFilterOpen(false);
  };

  const resetAllFilters = () => {
    setQuery("");
    router.push("/products");
    setMobileFilterOpen(false);
  };

  const selectedCollectionMeta = useMemo(
    () =>
      brandConfig.collections.find((col) => col.slug === activeCollection) ??
      null,
    [activeCollection]
  );

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (p.isDiscontinued) return false;
        const prodGender = p.gender ?? "unisex";

        if (activeGender === "men") {
          if (prodGender !== "men" && prodGender !== "unisex") return false;
        } else if (activeGender === "women") {
          if (prodGender !== "women" && prodGender !== "unisex") return false;
        } else if (activeGender === "unisex") {
          if (prodGender !== "unisex") return false;
        }

        if (activeCollection && p.collectionSlug !== activeCollection) {
          return false;
        }
        if (activeCategory !== "all" && p.category !== activeCategory) {
          return false;
        }
        if (onlyNewDrop && !p.isNewDrop) {
          return false;
        }
        if (onlyEssentials && !p.isEssential) {
          return false;
        }
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const matchName = p.name.toLowerCase().includes(q);
          const matchCode = p.code.toLowerCase().includes(q);
          const matchCollection = p.collection.toLowerCase().includes(q);
          const matchSku = p.skus.some((s) => s.sku.toLowerCase().includes(q));
          return matchName || matchCode || matchCollection || matchSku;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;

        if (activeGender === "men" || activeGender === "women") {
          const aExact = (a.gender ?? "unisex") === activeGender ? 0 : 1;
          const bExact = (b.gender ?? "unisex") === activeGender ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
        }
        return 0;
      });
  }, [
    products,
    activeGender,
    activeCollection,
    activeCategory,
    onlyNewDrop,
    onlyEssentials,
    query,
    sortBy,
  ]);

  const isShopAllActive =
    activeCategory === "all" &&
    !activeCollection &&
    !onlyNewDrop &&
    !onlyEssentials;

  const headingLabel = useMemo(() => {
    if (selectedCollectionMeta) return selectedCollectionMeta.name;
    if (onlyNewDrop) return "NEW ARRIVALS";
    if (onlyEssentials) return "ESSENTIALS";
    const cat = brandConfig.categories.find((c) => c.id === activeCategory);
    return cat?.enLabel ?? "ALL ITEMS";
  }, [activeCategory, onlyEssentials, onlyNewDrop, selectedCollectionMeta]);

  return (
    <div className="bg-white min-h-screen">
      {/* Thanh Header rút gọn chỉ hiện trên Mobile/Tablet (< lg) */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E6E4DF] bg-white/95 backdrop-blur-md px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] uppercase text-[#141413] cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 stroke-[1.6]" />
          <span>FILTER</span>
        </button>

        <Link href="/" className="inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.logos.black}
            alt={brandConfig.name}
            className="h-4 w-auto object-contain"
          />
        </Link>

        <Link
          href="/cart"
          className="relative inline-flex items-center gap-1 text-xs font-medium text-[#141413]"
          aria-label="Giỏ hàng"
        >
          <ShoppingBag className="h-[19px] w-[19px] stroke-[1.6]" />
          <span className="text-[11px]">({totalCartUnits})</span>
        </Link>
      </div>

      {/* Drawer Filter bên trái trên Mobile */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] bg-white px-6 py-7 shadow-2xl">
            <ShopFilterSidebar
              activeCategory={activeCategory}
              onlyNewDrop={onlyNewDrop}
              onlyEssentials={onlyEssentials}
              isShopAllActive={isShopAllActive}
              onApplyFilter={applyFilterParams}
              onCloseMobile={() => setMobileFilterOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Bố cục chính Desktop: Trái là Sidebar Filter | Giữa là Lưới 3 cột có kẻ sọc | Phải chừa khoảng trắng cho nút Giỏ hàng */}
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-0 lg:h-svh border-r border-[#EFECE6] bg-white px-8 py-9">
          <ShopFilterSidebar
            activeCategory={activeCategory}
            onlyNewDrop={onlyNewDrop}
            onlyEssentials={onlyEssentials}
            isShopAllActive={isShopAllActive}
            onApplyFilter={applyFilterParams}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />
        </aside>

        <div className="flex-1 px-4 py-8 sm:px-8 lg:pl-10 lg:pr-8 lg:py-9">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EFECE6] pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                <span>{brandConfig.name}</span>
                {activeGender !== "all" && (
                  <>
                    <span>•</span>
                    <span className="text-[#141413] font-medium">
                      {activeGender === "men"
                        ? "NAM"
                        : activeGender === "women"
                          ? "NỮ"
                          : "UNISEX"}
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase text-[#141413]">
                {headingLabel}
              </h1>
              {selectedCollectionMeta && (
                <p className="max-w-2xl text-xs text-neutral-600 leading-relaxed">
                  {selectedCollectionMeta.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <span className="text-[11px] tracking-[0.14em] text-neutral-400 uppercase">
                {filteredProducts.length} THIẾT KẾ
              </span>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as "featured" | "price-asc" | "price-desc"
                  )
                }
                className="border border-[#E6E4DF] bg-white px-3 py-1.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="featured">Mặc định (Mới nhất)</option>
                <option value="price-asc">Giá: Thấp → Cao</option>
                <option value="price-desc">Giá: Cao → Thấp</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-20 text-center">
              <p className="font-display text-sm tracking-[0.14em] text-neutral-500 uppercase">
                KHÔNG TÌM THẤY SẢN PHẨM PHÙ HỢP VỚI BỘ LỌC
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-display mt-4 border border-[#141413] px-6 py-2.5 text-xs tracking-[0.14em] uppercase hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
              >
                XEM TẤT CẢ SẢN PHẨM
              </button>
            </div>
          ) : (
            <div className="-mx-3 sm:-mx-5 lg:-mx-6 grid grid-cols-2 lg:grid-cols-3 border-b border-[#C9C5BC]">
              {filteredProducts.map((product, idx) => {
                const total = filteredProducts.length;
                const lastRowStart2 = Math.floor((total - 1) / 2) * 2;
                const lastRowStart3 = Math.floor((total - 1) / 3) * 3;

                const borderClasses = [
                  idx % 2 === 0 ? "border-r" : "border-r-0",
                  idx < lastRowStart2 ? "border-b" : "border-b-0",
                  idx % 3 !== 2 ? "lg:border-r" : "lg:border-r-0",
                  idx < lastRowStart3 ? "lg:border-b" : "lg:border-b-0",
                ].join(" ");

                return (
                  <div
                    key={product.id}
                    className={`border-[#C9C5BC] px-3 py-6 sm:px-5 sm:py-7 lg:px-6 lg:py-8 ${borderClasses}`}
                  >
                    <ProductCard product={product} />
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-16">
            <RecentlyViewedSection />
          </div>
        </div>

        <div
          className="hidden lg:block lg:w-24 shrink-0 bg-white"
          aria-hidden="true"
        />
      </div>

      <FloatingCartButton totalItems={totalCartUnits} desktopOnly />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG TẢI DANH MỤC SẢN PHẨM...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
