"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatVND } from "@/lib/format";
import { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfoAccordions } from "@/components/product/ProductInfoAccordions";
import { SizeGuideModal } from "@/components/product/SizeGuideModal";

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const { products, trackProductView } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === params.slug),
    [products, params.slug]
  );

  const initialColorFromUrl = searchParams.get("color");

  useEffect(() => {
    if (!product?.id) return;
    const frameId = window.requestAnimationFrame(() => {
      trackProductView(product.id);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [product?.id, trackProductView]);

  if (!product || product.isDiscontinued) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-[11px] tracking-[0.24em] text-neutral-400 uppercase">
          404 • ITEM NOT FOUND
        </p>
        <h1 className="font-display mt-2 text-2xl font-medium uppercase">
          Sản phẩm không tồn tại hoặc đã ngừng kinh doanh
        </h1>
        <Link
          href="/products"
          className="font-display mt-6 inline-block bg-[#141413] px-7 py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase"
        >
          QUAY LẠI DANH MỤC SẢN PHẨM
        </Link>
      </div>
    );
  }

  return (
    <ProductDetailBody
      key={`${product.id}-${initialColorFromUrl ?? ""}`}
      product={product}
      initialColorFromUrl={initialColorFromUrl}
    />
  );
}

function ProductDetailBody({
  product,
  initialColorFromUrl,
}: {
  product: Product;
  initialColorFromUrl: string | null;
}) {
  const router = useRouter();
  const { products, cart, addToCart, isInWishlist, toggleWishlist, showToast } =
    useStore();
  const wishlisted = isInWishlist(product.id);

  const defaultColorCode =
    product.colors.find((c) => c.code === initialColorFromUrl)?.code ??
    product.colors[0]?.code ??
    "";

  const [selectedColorCode, setSelectedColorCode] =
    useState<string>(defaultColorCode);
  const [selectedSize, setSelectedSize] = useState<string>(() => {
    const skusForColor = product.skus.filter(
      (s) => s.colorCode === defaultColorCode
    );
    const firstAvail = skusForColor.find((s) => s.availableStock > 0);
    return (firstAvail ?? skusForColor[0])?.size ?? "";
  });
  const [quantity, setQuantity] = useState<number>(1);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);

  const activeColor =
    product.colors.find((c) => c.code === selectedColorCode) ?? product.colors[0];

  const colorSkus = product.skus.filter(
    (s) => !s.isDiscontinued && s.colorCode === activeColor?.code
  );

  const activeSku =
    colorSkus.find((s) => s.size === selectedSize) ?? colorSkus[0];

  const inCartQty = activeSku
    ? cart.find((i) => i.sku === activeSku.sku)?.quantity ?? 0
    : 0;

  const remainingCanAdd = activeSku
    ? Math.max(0, activeSku.availableStock - inCartQty)
    : 0;

  const isSkuOutOfStock = !activeSku || activeSku.availableStock <= 0;

  const handleSelectColor = (colorCode: string) => {
    setSelectedColorCode(colorCode);
    setActiveImageIdx(0);
    setQuantity(1);
    const nextSkus = product.skus.filter((s) => s.colorCode === colorCode);
    const sameSizeExists = nextSkus.find((s) => s.size === selectedSize);
    if (!sameSizeExists) {
      setSelectedSize(nextSkus[0]?.size ?? "");
    }
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (!activeSku || isSkuOutOfStock) return;
    const res = addToCart(product.id, activeSku.sku, quantity);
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
        product.id,
        activeSku.sku,
        Math.min(quantity, remainingCanAdd)
      );
      if (!res.ok && res.message) {
        showToast(res.message);
        return;
      }
    }
    router.push("/cart");
  };

  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="bg-white">
      <div className="border-b border-[#E6E4DF]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <Link href="/" className="hover:text-[#141413]">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/products" className="hover:text-[#141413]">
              Sản phẩm
            </Link>
            <span>/</span>
            <span className="text-[#141413] font-medium truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </span>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-[11px] tracking-[0.12em] uppercase text-neutral-600 hover:text-[#141413]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Danh mục
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Cột Trái: Gallery hình ảnh */}
          <div className="lg:col-span-7">
            <ProductGallery
              product={product}
              activeColor={activeColor}
              activeImageIdx={activeImageIdx}
              onSelectImage={setActiveImageIdx}
            />
          </div>

          {/* Cột Phải: Thông tin, Chọn Màu/Size & Các mục chi tiết */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-6">
              <div className="border-b border-[#E6E4DF] pb-5">
                <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.2em] text-neutral-400 uppercase">
                  <span>{product.collection}</span>
                  {activeSku && <span>{activeSku.sku}</span>}
                </div>

                <h1 className="font-display mt-2 text-2xl sm:text-3xl font-medium tracking-[0.04em] text-[#141413] uppercase">
                  {product.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-xl font-medium tracking-[0.03em] text-[#141413]">
                    {formatVND(product.price)}
                  </span>
                  <span className="border border-[#D5D2CA] bg-[#FAF9F7] px-2.5 py-0.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
                    SIZE {product.sizeChart.map((r) => r.size).join(" · ")}
                  </span>
                  <span className="border border-[#E6E4DF] px-2.5 py-0.5 text-[10px] tracking-[0.14em] text-neutral-500 uppercase">
                    {product.gender === "men"
                      ? "NAM"
                      : product.gender === "women"
                        ? "NỮ"
                        : "UNISEX"}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-600">
                  {product.description}
                </p>
                <p className="bg-[#FAF9F7] border-l-2 border-[#141413] px-3.5 py-2.5 text-xs text-neutral-700">
                  <span className="font-medium text-[#141413]">Người mẫu & Size: </span>
                  {product.modelInfo}
                </p>
              </div>

              {/* 1. Chọn màu sắc */}
              <div className="space-y-2.5">
                <div className="text-xs tracking-[0.12em] uppercase">
                  <span className="font-medium text-[#141413]">MÀU SẮC: </span>
                  <span className="text-neutral-500">{activeColor?.name}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.colors.map((color) => {
                    const selected = color.code === activeColor?.code;
                    return (
                      <button
                        key={color.code}
                        type="button"
                        onClick={() => handleSelectColor(color.code)}
                        className={`flex items-center gap-2 border px-3.5 py-2 text-xs transition-all cursor-pointer ${
                          selected
                            ? "border-[#141413] bg-[#141413] text-white"
                            : "border-[#D5D2CA] bg-white text-neutral-800 hover:border-[#141413]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-neutral-400"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Chọn size & Bảng số đo */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="tracking-[0.12em] uppercase">
                    <span className="font-medium text-[#141413]">KÍCH CỠ: </span>
                    <span className="text-neutral-600">{activeSku?.size}</span>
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
                    const isSelected = skuItem.size === activeSku?.size;
                    const soldOut = skuItem.availableStock <= 0;
                    return (
                      <button
                        key={skuItem.sku}
                        type="button"
                        onClick={() => handleSelectSize(skuItem.size)}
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
                          {skuItem.size}
                        </span>
                        <span
                          className={`mt-0.5 text-[10px] ${
                            isSelected && !soldOut
                              ? "text-neutral-300"
                              : soldOut
                                ? "text-red-500"
                                : "text-neutral-500"
                          }`}
                        >
                          {soldOut ? "Hết hàng" : `Còn ${skuItem.availableStock}`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeSku && (
                  <div
                    className={`flex items-center justify-between border px-3.5 py-2.5 text-xs ${
                      isSkuOutOfStock
                        ? "border-red-200 bg-red-50/70 text-red-800"
                        : "border-[#E6E4DF] bg-[#FAF9F7] text-neutral-700"
                    }`}
                  >
                    {isSkuOutOfStock ? (
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                        <span>
                          Phiên bản <strong>{activeSku.size}</strong> hiện đã hết tồn kho khả dụng.
                          {activeSku.reservedStock > 0 &&
                            ` (Đang tạm giữ ${activeSku.reservedStock} chiếc ở đơn chờ)`}
                        </span>
                      </div>
                    ) : (
                      <div className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[#141413]">
                          <Check className="h-4 w-4 text-emerald-700" />
                          Sẵn sàng giao ({activeSku.availableStock} sản phẩm khả dụng)
                        </span>
                        {activeSku.reservedStock > 0 && (
                          <span className="text-[11px] text-neutral-400">
                            Đang giữ đơn: {activeSku.reservedStock}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Số lượng & Hành động mua hàng */}
              <div className="space-y-3 pt-1">
                {!isSkuOutOfStock && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium tracking-[0.12em] uppercase text-[#141413]">
                      SỐ LƯỢNG
                    </span>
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
                        onClick={() =>
                          setQuantity((q) =>
                            Math.min(Math.max(1, remainingCanAdd), q + 1)
                          )
                        }
                        disabled={quantity >= remainingCanAdd}
                        className="px-3 py-2 text-neutral-700 hover:bg-[#F7F6F3] disabled:opacity-40 cursor-pointer"
                        aria-label="Tăng số lượng"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {inCartQty > 0 && !isSkuOutOfStock && (
                  <p className="text-[11px] text-neutral-500">
                    Bạn đã có <strong>{inCartQty}</strong> sản phẩm size này trong{" "}
                    <Link href="/cart" className="underline text-[#141413]">
                      trang giỏ hàng
                    </Link>
                    .
                  </p>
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
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={wishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
                      title={wishlisted ? "Bỏ khỏi Yêu thích" : "Lưu vào Yêu thích"}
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
                            ? "ĐÃ ĐẠT TỐI ĐA KHO"
                            : "THÊM VÀO GIỎ"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleBuyNowToCartPage}
                        className="font-display border border-[#141413] bg-white px-5 py-4 text-xs font-medium tracking-[0.16em] text-[#141413] uppercase hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                      >
                        MUA NGAY (TỚI GIỎ HÀNG)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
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

              {/* 4. Các mục thông tin mở rộng */}
              <ProductInfoAccordions product={product} />
            </div>
          </div>
        </div>

        <section className="mt-20 border-t border-[#E6E4DF] pt-14">
          <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
            YOU MAY ALSO LIKE
          </p>
          <h2 className="font-display mt-1 text-xl sm:text-2xl font-medium tracking-[0.06em] uppercase mb-8 text-[#141413]">
            CÓ THỂ BẠN CŨNG QUAN TÂM
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 sm:gap-x-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      </div>

      <RecentlyViewedSection excludeProductId={product.id} />

      {sizeModalOpen && (
        <SizeGuideModal
          product={product}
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
