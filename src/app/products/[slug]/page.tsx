"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime, formatVND } from "@/lib/format";
import {
  ApiCategory,
  ApiProductDetailResponse,
  ApiProductListItem,
  ApiProductSku,
  fetchCategories,
  fetchProductDetail,
  fetchProducts,
  groupApiProductsById,
  mapApiDetailToStoreProduct,
  resolveColorHex,
} from "@/lib/api/catalogApi";
import { ApiProductCard } from "@/components/product/ApiProductCard";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";
import { ProductInfoAccordions } from "@/components/product/ProductInfoAccordions";
import { SizeGuideModal } from "@/components/product/SizeGuideModal";

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const { upsertApiProduct, trackProductView } = useStore();

  const urlProductId = searchParams.get("productId");
  const initialColorFromUrl = searchParams.get("color");

  const [detail, setDetail] = useState<ApiProductDetailResponse | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [relatedApiProducts, setRelatedApiProducts] = useState<
    ApiProductListItem[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function loadData() {
      try {
        const [cats, listProducts] = await Promise.all([
          fetchCategories(controller.signal).catch(() => [] as ApiCategory[]),
          fetchProducts({ page: 1, limit: 10 }, controller.signal).catch(
            () => [] as ApiProductListItem[]
          ),
        ]);
        if (!mounted) return;
        setCategories(cats);
        setRelatedApiProducts(listProducts);

        const slugParam = params.slug?.trim() || null;
        if (!slugParam && !urlProductId) {
          setDetail(null);
          setError("Không tìm thấy sản phẩm tương ứng.");
          setLoading(false);
          return;
        }

        // Chỉ truyền slug hoặc productId; chỉ truyền productId khi không có slug
        const apiDetail = await fetchProductDetail(
          slugParam ? { slug: slugParam } : { productId: urlProductId },
          controller.signal
        );
        if (!mounted) return;

        setDetail(apiDetail);
        setError(null);

        const catName = cats.find(
          (c) => c.id === apiDetail.product.categoryId
        )?.name;
        const mapped = mapApiDetailToStoreProduct(apiDetail, catName);
        upsertApiProduct(mapped);
        trackProductView(mapped.id);
      } catch (err: unknown) {
        if (!mounted || controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải chi tiết sản phẩm."
        );
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [
    params.slug,
    reloadNonce,
    trackProductView,
    upsertApiProduct,
    urlProductId,
  ]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 animate-pulse">
          <div className="lg:col-span-7 aspect-[3/4] bg-[#F2F0EC]" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-3/4 bg-[#F2F0EC]" />
            <div className="h-6 w-1/4 bg-[#F2F0EC]" />
            <div className="h-24 w-full bg-[#F2F0EC]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
        <p className="text-[11px] tracking-[0.24em] text-neutral-400 uppercase">
          PRODUCT DETAIL
        </p>
        <h1 className="font-display text-2xl font-medium uppercase text-[#141413]">
          {error ?? "Không tìm thấy sản phẩm"}
        </h1>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadNonce((n) => n + 1);
            }}
            className="font-display inline-flex items-center gap-2 border border-[#141413] px-6 py-3 text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#FAF9F7] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>THỬ LẠI</span>
          </button>
          <Link
            href="/products"
            className="font-display inline-block bg-[#141413] px-7 py-3 text-xs font-medium tracking-[0.16em] text-white uppercase"
          >
            QUAY LẠI DANH MỤC
          </Link>
        </div>
      </div>
    );
  }

  const categoryObj =
    categories.find((c) => c.id === detail.product.categoryId) ?? null;

  return (
    <ApiProductDetailBody
      key={`${detail.product.id}-${initialColorFromUrl ?? ""}`}
      detail={detail}
      categoryObj={categoryObj}
      relatedApiProducts={relatedApiProducts.filter(
        (p) => p.productId !== detail.product.id
      )}
      initialColorFromUrl={initialColorFromUrl}
    />
  );
}

function ApiProductDetailBody({
  detail,
  categoryObj,
  relatedApiProducts,
  initialColorFromUrl,
}: {
  detail: ApiProductDetailResponse;
  categoryObj: ApiCategory | null;
  relatedApiProducts: ApiProductListItem[];
  initialColorFromUrl: string | null;
}) {
  const router = useRouter();
  const { cart, addToCart, isInWishlist, toggleWishlist, showToast } =
    useStore();

  const { product, skus } = detail;
  const storeProduct = useMemo(
    () => mapApiDetailToStoreProduct(detail, categoryObj?.name),
    [categoryObj?.name, detail]
  );
  const wishlisted = isInWishlist(storeProduct.id);

  const distinctColors = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; code: string; hexCode: string | null }
    >();
    for (const s of skus) {
      if (!map.has(s.color.code)) {
        map.set(s.color.code, s.color);
      }
    }
    return Array.from(map.values());
  }, [skus]);

  const defaultColorCode =
    distinctColors.find((c) => c.code === initialColorFromUrl)?.code ??
    distinctColors[0]?.code ??
    "";

  const [selectedColorCode, setSelectedColorCode] = useState(defaultColorCode);

  const colorSkus = useMemo(() => {
    return skus
      .filter((s) => s.color.code === selectedColorCode)
      .sort((a, b) => (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0));
  }, [selectedColorCode, skus]);

  const [selectedSkuId, setSelectedSkuId] = useState<string>(() => {
    const initialList = skus
      .filter((s) => s.color.code === defaultColorCode)
      .sort((a, b) => (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0));
    const firstAvail = initialList.find(
      (s) => s.availableQty > 0 && !s.deletedAt
    );
    return (firstAvail ?? initialList[0])?.id ?? "";
  });

  const activeSku: ApiProductSku | undefined =
    colorSkus.find((s) => s.id === selectedSkuId) ?? colorSkus[0];

  const [quantity, setQuantity] = useState(1);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);

  const galleryImages = useMemo(() => {
    const urls: string[] = [];
    if (activeSku?.imageUrl) urls.push(activeSku.imageUrl);
    for (const s of colorSkus) {
      if (s.imageUrl && !urls.includes(s.imageUrl)) {
        urls.push(s.imageUrl);
      }
    }
    return urls;
  }, [activeSku, colorSkus]);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const mainImageUrl = galleryImages[activeImgIdx] ?? galleryImages[0] ?? "";

  const basePriceNum = Number(product.basePrice) || 0;
  const finalPriceNum =
    product.discountPercent > 0
      ? Math.round(basePriceNum * (1 - product.discountPercent / 100))
      : basePriceNum;

  const inCartQty = activeSku
    ? cart.find((i) => i.sku === activeSku.skuCode)?.quantity ?? 0
    : 0;

  const remainingCanAdd = activeSku
    ? Math.max(0, activeSku.availableQty - inCartQty)
    : 0;

  const isSkuOutOfStock =
    !activeSku ||
    activeSku.availableQty <= 0 ||
    Boolean(activeSku.deletedAt) ||
    !product.isActive ||
    Boolean(product.deletedAt);

  const groupedRelated = useMemo(
    () => groupApiProductsById(relatedApiProducts).slice(0, 4),
    [relatedApiProducts]
  );

  const handleSelectColor = (colorCode: string) => {
    setSelectedColorCode(colorCode);
    setActiveImgIdx(0);
    setQuantity(1);
    const nextList = skus
      .filter((s) => s.color.code === colorCode)
      .sort((a, b) => (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0));
    const sameSize = nextList.find((s) => s.size.code === activeSku?.size.code);
    setSelectedSkuId((sameSize ?? nextList[0])?.id ?? "");
  };

  const handleSelectSku = (skuItem: ApiProductSku) => {
    if (skuItem.color.code !== selectedColorCode) {
      setSelectedColorCode(skuItem.color.code);
      setActiveImgIdx(0);
    }
    setSelectedSkuId(skuItem.id);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (!activeSku || isSkuOutOfStock) return;
    const res = addToCart(storeProduct.id, activeSku.skuCode, quantity);
    if (!res.ok && res.message) {
      showToast(res.message);
    } else {
      setQuantity(1);
    }
  };

  const handleBuyNowToCartPage = () => {
    if (!activeSku || isSkuOutOfStock) return;
    if (remainingCanAdd > 0) {
      const res = addToCart(
        storeProduct.id,
        activeSku.skuCode,
        Math.min(quantity, remainingCanAdd)
      );
      if (!res.ok && res.message) {
        showToast(res.message);
        return;
      }
    }
    router.push("/cart");
  };

  return (
    <div className="bg-white">
      {/* Breadcrumb */}
      <div className="border-b border-[#E6E4DF]">
        <div className="mx-auto flex max-w-7xl items-center px-4 py-3.5 sm:px-6 lg:px-8 text-xs text-neutral-500">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-[#141413]">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/products" className="hover:text-[#141413]">
              Sản phẩm
            </Link>
            {categoryObj && (
              <>
                <span>/</span>
                <Link
                  href={`/products?categories=${encodeURIComponent(categoryObj.id)}`}
                  className="hover:text-[#141413] uppercase"
                >
                  {categoryObj.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-[#141413] font-medium truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Cột Trái: Ảnh sản phẩm */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[3/4] w-full overflow-hidden bg-[#F7F6F3] border border-[#EFECE6]">
              {mainImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={mainImageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                  Không có hình ảnh
                </div>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`aspect-[3/4] overflow-hidden border transition-all cursor-pointer ${
                      activeImgIdx === idx
                        ? "border-[#141413]"
                        : "border-[#E6E4DF] opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${product.name} ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cột Phải: Thông tin, Chọn Màu/Size & Hành động */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-6">
              <div className="border-b border-[#E6E4DF] pb-5">
                <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.04em] text-[#141413] uppercase">
                  {product.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#141413] tabular-nums">
                    {formatVND(finalPriceNum)}
                  </span>

                  {product.discountPercent > 0 && (
                    <>
                      <span className="text-sm text-neutral-400 line-through">
                        {formatVND(basePriceNum)}
                      </span>
                      <span className="bg-red-600 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
                        -{product.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Mô tả sản phẩm */}
              {(product.description || product.saleStartAt || product.saleEndAt) && (
                <div className="space-y-2">
                  {product.description && (
                    <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-700">
                      {product.description}
                    </p>
                  )}
                  {(product.saleStartAt || product.saleEndAt) && (
                    <p className="bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
                      Ưu đãi áp dụng:{" "}
                      {product.saleStartAt ? formatDateTime(product.saleStartAt) : "—"} →{" "}
                      {product.saleEndAt ? formatDateTime(product.saleEndAt) : "—"}
                    </p>
                  )}
                </div>
              )}

              {/* 1. Chọn màu sắc */}
              <div className="space-y-2.5">
                <div className="text-xs tracking-[0.12em] uppercase">
                  <span className="font-medium text-[#141413]">MÀU SẮC:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {distinctColors.map((color) => {
                    const selected = color.code === selectedColorCode;
                    const dotHex = resolveColorHex(color.code, color.hexCode);
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => handleSelectColor(color.code)}
                        className={`flex items-center gap-2 border px-3.5 py-2 text-xs uppercase transition-all cursor-pointer ${
                          selected
                            ? "border-[#141413] bg-[#141413] text-white"
                            : "border-[#D5D2CA] bg-white text-neutral-800 hover:border-[#141413]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-neutral-400"
                          style={{ backgroundColor: dotHex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Chọn kích cỡ */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="tracking-[0.12em] uppercase">
                    <span className="font-medium text-[#141413]">KÍCH CỠ:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] underline underline-offset-4 hover:opacity-70 cursor-pointer"
                  >
                    <Ruler className="h-3.5 w-3.5 stroke-[1.6]" />
                    <span>Bảng size & Số đo</span>
                  </button>
                </div>

                <div
                  className={`grid gap-2 ${
                    colorSkus.length <= 3 ? "grid-cols-3" : "grid-cols-4"
                  }`}
                >
                  {colorSkus.map((skuItem) => {
                    const isSelected = skuItem.id === activeSku?.id;
                    const soldOut =
                      skuItem.availableQty <= 0 || Boolean(skuItem.deletedAt);
                    return (
                      <button
                        key={skuItem.id}
                        type="button"
                        onClick={() => handleSelectSku(skuItem)}
                        className={`relative flex flex-col items-center justify-center border py-2.5 transition-all cursor-pointer ${
                          isSelected
                            ? soldOut
                              ? "border-red-500 bg-red-50/50 text-red-800"
                              : "border-[#141413] bg-[#141413] text-white"
                            : soldOut
                              ? "border-[#E6E4DF] bg-[#FAF9F7] text-neutral-400"
                              : "border-[#D5D2CA] bg-white text-[#141413] hover:border-[#141413]"
                        }`}
                      >
                        <span
                          className={`font-display text-sm tracking-[0.1em] ${
                            soldOut ? "line-through" : ""
                          }`}
                        >
                          {skuItem.size.code}
                        </span>
                        {soldOut && (
                          <span className="mt-0.5 text-[10px] text-red-500">
                            Hết hàng
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeSku && isSkuOutOfStock && (
                  <div className="flex items-center justify-between border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-800">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>Size {activeSku.size.code} hiện đã hết hàng</span>
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Số lượng & Nút hành động */}
              <div className="space-y-3 pt-1">
                {!isSkuOutOfStock && activeSku && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium tracking-[0.12em] uppercase text-[#141413]">
                        SỐ LƯỢNG
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        (Còn {activeSku.availableQty})
                      </span>
                    </div>
                    <div className="inline-flex items-center border border-[#D5D2CA]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="px-3 py-2 text-neutral-700 hover:bg-[#F7F6F3] disabled:opacity-40 cursor-pointer"
                        aria-label="Giảm số lượng"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-10 text-center text-xs font-medium">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="px-3 py-2 text-neutral-700 hover:bg-[#F7F6F3] cursor-pointer"
                        aria-label="Tăng số lượng"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {isSkuOutOfStock ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      disabled
                      className="font-display flex flex-1 items-center justify-center border border-[#E6E4DF] bg-[#F7F6F3] px-6 py-4 text-xs font-medium tracking-[0.2em] text-neutral-400 uppercase cursor-not-allowed"
                    >
                      SOLD OUT — TẠM HẾT HÀNG
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(storeProduct.id)}
                      aria-label={wishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
                      className="flex w-13 shrink-0 items-center justify-center border border-[#141413] bg-white text-[#141413] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 stroke-[1.6] ${
                          wishlisted ? "fill-[#141413]" : ""
                        }`}
                      />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={remainingCanAdd <= 0}
                        className="font-display flex items-center justify-center gap-2 bg-[#141413] px-5 py-4 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-neutral-800 disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="h-4 w-4 stroke-[1.6]" />
                        <span>
                          {remainingCanAdd <= 0
                            ? "ĐÃ THÊM HẾT VÀO GIỎ"
                            : "THÊM VÀO GIỎ"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleBuyNowToCartPage}
                        className="font-display border border-[#141413] bg-white px-5 py-4 text-xs font-medium tracking-[0.16em] text-[#141413] uppercase hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                      >
                        MUA NGAY
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(storeProduct.id)}
                      className="font-display flex w-full items-center justify-center gap-2 border border-[#E6E4DF] bg-[#FAF9F7] py-3 text-xs tracking-[0.15em] text-[#141413] uppercase hover:border-[#141413] transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 stroke-[1.6] ${
                          wishlisted ? "fill-[#141413]" : ""
                        }`}
                      />
                      <span>
                        {wishlisted
                          ? "ĐÃ LƯU TRONG YÊU THÍCH"
                          : "THÊM VÀO YÊU THÍCH"}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <ProductInfoAccordions product={storeProduct} />
            </div>
          </div>
        </div>

        {/* Sản phẩm khác từ API */}
        {groupedRelated.length > 0 && (
          <section className="mt-20 border-t border-[#E6E4DF] pt-14">
            <h2 className="font-display text-xl sm:text-2xl font-medium tracking-[0.06em] uppercase mb-8 text-[#141413]">
              CÓ THỂ BẠN CŨNG QUAN TÂM
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 sm:gap-x-6">
              {groupedRelated.map((item) => (
                <ApiProductCard key={item.productId} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      <RecentlyViewedSection excludeProductId={storeProduct.id} />

      {sizeModalOpen && (
        <SizeGuideModal
          product={storeProduct}
          onClose={() => setSizeModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG TẢI THÔNG TIN SẢN PHẨM...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
