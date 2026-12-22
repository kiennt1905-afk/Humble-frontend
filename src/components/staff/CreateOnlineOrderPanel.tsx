"use client";

import React, { useMemo, useState } from "react";
import { Minus, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";
import { StaffCreateOnlineOrderDraftItem } from "@/context/store/staffOnlineHelpers";
import { formatVND } from "@/lib/format";
import { CategoryId, SizeCode } from "@/types/store";
import { GarmentVisual } from "@/components/product/GarmentVisual";

interface CreateOnlineOrderPanelProps {
  onCreated: () => void;
}

export function CreateOnlineOrderPanel({
  onCreated,
}: CreateOnlineOrderPanelProps) {
  const { products, findSkuDetails, staffCreateOnlineOrder, showToast } =
    useStore();

  const [skuSearch, setSkuSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>(
    "all"
  );
  const [sizeFilter, setSizeFilter] = useState<"all" | SizeCode>("all");
  const [draftItems, setDraftItems] = useState<
    StaffCreateOnlineOrderDraftItem[]
  >([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("TP. Hồ Chí Minh");
  const [district, setDistrict] = useState("Quận 1");
  const [ward, setWard] = useState("Phường Bến Nghé");
  const [streetAddress, setStreetAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "QR">("COD");
  const [qrAlreadyPaid, setQrAlreadyPaid] = useState(true);

  const catalog = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    return products.flatMap((p) => {
      if (p.isDiscontinued) return [];
      if (categoryFilter !== "all" && p.category !== categoryFilter) return [];
      return p.skus
        .filter((s) => !s.isDiscontinued && s.availableStock > 0)
        .filter((s) => sizeFilter === "all" || s.size === sizeFilter)
        .filter((s) => {
          if (!q) return true;
          const color =
            p.colors.find((c) => c.code === s.colorCode) ?? p.colors[0];
          return (
            s.sku.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q) ||
            (color?.name ?? "").toLowerCase().includes(q) ||
            s.size.toLowerCase() === q
          );
        })
        .map((s) => {
          const color =
            p.colors.find((c) => c.code === s.colorCode) ?? p.colors[0];
          return {
            sku: s.sku,
            productName: p.name,
            price: p.price,
            size: s.size,
            availableStock: s.availableStock,
            colorName: color?.name ?? s.colorCode,
            colorHex: color?.hex ?? "#141413",
            imageUrl: color?.images?.[0],
            silhouette: p.silhouette,
          };
        });
    });
  }, [categoryFilter, products, sizeFilter, skuSearch]);

  const hasFilter =
    categoryFilter !== "all" ||
    sizeFilter !== "all" ||
    skuSearch.trim().length > 0;

  const enrichedDraft = useMemo(() => {
    return draftItems
      .map((d) => {
        const details = findSkuDetails(d.sku);
        if (!details) return null;
        return { ...d, ...details };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [draftItems, findSkuDetails]);

  const totalQty = enrichedDraft.reduce((s, r) => s + r.quantity, 0);
  const subtotal = enrichedDraft.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shippingFee =
    subtotal === 0
      ? 0
      : subtotal >= brandConfig.shippingFee.freeThreshold
        ? 0
        : brandConfig.shippingFee.standard;
  const totalAmount = subtotal + shippingFee;

  const addSku = (skuCode: string, maxStock: number) => {
    setDraftItems((prev) => {
      const idx = prev.findIndex((i) => i.sku === skuCode);
      if (idx >= 0) {
        if (prev[idx].quantity >= maxStock) {
          showToast(`SKU ${skuCode} chỉ còn ${maxStock} sản phẩm khả dụng.`);
          return prev;
        }
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { sku: skuCode, quantity: 1 }];
    });
  };

  const updateQty = (skuCode: string, nextQty: number, maxStock: number) => {
    if (nextQty <= 0) {
      setDraftItems((prev) => prev.filter((i) => i.sku !== skuCode));
      return;
    }
    if (nextQty > maxStock) {
      showToast(`SKU ${skuCode} chỉ còn ${maxStock} sản phẩm khả dụng.`);
      return;
    }
    setDraftItems((prev) =>
      prev.map((i) => (i.sku === skuCode ? { ...i, quantity: nextQty } : i))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 sản phẩm.");
      return;
    }
    if (!fullName.trim() || !phone.trim() || !streetAddress.trim()) {
      showToast("Vui lòng nhập đầy đủ tên, số điện thoại và địa chỉ.");
      return;
    }

    const res = staffCreateOnlineOrder({
      items: draftItems,
      customerEmail: email.trim() || undefined,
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
      qrAlreadyPaid: paymentMethod === "QR" ? qrAlreadyPaid : false,
    });

    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }

    setDraftItems([]);
    setFullName("");
    setPhone("");
    setEmail("");
    setStreetAddress("");
    setNote("");
    onCreated();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 text-xs"
    >
      {/* Cột trái (7/12): Chọn sản phẩm với bộ lọc */}
      <div className="xl:col-span-7 rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-[0_1px_2px_rgba(60,64,67,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#202124]">
            Chọn sản phẩm ({catalog.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={skuSearch}
              onChange={(e) => setSkuSearch(e.target.value)}
              placeholder="Tìm tên, SKU, màu, size..."
              className="w-full rounded-full border border-[#DADCE0] bg-[#F1F3F4] pl-9 pr-3.5 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Danh mục & Size */}
        <div className="space-y-2 border-b border-[#ECEEF1] pb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "tops", label: "Áo" },
                { id: "bottoms", label: "Quần & Short" },
                { id: "outerwear", label: "Áo khoác" },
                { id: "accessories", label: "Phụ kiện" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#5F6368]">
                Size:
              </span>
              {(["all", "S", "M", "L", "XL"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeFilter(sz)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    sizeFilter === sz
                      ? "bg-[#202124] text-white font-semibold"
                      : "border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4]"
                  }`}
                >
                  {sz === "all" ? "Tất cả" : sz}
                </button>
              ))}
            </div>

            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setSkuSearch("");
                  setCategoryFilter("all");
                  setSizeFilter("all");
                }}
                className="text-[11px] font-medium text-[#1A73E8] hover:underline cursor-pointer"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {catalog.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DADCE0] bg-[#F8F9FA] py-12 text-center text-[#5F6368]">
            Không tìm thấy sản phẩm phù hợp.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
            {catalog.map((item) => {
              const chosenQty =
                draftItems.find((d) => d.sku === item.sku)?.quantity ?? 0;
              return (
                <div
                  key={item.sku}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 transition-all ${
                    chosenQty > 0
                      ? "border-[#1A73E8] bg-[#F4F8FE]"
                      : "border-[#E8EAED] bg-white hover:border-[#C6C9CE]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F1F3F4]">
                      <GarmentVisual
                        silhouette={item.silhouette}
                        colorHex={item.colorHex}
                        colorName={item.colorName}
                        imageUrl={item.imageUrl}
                        compact
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-[#202124] truncate">
                        {item.productName}
                      </p>
                      <p className="font-mono text-[11px] text-[#5F6368] truncate">
                        {item.sku}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-[#202124]">
                          {formatVND(item.price)}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          Còn {item.availableStock}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => addSku(item.sku, item.availableStock)}
                    className="shrink-0 rounded-full bg-[#202124] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1A73E8] cursor-pointer"
                  >
                    {chosenQty > 0 ? `+1 (${chosenQty})` : "Chọn"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cột phải (5/12): Giỏ đơn & Thông tin khách hàng */}
      <div className="xl:col-span-5 space-y-5">
        <div className="rounded-2xl border border-[#E8EAED] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(60,64,67,0.06)] space-y-5">
          <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F3F4] text-[#202124]">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-semibold text-[#202124]">
                Đơn online ({totalQty})
              </h3>
            </div>
            {draftItems.length > 0 && (
              <button
                type="button"
                onClick={() => setDraftItems([])}
                className="rounded-full px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Xóa hết
              </button>
            )}
          </div>

          {enrichedDraft.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DADCE0] bg-[#F8F9FA] py-6 text-center text-[#5F6368]">
              Chưa chọn sản phẩm
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEF1] max-h-56 overflow-y-auto pr-1">
              {enrichedDraft.map((row) => (
                <div
                  key={row.sku.sku}
                  className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F1F3F4] border border-[#E8EAED]">
                      <GarmentVisual
                        silhouette={row.product.silhouette}
                        colorHex={row.color.hex}
                        colorName={row.color.name}
                        imageUrl={row.color.images?.[0]}
                        compact
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#202124] truncate">
                        {row.product.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#5F6368]">
                        Size {row.sku.size} •{" "}
                        <span className="font-sans font-semibold text-[#1A73E8]">
                          {formatVND(row.product.price * row.quantity)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(
                          row.sku.sku,
                          row.quantity - 1,
                          row.sku.availableStock
                        )
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-5 text-center font-semibold">
                      {row.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(
                          row.sku.sku,
                          row.quantity + 1,
                          row.sku.availableStock
                        )
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(row.sku.sku, 0, row.sku.availableStock)
                      }
                      className="ml-0.5 text-[#80868B] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Thông tin người nhận */}
          <div className="border-t border-[#ECEEF1] pt-4 space-y-2.5">
            <p className="font-semibold text-[#202124]">Thông tin giao hàng</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Họ tên khách *"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Số điện thoại *"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (tùy chọn)"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Tỉnh/TP *"
                className="w-full rounded-xl border border-[#DADCE0] px-2.5 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Quận/Huyện *"
                className="w-full rounded-xl border border-[#DADCE0] px-2.5 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
              <input
                type="text"
                required
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="Phường/Xã *"
                className="w-full rounded-xl border border-[#DADCE0] px-2.5 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <input
              type="text"
              required
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="Số nhà, tên đường *"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú giao hàng"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          {/* Thanh toán */}
          <div className="border-t border-[#ECEEF1] pt-4 space-y-2.5">
            <p className="font-semibold text-[#202124]">Thanh toán</p>
            <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F1F3F4] p-1">
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`rounded-full py-2 text-xs font-medium cursor-pointer ${
                  paymentMethod === "COD"
                    ? "bg-white text-[#1A73E8] font-semibold shadow-xs"
                    : "text-[#5F6368]"
                }`}
              >
                COD
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("QR")}
                className={`rounded-full py-2 text-xs font-medium cursor-pointer ${
                  paymentMethod === "QR"
                    ? "bg-white text-[#1A73E8] font-semibold shadow-xs"
                    : "text-[#5F6368]"
                }`}
              >
                Chuyển khoản QR
              </button>
            </div>

            {paymentMethod === "QR" && (
              <label className="flex items-center gap-2 text-xs text-[#3C4043] cursor-pointer">
                <input
                  type="checkbox"
                  checked={qrAlreadyPaid}
                  onChange={(e) => setQrAlreadyPaid(e.target.checked)}
                  className="rounded accent-[#1A73E8]"
                />
                <span>Khách đã chuyển khoản</span>
              </label>
            )}
          </div>

          {/* Tổng tiền & Nút tạo */}
          <div className="border-t border-[#ECEEF1] pt-4 space-y-3">
            <div className="space-y-1 text-[#5F6368]">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span>{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Phí vận chuyển</span>
                <span>
                  {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between border-t border-[#ECEEF1] pt-2.5">
              <span className="font-medium text-[#5F6368]">Tổng cộng</span>
              <span className="text-xl font-bold text-[#202124] tabular-nums">
                {formatVND(totalAmount)}
              </span>
            </div>

            <button
              type="submit"
              disabled={draftItems.length === 0}
              className="w-full rounded-full bg-[#1A73E8] py-3 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Tạo đơn hàng online
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
