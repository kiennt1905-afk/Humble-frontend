"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ApiCategory,
  ApiProductListItem,
  classifyCategoryGroup,
  fetchCategories,
  fetchProducts,
  getCachedCategories,
  groupApiProductsById,
} from "@/lib/api/catalogApi";
import { ApiProductCard } from "@/components/product/ApiProductCard";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";
import {
  CategoryGroupKey,
  ShopFilterSidebar,
} from "@/components/product/ShopFilterSidebar";
import {
  ShopSortAndPriceFilter,
  ShopSortOption,
} from "@/components/product/ShopSortAndPriceFilter";
import { FloatingCartButton } from "@/components/layout/FloatingCartButton";

const PAGE_LIMIT = 12;
const DEFAULT_MIN_PRICE = 0;
const DEFAULT_MAX_PRICE = 2000000;

function parseGroupParam(raw: string | null): CategoryGroupKey | null {
  if (raw === "top" || raw === "bottom" || raw === "accessories") return raw;
  return null;
}

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart } = useStore();

  const activeCategoryId = searchParams.get("categories");
  const activeGroup = parseGroupParam(searchParams.get("group"));
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const urlQuery = (searchParams.get("q") ?? "").trim().toLowerCase();

  const [categories, setCategories] = useState<ApiCategory[]>(() =>
    getCachedCategories()
  );
  const [categoriesLoading, setCategoriesLoading] = useState(
    () => getCachedCategories().length === 0
  );
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [apiProducts, setApiProducts] = useState<ApiProductListItem[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [sortBy, setSortBy] = useState<ShopSortOption>("default");
  const [minPrice, setMinPrice] = useState<number>(DEFAULT_MIN_PRICE);
  const [customMaxPrice, setCustomMaxPrice] = useState<number | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const totalCartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  // 1. Call API GET /api/v1/categories
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    fetchCategories(controller.signal, { force: reloadNonce > 0 })
      .then((list) => {
        if (!mounted) return;
        setCategories(list);
        setCategoriesError(null);
      })
      .catch((err: unknown) => {
        if (!mounted || controller.signal.aborted) return;
        setCategoriesError(
          err instanceof Error ? err.message : "Không thể tải danh mục."
        );
      })
      .finally(() => {
        if (mounted) setCategoriesLoading(false);
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [reloadNonce]);

  // Xác định tham số categories gửi lên API khi user chọn nhóm lớn (TOP/BOTTOM/ACCESSORIES) hoặc mục con
  const resolvedGroupCategoryIds = useMemo(() => {
    if (!activeGroup) return null;
    return categories
      .filter((c) => classifyCategoryGroup(c) === activeGroup)
      .map((c) => c.id);
  }, [activeGroup, categories]);

  // 2. Call API GET /api/v1/products?page=1&limit=10 (chỉ thêm &categories=... khi user chọn mục hoặc nhóm)
  useEffect(() => {
    // Nếu đang lọc theo group (TOP/BOTTOM/ACCESSORIES) thì đợi tải xong categories
    if (activeGroup && categoriesLoading) return;

    const controller = new AbortController();
    let mounted = true;

    // Nếu nhóm (VD: ACCESSORIES) hiện chưa có danh mục nào từ API -> trả mảng rỗng
    if (
      !activeCategoryId &&
      activeGroup &&
      resolvedGroupCategoryIds &&
      resolvedGroupCategoryIds.length === 0
    ) {
      const frameId = window.requestAnimationFrame(() => {
        if (!mounted) return;
        setApiProducts([]);
        setProductsError(null);
        setProductsLoading(false);
      });
      return () => {
        mounted = false;
        window.cancelAnimationFrame(frameId);
      };
    }

    const categoriesParam = activeCategoryId
      ? activeCategoryId
      : resolvedGroupCategoryIds && resolvedGroupCategoryIds.length > 0
        ? resolvedGroupCategoryIds.join(",")
        : null;

    fetchProducts(
      {
        page: currentPage,
        limit: PAGE_LIMIT,
        categories: categoriesParam,
      },
      controller.signal
    )
      .then((list) => {
        if (!mounted) return;
        setApiProducts(list);
        setProductsError(null);
      })
      .catch((err: unknown) => {
        if (!mounted || controller.signal.aborted) return;
        setProductsError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách sản phẩm."
        );
      })
      .finally(() => {
        if (mounted) setProductsLoading(false);
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [
    activeCategoryId,
    activeGroup,
    categoriesLoading,
    currentPage,
    reloadNonce,
    resolvedGroupCategoryIds,
  ]);

  const maxPriceLimit = DEFAULT_MAX_PRICE;

  const handleSelectAll = () => {
    const isAlreadyAll =
      !activeCategoryId && !activeGroup && !urlQuery && currentPage === 1;
    setSortBy("default");
    setMinPrice(DEFAULT_MIN_PRICE);
    setCustomMaxPrice(null);
    if (!isAlreadyAll) {
      setProductsLoading(true);
      router.push("/products");
    }
    setMobileFilterOpen(false);
  };

  const handleSelectGroup = (group: CategoryGroupKey) => {
    if (activeGroup === group && !activeCategoryId) {
      setMobileFilterOpen(false);
      return;
    }
    setProductsLoading(true);
    router.push(`/products?group=${group}`);
    setMobileFilterOpen(false);
  };

  const handleSelectCategory = (categoryId: string) => {
    if (activeCategoryId === categoryId) {
      setMobileFilterOpen(false);
      return;
    }
    setProductsLoading(true);
    router.push(`/products?categories=${encodeURIComponent(categoryId)}`);
    setMobileFilterOpen(false);
  };

  const handleChangePage = (nextPage: number) => {
    if (nextPage < 1) return;
    setProductsLoading(true);
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage === 1) {
      params.delete("page");
    } else {
      params.set("page", String(nextPage));
    }
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  const effectiveMaxPrice =
    customMaxPrice === null
      ? maxPriceLimit
      : Math.min(customMaxPrice, maxPriceLimit);

  const displayedProducts = useMemo(() => {
    const grouped = groupApiProductsById(apiProducts);
    const filtered = grouped.filter((p) => {
      const priceNum = Number(p.basePrice) || 0;
      if (priceNum < minPrice) return false;
      if (customMaxPrice !== null && priceNum > effectiveMaxPrice) return false;
      if (!urlQuery) return true;
      return (
        p.name.toLowerCase().includes(urlQuery) ||
        p.slug.toLowerCase().includes(urlQuery) ||
        p.variants.some((v) => v.colorCode.toLowerCase().includes(urlQuery))
      );
    });

    if (sortBy === "newest") {
      return [...filtered].sort(
        (a, b) => (Number(b.productId) || 0) - (Number(a.productId) || 0)
      );
    }
    if (sortBy === "price-asc") {
      return [...filtered].sort(
        (a, b) => (Number(a.basePrice) || 0) - (Number(b.basePrice) || 0)
      );
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort(
        (a, b) => (Number(b.basePrice) || 0) - (Number(a.basePrice) || 0)
      );
    }
    return filtered;
  }, [
    apiProducts,
    customMaxPrice,
    effectiveMaxPrice,
    minPrice,
    sortBy,
    urlQuery,
  ]);

  const handleResetSortAndPrice = () => {
    setSortBy("default");
    setMinPrice(DEFAULT_MIN_PRICE);
    setCustomMaxPrice(null);
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Thanh mở bộ lọc rút gọn trên Mobile/Tablet (< lg) */}
      <div className="flex h-11 items-center justify-between border-b border-[#EFECE6] bg-white px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] uppercase text-[#141413] cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.6]" />
          <span>FILTER</span>
        </button>

        <Link
          href="/cart"
          className="relative inline-flex items-center gap-1 text-xs font-medium text-[#141413]"
          aria-label="Giỏ hàng"
        >
          <ShoppingBag className="h-4 w-4 stroke-[1.6]" />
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
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-hidden bg-white shadow-2xl">
            <ShopFilterSidebar
              categories={categories}
              categoriesLoading={categoriesLoading}
              activeCategoryId={activeCategoryId}
              activeGroup={activeGroup}
              onSelectAll={handleSelectAll}
              onSelectGroup={handleSelectGroup}
              onSelectCategory={handleSelectCategory}
              onCloseMobile={() => setMobileFilterOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Bố cục chính Desktop — full-width để sidebar sát mép trái màn hình */}
      <div className="flex w-full flex-col lg:flex-row">
        <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] overflow-hidden border-r border-[#EFECE6] bg-white">
          <ShopFilterSidebar
            categories={categories}
            categoriesLoading={categoriesLoading}
            activeCategoryId={activeCategoryId}
            activeGroup={activeGroup}
            onSelectAll={handleSelectAll}
            onSelectGroup={handleSelectGroup}
            onSelectCategory={handleSelectCategory}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />
        </aside>

        <div className="flex-1 min-w-0 px-4 py-8 sm:px-8 lg:pl-10 lg:pr-8 lg:py-9">
          <div className="mx-auto max-w-[1360px]">
            <div className="mb-8 flex items-center justify-end border-b border-[#EFECE6] pb-5">
              <div className="shrink-0">
                <ShopSortAndPriceFilter
                  sortBy={sortBy}
                  minLimit={DEFAULT_MIN_PRICE}
                  maxLimit={maxPriceLimit}
                  minPrice={minPrice}
                  maxPrice={effectiveMaxPrice}
                  onApply={({
                    sortBy: nextSort,
                    minPrice: nextMin,
                    maxPrice: nextMax,
                  }) => {
                    setSortBy(nextSort);
                    setMinPrice(nextMin);
                    setCustomMaxPrice(
                      nextMax >= maxPriceLimit ? null : nextMax
                    );
                  }}
                  onReset={handleResetSortAndPrice}
                />
              </div>
            </div>

            {(categoriesError || productsError) && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <span>{productsError ?? categoriesError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setProductsLoading(true);
                    setCategoriesLoading(true);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1.5 border border-red-300 bg-white px-3 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Thử lại</span>
                </button>
              </div>
            )}

            {productsLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 py-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="space-y-3 animate-pulse">
                    <div className="aspect-[3/4] w-full bg-[#F2F0EC]" />
                    <div className="h-4 w-3/4 bg-[#F2F0EC]" />
                    <div className="h-3 w-1/3 bg-[#F2F0EC]" />
                  </div>
                ))}
              </div>
            ) : displayedProducts.length === 0 ? (
              <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-20 text-center">
                <p className="font-display text-sm tracking-[0.14em] text-neutral-500 uppercase">
                  {currentPage > 1
                    ? `KHÔNG CÓ SẢN PHẨM Ở TRANG ${currentPage}`
                    : "KHÔNG CÓ SẢN PHẨM PHÙ HỢP"}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  {currentPage > 1 && (
                    <button
                      type="button"
                      onClick={() => handleChangePage(currentPage - 1)}
                      className="font-display border border-[#141413] px-6 py-2.5 text-xs tracking-[0.14em] uppercase hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
                    >
                      QUAY LẠI TRANG {currentPage - 1}
                    </button>
                  )}
                  {(activeCategoryId || activeGroup || customMaxPrice !== null || minPrice > DEFAULT_MIN_PRICE) && (
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="font-display border border-[#141413] px-6 py-2.5 text-xs tracking-[0.14em] uppercase hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
                    >
                      XEM TẤT CẢ SẢN PHẨM
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="-mx-3 sm:-mx-5 lg:-mx-6 grid grid-cols-2 lg:grid-cols-3 border-b border-[#C9C5BC]">
                {displayedProducts.map((item, idx) => {
                  const total = displayedProducts.length;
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
                      key={item.productId}
                      className={`border-[#C9C5BC] px-3 py-6 sm:px-5 sm:py-7 lg:px-6 lg:py-8 ${borderClasses}`}
                    >
                      <ApiProductCard item={item} />
                    </div>
                  );
                })}
              </div>
            )}

            {!productsLoading && (currentPage > 1 || apiProducts.length >= PAGE_LIMIT) && (
              <div className="mt-8 flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => handleChangePage(currentPage - 1)}
                  aria-label="Trang trước"
                  title="Trang trước"
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#D5D2CA] text-[#141413] hover:border-[#141413] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-medium text-neutral-600 px-2 tabular-nums">
                  {currentPage}
                </span>
                <button
                  type="button"
                  disabled={apiProducts.length < PAGE_LIMIT}
                  onClick={() => handleChangePage(currentPage + 1)}
                  aria-label="Trang sau"
                  title="Trang sau"
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#D5D2CA] text-[#141413] hover:border-[#141413] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="mt-16">
              <RecentlyViewedSection />
            </div>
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
