"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Banknote, Lock, QrCode, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { CustomerUser, PaymentMethod } from "@/types/store";
import { formatVND } from "@/lib/format";
import { brandConfig } from "@/config/brand";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import { createOnlineOrderApi } from "@/lib/api/ordersApi";

export default function CheckoutPage() {
  const router = useRouter();
  const { hydrated, currentUser } = useStore();

  // Bắt buộc đăng nhập mới được ở trang Checkout
  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login?redirect=/checkout");
    }
  }, [hydrated, currentUser, router]);

  if (!hydrated || !currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center font-mono text-xs text-neutral-400 uppercase">
        ĐANG KIỂM TRA PHIÊN ĐĂNG NHẬP...
      </div>
    );
  }

  return <CheckoutForm key={currentUser.id} currentUser={currentUser} />;
}

function CheckoutForm({ currentUser }: { currentUser: CustomerUser }) {
  const router = useRouter();
  const { cart, findSkuDetails, placeOrder } = useStore();

  const [fullName, setFullName] = useState(
    () => currentUser.savedAddress?.fullName ?? currentUser.fullName
  );
  const [phone, setPhone] = useState(
    () => currentUser.savedAddress?.phone ?? currentUser.phone
  );
  const [city, setCity] = useState(
    () => currentUser.savedAddress?.city ?? "TP. Hồ Chí Minh"
  );
  const [district, setDistrict] = useState(
    () => currentUser.savedAddress?.district ?? ""
  );
  const [ward, setWard] = useState(
    () => currentUser.savedAddress?.ward ?? ""
  );
  const [streetAddress, setStreetAddress] = useState(
    () => currentUser.savedAddress?.streetAddress ?? ""
  );
  const [note, setNote] = useState(
    () => currentUser.savedAddress?.note ?? ""
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rows = cart
    .map((item) => {
      const details = findSkuDetails(item.sku);
      if (!details) return null;
      return { item, ...details };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (rows.length === 0 && !submitting) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="font-mono text-xs tracking-[0.2em] text-neutral-400 uppercase">
          EMPTY CHECKOUT
        </p>
        <h1 className="mt-2 text-xl font-bold uppercase">
          Giỏ hàng của bạn hiện đang trống
        </h1>
        <Link
          href="/products"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase"
        >
          QUAY LẠI CHỌN SẢN PHẨM
        </Link>
      </div>
    );
  }

  const subtotal = rows.reduce(
    (sum, r) => sum + r.product.price * r.item.quantity,
    0
  );
  const shippingFee =
    subtotal >= brandConfig.shippingFee.freeThreshold
      ? 0
      : brandConfig.shippingFee.standard;
  const totalAmount = subtotal + shippingFee;

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !city.trim() ||
      !district.trim() ||
      !ward.trim() ||
      !streetAddress.trim()
    ) {
      setErrorMsg(
        "Vui lòng nhập đầy đủ thông tin người nhận và địa chỉ giao hàng."
      );
      return;
    }

    setSubmitting(true);

    const apiItems = rows
      .filter((r) => Boolean(r.sku.apiSkuId))
      .map((r) => ({
        skuId: r.sku.apiSkuId as string,
        quantity: r.item.quantity,
      }));

    if (apiItems.length > 0) {
      try {
        await createOnlineOrderApi({
          paymentMethod: paymentMethod === "QR" ? "QR_TRANSFER" : "COD",
          items: apiItems,
        });
      } catch (err: unknown) {
        setSubmitting(false);
        setErrorMsg(
          err instanceof Error ? err.message : "Không thể tạo đơn hàng online."
        );
        return;
      }
    }

    const res = placeOrder({
      address: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        district: district.trim(),
        ward: ward.trim(),
        streetAddress: streetAddress.trim(),
        note: note.trim() || undefined,
      },
      paymentMethod,
    });

    if (!res.ok || !res.orderId) {
      setSubmitting(false);
      setErrorMsg(res.message ?? "Không thể khởi tạo đơn hàng.");
      return;
    }

    // Điều hướng đúng theo 2 nhánh trong đặc tả Humble.docx
    if (paymentMethod === "COD") {
      router.push(`/orders/${res.orderId}`);
    } else {
      router.push(`/checkout/qr/${res.orderId}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-neutral-200 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
            SECURE CHECKOUT • TÀI KHOẢN: {currentUser.email}
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-medium tracking-[0.06em] uppercase text-[#141413]">
            THÔNG TIN GIAO HÀNG & THANH TOÁN
          </h1>
        </div>
        <Link
          href="/cart"
          className="text-xs text-neutral-600 underline underline-offset-4 hover:text-black"
        >
          ← Quay lại chỉnh sửa giỏ hàng
        </Link>
      </div>

      {errorMsg && (
        <div className="mb-6 border border-red-300 bg-red-50 px-4 py-3.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleConfirmOrder}
        className="grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Cột Trái: Địa chỉ & Phương thức thanh toán */}
        <div className="lg:col-span-7 space-y-8">
          {/* Bước 1: Địa chỉ nhận hàng */}
          <section className="space-y-4">
            <h2 className="text-xs font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-2.5">
              1. ĐỊA CHỈ NHẬN HÀNG
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                  HỌ VÀ TÊN NGƯỜI NHẬN *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                  SỐ ĐIỆN THOẠI *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                  TỈNH / THÀNH PHỐ *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="TP. Hồ Chí Minh"
                  className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                  QUẬN / HUYỆN *
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Quận 1"
                  className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                  PHƯỜNG / XÃ *
                </label>
                <input
                  type="text"
                  required
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="Phường Bến Nghé"
                  className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                SỐ NHÀ, TÊN ĐƯỜNG *
              </label>
              <input
                type="text"
                required
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="Số nhà, tòa nhà, tên đường..."
                className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase mb-1.5">
                GHI CHÚ GIAO HÀNG (TÙY CHỌN)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm cho nhân viên đóng gói hoặc bưu tá..."
                className="w-full border border-neutral-300 px-3.5 py-2.5 text-xs focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </section>

          {/* Bước 2: Phương thức thanh toán (2 nhánh chuẩn COD vs QR 15 phút) */}
          <section className="space-y-4">
            <h2 className="text-xs font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-2.5">
              2. PHƯƠNG THỨC THANH TOÁN
            </h2>

            <div className="space-y-3">
              {/* Nhánh COD */}
              <label
                className={`flex cursor-pointer items-start gap-3.5 border p-4 transition-colors ${
                  paymentMethod === "COD"
                    ? "border-neutral-950 bg-neutral-50"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1 h-4 w-4 accent-neutral-950"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-neutral-900" />
                    <span className="text-xs font-bold tracking-[0.1em] uppercase">
                      THANH TOÁN KHI NHẬN HÀNG (COD)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    Hệ thống kiểm tra và chuyển số lượng SKU sang{" "}
                    <strong>Tạm giữ (Reserve)</strong>, tạo đơn ở trạng thái{" "}
                    <code className="bg-neutral-200/70 px-1 py-0.5 font-mono text-[11px]">
                      CHỜ XÁC NHẬN
                    </code>
                    . Bạn chỉ có thể hủy đơn trước khi nhân viên bấm Nhận đơn.
                  </p>
                </div>
              </label>

              {/* Nhánh QR */}
              <label
                className={`flex cursor-pointer items-start gap-3.5 border p-4 transition-colors ${
                  paymentMethod === "QR"
                    ? "border-neutral-950 bg-neutral-50"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="QR"
                  checked={paymentMethod === "QR"}
                  onChange={() => setPaymentMethod("QR")}
                  className="mt-1 h-4 w-4 accent-neutral-950"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-neutral-900" />
                    <span className="text-xs font-bold tracking-[0.1em] uppercase">
                      CHUYỂN KHOẢN QR TRỰC TUYẾN (TỰ ĐỘNG XÁC NHẬN WEBHOOK)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    Hệ thống chuyển số lượng sang <strong>Tạm giữ (Reserve)</strong> và mở
                    trang mã QR kèm <strong>đồng hồ đếm ngược 15 phút</strong> ở trạng thái{" "}
                    <code className="bg-neutral-200/70 px-1 py-0.5 font-mono text-[11px]">
                      CHỜ THANH TOÁN
                    </code>
                    . Nếu quá 15 phút không thanh toán, đơn tự hủy và nhả tồn kho.
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Cột Phải: Kiểm tra SKU & Chốt đặt hàng */}
        <div className="lg:col-span-5">
          <div className="border border-neutral-200 bg-neutral-50/70 p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-xs font-bold tracking-[0.18em] uppercase border-b border-neutral-200 pb-3">
              ĐƠN HÀNG CỦA BẠN ({rows.reduce((s, r) => s + r.item.quantity, 0)} SẢN PHẨM)
            </h2>

            <ul className="divide-y divide-neutral-200 max-h-80 overflow-y-auto pr-1">
              {rows.map(({ item, product, sku, color }) => (
                <li key={item.sku} className="flex items-center gap-3.5 py-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden bg-[#F7F6F3]">
                    <GarmentVisual
                      silhouette={product.silhouette}
                      colorHex={color.hex}
                      colorName={color.name}
                      imageUrl={color.images?.[0]}
                      compact
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-normal tracking-[0.04em] uppercase truncate text-[#141413]">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {color.name} / Size {sku.size} × <strong>{item.quantity}</strong>
                    </p>
                    <p className="font-mono text-[10px] text-neutral-400">
                      {sku.sku}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">
                    {formatVND(product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 border-t border-neutral-200 pt-4 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Tạm tính</span>
                <span>{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Phí vận chuyển</span>
                <span>{shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold">
                <span>TỔNG THANH TOÁN</span>
                <span>{formatVND(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 bg-neutral-950 px-6 py-4 text-xs font-semibold tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>
                {paymentMethod === "COD"
                  ? "XÁC NHẬN ĐẶT HÀNG COD"
                  : "XÁC NHẬN & MỞ MÃ THANH TOÁN QR"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-2 text-[11px] text-neutral-500 leading-relaxed">
              <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-700 mt-0.5" />
              <span>
                Tồn kho khả dụng của từng SKU sẽ được kiểm tra và chuyển sang trạng thái{" "}
                <strong>Tạm giữ (Reserve)</strong> ngay khi bạn bấm xác nhận.
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
