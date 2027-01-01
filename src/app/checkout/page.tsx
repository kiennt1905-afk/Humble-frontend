"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  Loader2,
  MapPin,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { CustomerUser, PaymentMethod } from "@/types/store";
import { formatVND } from "@/lib/format";
import { brandConfig } from "@/config/brand";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import { createOnlineOrderApi } from "@/lib/api/ordersApi";
import {
  fetchVietnamDistricts,
  fetchVietnamProvinces,
  fetchVietnamWards,
  formatCommaAddress,
  getFallbackProvinces,
  matchAdminName,
  parseAddressParts,
  VnDistrict,
  VnProvince,
  VnWard,
} from "@/lib/vietnamAddress";

export default function CheckoutPage() {
  const router = useRouter();
  const { hydrated, currentUser } = useStore();

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login?redirect=/checkout");
    }
  }, [hydrated, currentUser, router]);

  if (!hydrated || !currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-xs tracking-[0.16em] text-neutral-400 uppercase">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  return <CheckoutForm key={currentUser.id} currentUser={currentUser} />;
}

function CheckoutForm({ currentUser }: { currentUser: CustomerUser }) {
  const router = useRouter();
  const { cart, findSkuDetails, placeOrder, clearCart, updateCustomerProfile } =
    useStore();
  const errorBoxRef = useRef<HTMLDivElement | null>(null);

  const initialAddr = useMemo(
    () => parseAddressParts(currentUser.savedAddress),
    [currentUser.savedAddress]
  );

  const [fullName, setFullName] = useState(
    () => currentUser.savedAddress?.fullName || currentUser.fullName || ""
  );
  const [phone, setPhone] = useState(
    () => currentUser.savedAddress?.phone || currentUser.phone || ""
  );
  const [city, setCity] = useState(() => initialAddr.city);
  const [district, setDistrict] = useState(() => initialAddr.district);
  const [ward, setWard] = useState(() => initialAddr.ward);
  const [streetAddress, setStreetAddress] = useState(
    () => initialAddr.streetAddress
  );
  const [note, setNote] = useState(
    () => currentUser.savedAddress?.note ?? ""
  );

  const [provinces, setProvinces] = useState<VnProvince[]>(() =>
    getFallbackProvinces()
  );
  const [districts, setDistricts] = useState<VnDistrict[]>([]);
  const [wards, setWards] = useState<VnWard[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Tải danh sách 63 Tỉnh/Thành phố Việt Nam
  useEffect(() => {
    const controller = new AbortController();
    fetchVietnamProvinces(controller.signal).then((list) => {
      if (controller.signal.aborted || list.length === 0) return;
      setProvinces(list);
      if (initialAddr.city) {
        const matched = matchAdminName(list, initialAddr.city);
        if (matched) {
          setCity((prev) => (prev === initialAddr.city ? matched.name : prev));
        }
      }
    });
    return () => controller.abort();
  }, [initialAddr.city]);

  const selectedProvince = useMemo(
    () => matchAdminName(provinces, city),
    [provinces, city]
  );

  // Tải danh sách Quận/Huyện theo Tỉnh/Thành phố đã chọn
  useEffect(() => {
    if (!selectedProvince) return;
    const controller = new AbortController();
    fetchVietnamDistricts(selectedProvince.code, controller.signal).then(
      (list) => {
        if (controller.signal.aborted) return;
        setDistricts(list);
        if (initialAddr.district) {
          const matched = matchAdminName(list, initialAddr.district);
          if (matched) {
            setDistrict((prev) =>
              prev === initialAddr.district ? matched.name : prev
            );
          }
        }
      }
    );
    return () => controller.abort();
  }, [selectedProvince, initialAddr.district]);

  const availableDistricts = useMemo(
    () => (selectedProvince ? districts : []),
    [selectedProvince, districts]
  );

  const selectedDistrict = useMemo(
    () => matchAdminName(availableDistricts, district),
    [availableDistricts, district]
  );

  // Tải danh sách Phường/Xã theo Quận/Huyện đã chọn
  useEffect(() => {
    if (!selectedDistrict) return;
    const controller = new AbortController();
    fetchVietnamWards(selectedDistrict.code, controller.signal).then((list) => {
      if (controller.signal.aborted) return;
      setWards(list);
      if (initialAddr.ward) {
        const matched = matchAdminName(list, initialAddr.ward);
        if (matched) {
          setWard((prev) => (prev === initialAddr.ward ? matched.name : prev));
        }
      }
    });
    return () => controller.abort();
  }, [selectedDistrict, initialAddr.ward]);

  const availableWards = useMemo(
    () => (selectedDistrict ? wards : []),
    [selectedDistrict, wards]
  );

  const joinedAddress = useMemo(
    () =>
      formatCommaAddress({
        streetAddress,
        ward,
        district,
        city,
      }),
    [streetAddress, ward, district, city]
  );

  const rows = cart
    .map((item) => {
      const details = findSkuDetails(item.sku);
      if (!details) return null;
      return { item, ...details };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const showValidationError = (msg: string) => {
    setErrorMsg(msg);
    window.requestAnimationFrame(() => {
      errorBoxRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  };

  if (rows.length === 0 && !submitting) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          Giỏ hàng của bạn hiện đang trống
        </h1>
        <p className="mt-2 text-xs text-neutral-500">
          Hãy chọn thêm sản phẩm yêu thích trước khi tiến hành thanh toán.
        </p>
        <Link
          href="/products"
          className="font-display mt-6 inline-block bg-[#141413] px-6 py-3.5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-neutral-800 transition-colors"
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
    if (submitting) return;
    setErrorMsg(null);

    if (!fullName.trim()) {
      showValidationError("Vui lòng nhập Họ và tên người nhận.");
      return;
    }
    if (!phone.trim()) {
      showValidationError("Vui lòng nhập Số điện thoại người nhận.");
      return;
    }
    if (!city.trim()) {
      showValidationError("Vui lòng chọn Tỉnh / Thành phố.");
      return;
    }
    if (!district.trim()) {
      showValidationError("Vui lòng chọn Quận / Huyện.");
      return;
    }
    if (!ward.trim()) {
      showValidationError("Vui lòng chọn Phường / Xã.");
      return;
    }
    if (!streetAddress.trim()) {
      showValidationError("Vui lòng nhập Số nhà, tên đường.");
      return;
    }

    setSubmitting(true);

    const shippingAddressObj = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      district: district.trim(),
      ward: ward.trim(),
      streetAddress: streetAddress.trim(),
      note: note.trim() || undefined,
    };

    const apiItems = rows
      .filter((r) => Boolean(r.sku.apiSkuId))
      .map((r) => ({
        skuId: r.sku.apiSkuId as string,
        quantity: r.item.quantity,
      }));

    if (apiItems.length > 0) {
      try {
        const apiOrder = await createOnlineOrderApi({
          paymentMethod: paymentMethod === "QR" ? "QR_TRANSFER" : "COD",
          items: apiItems,
        });

        // Lưu lại thông tin địa chỉ mới nhất vào hồ sơ local & làm sạch giỏ hàng
        updateCustomerProfile({
          fullName: fullName.trim(),
          email: currentUser.email,
          phone: phone.trim(),
          savedAddress: shippingAddressObj,
        });

        // Đồng bộ đơn cục bộ (không chặn điều hướng nếu tồn kho local lệch với BE)
        const localRes = placeOrder({
          address: shippingAddressObj,
          paymentMethod,
        });
        if (!localRes.ok) {
          clearCart();
        }

        const apiOrderId = apiOrder.orderId ? String(apiOrder.orderId) : undefined;

        if (paymentMethod === "COD") {
          router.push(
            apiOrderId
              ? `/orders/${apiOrderId}`
              : localRes.orderId
                ? `/orders/${localRes.orderId}`
                : "/account/orders"
          );
        } else {
          const checkoutUrl =
            typeof apiOrder.checkoutUrl === "string" && apiOrder.checkoutUrl
              ? apiOrder.checkoutUrl
              : null;
          if (checkoutUrl) {
            window.location.assign(checkoutUrl);
            return;
          }
          router.push(
            localRes.orderId
              ? `/checkout/qr/${localRes.orderId}`
              : apiOrderId
                ? `/orders/${apiOrderId}`
                : "/account/orders"
          );
        }
        return;
      } catch (err: unknown) {
        setSubmitting(false);
        showValidationError(
          err instanceof Error
            ? err.message
            : "Không thể tạo đơn hàng. Vui lòng thử lại."
        );
        return;
      }
    }

    // Fallback khi giỏ chỉ có sản phẩm không có apiSkuId
    const res = placeOrder({
      address: shippingAddressObj,
      paymentMethod,
    });

    if (!res.ok || !res.orderId) {
      setSubmitting(false);
      showValidationError(res.message ?? "Không thể khởi tạo đơn hàng.");
      return;
    }

    if (paymentMethod === "COD") {
      router.push(`/orders/${res.orderId}`);
    } else {
      router.push(`/checkout/qr/${res.orderId}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E6E4DF] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase text-[#141413]">
            THÔNG TIN GIAO HÀNG &amp; THANH TOÁN
          </h1>
        </div>
        <Link
          href="/cart"
          className="text-xs text-neutral-600 underline underline-offset-4 hover:text-[#141413]"
        >
          ← Quay lại giỏ hàng
        </Link>
      </div>

      {errorMsg && (
        <div
          ref={errorBoxRef}
          className="mb-6 border border-red-300 bg-red-50 px-4 py-3.5 text-xs text-red-700"
        >
          {errorMsg}
        </div>
      )}

      <form
        noValidate
        onSubmit={handleConfirmOrder}
        className="grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Cột Trái: Địa chỉ & Phương thức thanh toán */}
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-4">
            <h2 className="text-xs font-semibold tracking-[0.14em] uppercase border-b border-[#E6E4DF] pb-2.5 text-[#141413]">
              1. ĐỊA CHỈ NHẬN HÀNG
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                  Họ và tên người nhận *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên"
                  className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                  Số điện thoại *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="VD: 0901234567"
                  className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                  Tỉnh / Thành phố *
                </label>
                <select
                  value={selectedProvince?.name ?? city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    setDistrict("");
                    setWard("");
                    setDistricts([]);
                    setWards([]);
                  }}
                  className="w-full border border-[#D5D2CA] bg-white px-3 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                >
                  <option value="">-- Chọn Tỉnh / Thành phố --</option>
                  {city && !selectedProvince && (
                    <option value={city}>{city}</option>
                  )}
                  {provinces.map((p) => (
                    <option key={p.code} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                  Quận / Huyện *
                </label>
                <select
                  value={selectedDistrict?.name ?? district}
                  disabled={!city}
                  onChange={(e) => {
                    const nextDistrict = e.target.value;
                    setDistrict(nextDistrict);
                    setWard("");
                    setWards([]);
                  }}
                  className="w-full border border-[#D5D2CA] bg-white px-3 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none disabled:bg-[#F5F4F0] disabled:text-neutral-400"
                >
                  <option value="">-- Chọn Quận / Huyện --</option>
                  {district && !selectedDistrict && (
                    <option value={district}>{district}</option>
                  )}
                  {availableDistricts.map((d) => (
                    <option key={d.code} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                  Phường / Xã *
                </label>
                {availableWards.length > 0 ? (
                  <select
                    value={
                      matchAdminName(availableWards, ward)?.name ?? ward
                    }
                    disabled={!district}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full border border-[#D5D2CA] bg-white px-3 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none disabled:bg-[#F5F4F0] disabled:text-neutral-400"
                  >
                    <option value="">-- Chọn Phường / Xã --</option>
                    {ward && !matchAdminName(availableWards, ward) && (
                      <option value={ward}>{ward}</option>
                    )}
                    {availableWards.map((w) => (
                      <option key={w.code} value={w.name}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    disabled={!district}
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    placeholder="Chọn hoặc nhập Phường / Xã"
                    className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none disabled:bg-[#F5F4F0] disabled:text-neutral-400"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                Số nhà, tên đường *
              </label>
              <input
                type="text"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="VD: 42 Nguyễn Huệ"
                className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>

            {joinedAddress && (
              <div className="flex items-start gap-2 border border-[#E6E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-neutral-700">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#141413]" />
                <div>
                  <span className="text-[11px] text-neutral-500">
                    Địa chỉ giao hàng:{" "}
                  </span>
                  <span className="font-medium text-[#141413]">
                    {joinedAddress}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium tracking-[0.1em] uppercase mb-1.5 text-neutral-700">
                Ghi chú giao hàng (Tùy chọn)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm cho nhân viên giao hàng..."
                className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xs font-semibold tracking-[0.14em] uppercase border-b border-[#E6E4DF] pb-2.5 text-[#141413]">
              2. PHƯƠNG THỨC THANH TOÁN
            </h2>

            <div className="space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3.5 border p-4 transition-colors ${
                  paymentMethod === "COD"
                    ? "border-[#141413] bg-[#FAF9F7]"
                    : "border-[#E6E4DF] bg-white hover:border-neutral-400"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-0.5 h-4 w-4 accent-[#141413]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-[#141413]" />
                    <span className="text-xs font-semibold tracking-[0.06em] uppercase text-[#141413]">
                      Thanh toán khi nhận hàng (COD)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    Thanh toán tiền mặt trực tiếp khi nhận hàng. Bạn có thể hủy
                    đơn trước khi cửa hàng bắt đầu đóng gói.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3.5 border p-4 transition-colors ${
                  paymentMethod === "QR"
                    ? "border-[#141413] bg-[#FAF9F7]"
                    : "border-[#E6E4DF] bg-white hover:border-neutral-400"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="QR"
                  checked={paymentMethod === "QR"}
                  onChange={() => setPaymentMethod("QR")}
                  className="mt-0.5 h-4 w-4 accent-[#141413]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-[#141413]" />
                    <span className="text-xs font-semibold tracking-[0.06em] uppercase text-[#141413]">
                      Chuyển khoản qua mã QR
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    Quét mã QR ngân hàng để thanh toán nhanh chóng. Mã thanh
                    toán có hiệu lực trong 15 phút.
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Cột Phải: Tóm tắt đơn hàng */}
        <div className="lg:col-span-5">
          <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-xs font-semibold tracking-[0.14em] uppercase border-b border-[#E6E4DF] pb-3 text-[#141413]">
              ĐƠN HÀNG CỦA BẠN ({rows.reduce((s, r) => s + r.item.quantity, 0)}{" "}
              SẢN PHẨM)
            </h2>

            <ul className="divide-y divide-[#ECEAE4] max-h-80 overflow-y-auto pr-1">
              {rows.map(({ item, product, sku, color }) => (
                <li key={item.sku} className="flex items-center gap-3.5 py-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden bg-[#F2F0EC]">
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
                      {color.name} / Size {sku.size} ×{" "}
                      <strong>{item.quantity}</strong>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#141413]">
                    {formatVND(product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 border-t border-[#E6E4DF] pt-4 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Tạm tính</span>
                <span>{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Phí vận chuyển</span>
                <span>
                  {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E6E4DF] pt-3 text-base font-bold text-[#141413]">
                <span>TỔNG THANH TOÁN</span>
                <span>{formatVND(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 bg-[#141413] px-6 py-4 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>ĐANG TẠO ĐƠN HÀNG...</span>
                </>
              ) : (
                <>
                  <span>
                    {paymentMethod === "COD"
                      ? "XÁC NHẬN ĐẶT HÀNG COD"
                      : "XÁC NHẬN & THANH TOÁN QR"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-neutral-500 leading-relaxed">
              <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-700 mt-0.5" />
              <span>
                Đơn hàng sẽ được xác nhận và chuẩn bị giao ngay sau khi bạn hoàn
                tất đặt hàng.
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
