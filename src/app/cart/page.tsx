"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Info,
  Minus,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatVND } from "@/lib/format";
import { brandConfig } from "@/config/brand";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection";

export default function CartPage() {
  const router = useRouter();
  const {
    cart,
    currentUser,
    findSkuDetails,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    showToast,
  } = useStore();

  const rows = cart
    .map((item) => {
      const details = findSkuDetails(item.sku);
      if (!details) return null;
      return { item, ...details };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const totalUnits = cart.reduce((s, i) => s + i.quantity, 0);

  const subtotal = rows.reduce(
    (sum, r) => sum + r.product.price * r.item.quantity,
    0
  );
  const shippingFee =
    rows.length === 0
      ? 0
      : subtotal >= brandConfig.shippingFee.freeThreshold
        ? 0
        : brandConfig.shippingFee.standard;
  const total = subtotal + shippingFee;

  const hasStockConflict = rows.some(
    (r) => r.item.quantity > r.sku.availableStock || r.sku.availableStock <= 0
  );

  const handleCheckout = () => {
    if (hasStockConflict) {
      showToast(
        "Một số sản phẩm trong giỏ vượt quá tồn kho khả dụng hiện tại. Vui lòng điều chỉnh lại số lượng."
      );
      return;
    }
    if (!currentUser) {
      router.push("/login?redirect=/checkout");
    } else {
      router.push("/checkout");
    }
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header trang Giỏ hàng riêng */}
        <div className="border-b border-[#E6E4DF] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
              SHOPPING BAG
            </p>
            <h1 className="font-display mt-1 text-3xl sm:text-4xl font-medium tracking-[0.05em] uppercase text-[#141413]">
              GIỎ HÀNG CỦA BẠN ({totalUnits})
            </h1>
          </div>

          <div className="flex items-center gap-5 text-xs">
            <Link
              href="/products"
              className="text-neutral-600 hover:text-[#141413] underline underline-offset-4"
            >
              ← Tiếp tục mua sắm
            </Link>
            {rows.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-neutral-400 hover:text-red-700 underline underline-offset-4 cursor-pointer"
              >
                Làm trống giỏ
              </button>
            )}
          </div>
        </div>

        {/* Thông báo gộp giỏ hàng tạm khi chưa đăng nhập */}
        {!currentUser && rows.length > 0 && (
          <div className="mb-8 flex items-start gap-3.5 border border-[#E6E4DF] bg-[#FAF9F7] px-5 py-4 text-xs text-neutral-700">
            <Info className="h-4 w-4 shrink-0 text-[#141413] mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-semibold text-[#141413]">
                Giỏ hàng tạm (Guest Bag) — Tự động gộp khi Đăng nhập
              </p>
              <p className="text-neutral-600">
                Nếu tài khoản Customer của bạn đã có sẵn sản phẩm từ lần mua trước, hệ thống sẽ{" "}
                <strong>gộp chung toàn bộ giỏ hàng tạm này vào giỏ tài khoản</strong> (cộng dồn số lượng với các sản phẩm trùng màu/size theo mức tồn kho khả dụng).
              </p>
            </div>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-20 px-4 text-center">
            <ShoppingBag className="mx-auto h-7 w-7 text-neutral-300 stroke-[1.3]" />
            <p className="font-display mt-4 text-lg font-medium tracking-[0.1em] text-[#141413] uppercase">
              GIỎ HÀNG CỦA BẠN ĐANG TRỐNG
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-neutral-500 leading-relaxed">
              Khám phá các thiết kế mới nhất từ {brandConfig.name} và chọn màu sắc, kích cỡ phù hợp với số đo của bạn.
            </p>
            <Link
              href="/products"
              className="font-display mt-7 inline-flex items-center gap-2.5 bg-[#141413] px-8 py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 transition-colors"
            >
              <span>KHÁM PHÁ BỘ SƯU TẬP</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Cột trái: Danh sách sản phẩm trong giỏ */}
            <div className="lg:col-span-8 space-y-6">
              {/* Header cột trên Desktop */}
              <div className="hidden sm:grid sm:grid-cols-12 border-b border-[#E6E4DF] pb-3 text-[11px] font-medium tracking-[0.16em] text-neutral-400 uppercase">
                <div className="col-span-6">Sản phẩm</div>
                <div className="col-span-3 text-center">Số lượng</div>
                <div className="col-span-3 text-right">Thành tiền</div>
              </div>

              <div className="divide-y divide-[#E6E4DF] border-b border-[#E6E4DF]">
                {rows.map(({ item, product, sku, color }) => {
                  const overStock = item.quantity > sku.availableStock;
                  return (
                    <div
                      key={item.sku}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-4 py-6 items-center"
                    >
                      {/* Thông tin & Ảnh thật */}
                      <div className="sm:col-span-6 flex gap-4">
                        <Link
                          href={`/products/${product.slug}?color=${color.code}`}
                          className="aspect-[3/4] w-24 shrink-0 overflow-hidden bg-[#F7F6F3]"
                        >
                          <GarmentVisual
                            silhouette={product.silhouette}
                            colorHex={color.hex}
                            colorName={color.name}
                            imageUrl={color.images?.[0]}
                            compact
                            className="h-full w-full"
                          />
                        </Link>

                        <div className="flex flex-col justify-between py-0.5">
                          <div className="space-y-1">
                            <Link
                              href={`/products/${product.slug}?color=${color.code}`}
                              className="font-display text-base font-medium tracking-[0.04em] uppercase text-[#141413] hover:underline"
                            >
                              {product.name}
                            </Link>
                            <p className="text-xs text-neutral-500">
                              Màu: <span className="text-neutral-800">{color.name}</span> • Size:{" "}
                              <span className="font-medium text-neutral-900">{sku.size}</span>
                            </p>
                            <p className="font-sans text-xs font-semibold text-[#141413] tabular-nums">
                              {formatVND(product.price)}
                            </p>
                            <p className="text-[11px] text-neutral-400">
                              Mã SKU: {sku.sku} (Kho còn {sku.availableStock})
                            </p>
                          </div>

                          {overStock && (
                            <p className="mt-2 inline-flex items-center gap-1.5 bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] text-red-700">
                              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                              {sku.availableStock <= 0
                                ? "Phiên bản này vừa hết hàng khả dụng."
                                : `Chỉ còn tối đa ${sku.availableStock} chiếc.`}
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.sku)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-red-700 w-fit cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Xóa sản phẩm</span>
                          </button>
                        </div>
                      </div>

                      {/* Bộ chọn số lượng */}
                      <div className="sm:col-span-3 flex items-center sm:justify-center">
                        <div className="inline-flex items-center border border-[#D5D2CA]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.sku, item.quantity - 1)
                            }
                            className="px-3 py-2 text-neutral-700 hover:bg-[#F7F6F3] cursor-pointer"
                            aria-label="Giảm số lượng"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-10 text-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = updateCartQuantity(
                                item.sku,
                                item.quantity + 1
                              );
                              if (!res.ok && res.message) showToast(res.message);
                            }}
                            className="px-3 py-2 text-neutral-700 hover:bg-[#F7F6F3] cursor-pointer"
                            aria-label="Tăng số lượng"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Thành tiền */}
                      <div className="sm:col-span-3 flex items-center justify-between sm:justify-end">
                        <span className="text-xs text-neutral-400 sm:hidden">
                          Thành tiền:
                        </span>
                        <span className="font-sans text-sm sm:text-base font-bold text-[#141413] tabular-nums">
                          {formatVND(product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cột phải: Tóm tắt đơn hàng */}
            <div className="lg:col-span-4">
              <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 sm:p-7 space-y-6 lg:sticky lg:top-28">
                <h2 className="font-display text-lg font-medium tracking-[0.08em] uppercase border-b border-[#E6E4DF] pb-3.5">
                  TÓM TẮT ĐƠN HÀNG
                </h2>

                <div className="space-y-3 text-xs sm:text-[13px]">
                  <div className="flex justify-between text-neutral-600">
                    <span>Tạm tính ({totalUnits} sản phẩm)</span>
                    <span className="font-medium text-[#141413]">
                      {formatVND(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Phí vận chuyển tiêu chuẩn</span>
                    <span className="font-medium text-[#141413]">
                      {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
                    </span>
                  </div>
                  <div className="border-t border-[#E6E4DF] pt-3.5 flex justify-between items-baseline">
                    <span className="font-display text-sm font-medium tracking-[0.1em] uppercase">
                      TỔNG CỘNG
                    </span>
                    <span className="font-sans text-xl font-bold text-[#141413] tabular-nums">
                      {formatVND(total)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={hasStockConflict}
                  className="font-display flex w-full items-center justify-center gap-2.5 bg-[#141413] px-6 py-4 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <span>
                    {currentUser
                      ? "TIẾN HÀNH THANH TOÁN"
                      : "ĐĂNG NHẬP & THANH TOÁN"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="space-y-2.5 border-t border-[#E6E4DF] pt-4 text-[11px] text-neutral-500 leading-relaxed">
                  <p className="flex items-start gap-2">
                    <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#141413] mt-0.5" />
                    <span>
                      Hỗ trợ đổi size / sản phẩm trong vòng <strong>07 ngày</strong> (kèm video mở hộp).{" "}
                      <Link
                        href="/faq#return-policy"
                        className="underline underline-offset-2 text-[#141413]"
                      >
                        Xem chi tiết
                      </Link>
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#141413] mt-0.5" />
                    <span>
                      Tự động giữ tồn kho 15 phút khi thanh toán qua mã VietQR trực tuyến.
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Khu vực Sản phẩm đã xem gần đây ngay dưới trang Giỏ hàng */}
      <RecentlyViewedSection />
    </div>
  );
}
