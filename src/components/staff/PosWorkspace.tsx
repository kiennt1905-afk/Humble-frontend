"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  Barcode,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  QrCode,
  Receipt,
  ScanBarcode,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore, PosCartDraftItem } from "@/context/StoreContext";
import { parseScannedSkuCode } from "@/context/store/staffPosHelpers";
import { formatDateTime, formatVND } from "@/lib/format";
import { CategoryId, Order, SizeCode } from "@/types/store";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import { PosReceiptModal } from "./PosReceiptModal";
import { BarcodeSvg } from "./BarcodeSvg";
import { createPosOrderApi } from "@/lib/api/ordersApi";
import {
  fetchCategories,
  fetchProductDetail,
  fetchProducts,
  mapApiDetailToStoreProduct,
} from "@/lib/api/catalogApi";

export function PosWorkspace() {
  const {
    products,
    orders,
    findSkuDetails,
    upsertApiProduct,
    posCashCheckout,
    posCreateQrOrder,
    posTriggerQrWebhook,
    posCancelPendingQrOrder,
    showToast,
  } = useStore();

  const scanInputRef = useRef<HTMLInputElement | null>(null);
  const [scanText, setScanText] = useState("");
  const [shelfFilter, setShelfFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>(
    "all"
  );
  const [sizeFilter, setSizeFilter] = useState<"all" | SizeCode>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [posItems, setPosItems] = useState<PosCartDraftItem[]>([]);

  // Thông tin khách tại quầy: Mặc định "Khách vãng lai"
  const [isWalkIn, setIsWalkIn] = useState(true);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");

  // Phương thức thanh toán tại quầy: CASH | QR
  const [payMethod, setPayMethod] = useState<"CASH" | "QR">("CASH");
  const [cashInput, setCashInput] = useState<string>("");

  // Phiên QR chuyển khoản đang chờ & Hóa đơn vừa hoàn tất
  const [activeQrOrderId, setActiveQrOrderId] = useState<string | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [previewBarcodeSku, setPreviewBarcodeSku] = useState<string | null>(
    null
  );
  const [submittingPos, setSubmittingPos] = useState(false);

  // Đồng bộ sản phẩm & SKU thật từ API backend vào POS để có apiSkuId gửi lên POST /api/v1/orders/pos
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function syncBackendProductsToPos() {
      try {
        const [cats, list] = await Promise.all([
          fetchCategories(controller.signal).catch(() => []),
          fetchProducts({ page: 1, limit: 10 }, controller.signal).catch(
            () => []
          ),
        ]);
        if (!mounted || list.length === 0) return;

        const distinctMap = new Map<string, { slug?: string; productId: string }>();
        for (const p of list) {
          if (!distinctMap.has(p.productId)) {
            distinctMap.set(p.productId, {
              slug: p.slug,
              productId: p.productId,
            });
          }
        }
        const details = await Promise.all(
          Array.from(distinctMap.values()).map((target) =>
            fetchProductDetail(
              target.slug ? { slug: target.slug } : { productId: target.productId },
              controller.signal
            ).catch(() => null)
          )
        );
        if (!mounted) return;

        for (const d of details) {
          if (!d) continue;
          const catName = cats.find((c) => c.id === d.product.categoryId)?.name;
          upsertApiProduct(mapApiDetailToStoreProduct(d, catName));
        }
      } catch {
        // Bỏ qua nếu backend tạm chưa kết nối
      }
    }

    syncBackendProductsToPos();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [upsertApiProduct]);

  const activeQrOrder: Order | null = useMemo(
    () => orders.find((o) => o.id === activeQrOrderId) ?? null,
    [activeQrOrderId, orders]
  );

  const receiptOrder: Order | null = useMemo(
    () => orders.find((o) => o.id === receiptOrderId) ?? null,
    [orders, receiptOrderId]
  );

  const recentPosOrders = useMemo(
    () =>
      orders
        .filter((o) => o.channel === "POS" && o.status === "HOAN_TAT")
        .slice(0, 6),
    [orders]
  );

  // Khi khách quét mã chuyển khoản thành công -> tự động hoàn tất & chuyển sang hóa đơn
  useEffect(() => {
    if (!activeQrOrderId) return;
    const timer = window.setTimeout(() => {
      const res = posTriggerQrWebhook(activeQrOrderId);
      if (res.ok) {
        setPosItems([]);
        setCashInput("");
        setIsWalkIn(true);
        setCustName("");
        setCustPhone("");
        setCustEmail("");
        setActiveQrOrderId(null);
        setReceiptOrderId(activeQrOrderId);
      } else if (res.message) {
        showToast(res.message);
      }
    }, 3800);

    return () => window.clearTimeout(timer);
  }, [activeQrOrderId, posTriggerQrWebhook, showToast]);

  const allSkusCatalog = useMemo(() => {
    const list: Array<{
      sku: string;
      productId: string;
      productName: string;
      productCode: string;
      category: CategoryId;
      price: number;
      colorName: string;
      colorHex: string;
      imageUrl?: string;
      silhouette: (typeof products)[number]["silhouette"];
      size: SizeCode;
      availableStock: number;
    }> = [];

    for (const p of products) {
      if (p.isDiscontinued) continue;
      if (categoryFilter !== "all" && p.category !== categoryFilter) continue;
      for (const s of p.skus) {
        if (s.isDiscontinued) continue;
        if (sizeFilter !== "all" && s.size !== sizeFilter) continue;
        if (inStockOnly && s.availableStock <= 0) continue;
        const color =
          p.colors.find((c) => c.code === s.colorCode) ?? p.colors[0];
        list.push({
          sku: s.sku,
          productId: p.id,
          productName: p.name,
          productCode: p.code,
          category: p.category,
          price: p.price,
          colorName: color?.name ?? s.colorCode,
          colorHex: color?.hex ?? "#141413",
          imageUrl: color?.images?.[0],
          silhouette: p.silhouette,
          size: s.size,
          availableStock: s.availableStock,
        });
      }
    }

    const q = shelfFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.sku.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        item.productCode.toLowerCase().includes(q) ||
        item.colorName.toLowerCase().includes(q) ||
        item.size.toLowerCase() === q
    );
  }, [categoryFilter, inStockOnly, products, shelfFilter, sizeFilter]);

  const hasShelfFilter =
    categoryFilter !== "all" ||
    sizeFilter !== "all" ||
    inStockOnly ||
    shelfFilter.trim().length > 0;

  const enrichedCart = useMemo(() => {
    return posItems
      .map((draft) => {
        const details = findSkuDetails(draft.sku);
        if (!details) return null;
        return { ...draft, ...details };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [findSkuDetails, posItems]);

  const totalUnits = enrichedCart.reduce((s, r) => s + r.quantity, 0);
  const subtotal = enrichedCart.reduce(
    (s, r) => s + r.product.price * r.quantity,
    0
  );

  const handleScanBarcode = (rawCode: string) => {
    const parsedSku = parseScannedSkuCode(rawCode);
    if (!parsedSku) return;

    const details = findSkuDetails(parsedSku);
    if (!details) {
      showToast(
        `Không tìm thấy mã vạch / SKU "${parsedSku}". Vui lòng kiểm tra lại.`
      );
      return;
    }

    if (details.sku.availableStock <= 0) {
      showToast(
        `SKU ${details.sku.sku} (${details.product.name} - Size ${details.sku.size}) đã hết tồn kho khả dụng.`
      );
      return;
    }

    const existing = posItems.find((i) => i.sku === details.sku.sku);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + 1 > details.sku.availableStock) {
      showToast(
        `SKU ${details.sku.sku} chỉ còn tối đa ${details.sku.availableStock} sản phẩm khả dụng.`
      );
      return;
    }

    setPosItems((prev) => {
      const idx = prev.findIndex((i) => i.sku === details.sku.sku);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { sku: details.sku.sku, quantity: 1 }];
    });

    setScanText("");
    scanInputRef.current?.focus();
  };

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleScanBarcode(scanText);
  };

  const updateItemQty = (skuCode: string, nextQty: number) => {
    if (nextQty <= 0) {
      setPosItems((prev) => prev.filter((i) => i.sku !== skuCode));
      return;
    }
    const details = findSkuDetails(skuCode);
    if (!details) return;
    if (nextQty > details.sku.availableStock) {
      showToast(
        `Tồn kho khả dụng của ${skuCode} chỉ còn ${details.sku.availableStock} chiếc.`
      );
      return;
    }
    setPosItems((prev) =>
      prev.map((i) => (i.sku === skuCode ? { ...i, quantity: nextQty } : i))
    );
  };

  const resetPosSessionAfterSuccess = (completedOrderId: string) => {
    setPosItems([]);
    setCashInput("");
    setIsWalkIn(true);
    setCustName("");
    setCustPhone("");
    setCustEmail("");
    setActiveQrOrderId(null);
    setReceiptOrderId(completedOrderId);
  };

  const handleCashConfirm = async () => {
    if (submittingPos) return;
    if (enrichedCart.length === 0) {
      showToast("Vui lòng quét ít nhất 1 sản phẩm vào phiếu.");
      return;
    }
    if (!isWalkIn && (!custName.trim() || !custPhone.trim())) {
      showToast(
        "Vui lòng nhập Họ tên & Số điện thoại khách hàng, hoặc chọn Khách vãng lai."
      );
      return;
    }

    const parsedCash = cashInput.trim()
      ? Number(cashInput.replace(/\D/g, ""))
      : subtotal;

    if (parsedCash < subtotal) {
      showToast("Tiền khách đưa chưa đủ tổng tiền thanh toán.");
      return;
    }

    const apiItems = enrichedCart
      .filter((r) => Boolean(r.sku.apiSkuId))
      .map((r) => ({
        skuId: r.sku.apiSkuId as string,
        quantity: r.quantity,
      }));

    if (apiItems.length > 0) {
      setSubmittingPos(true);
      try {
        await createPosOrderApi({
          items: apiItems,
          customerNameSnapshot: isWalkIn ? "Khách vãng lai" : custName.trim(),
          customerPhoneSnapshot: isWalkIn ? "0000000000" : custPhone.trim(),
          paymentMethod: "CASH",
        });
      } catch (err: unknown) {
        showToast(
          err instanceof Error
            ? err.message
            : "Tạo đơn POS trên hệ thống thất bại."
        );
        setSubmittingPos(false);
        return;
      } finally {
        setSubmittingPos(false);
      }
    }

    const res = posCashCheckout({
      items: posItems,
      customer: {
        isWalkIn,
        fullName: isWalkIn ? "Khách vãng lai" : custName.trim(),
        phone: isWalkIn ? undefined : custPhone.trim(),
        email: isWalkIn ? undefined : custEmail.trim() || undefined,
      },
      cashReceived: parsedCash,
    });

    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }

    if (res.orderId) {
      resetPosSessionAfterSuccess(res.orderId);
    }
  };

  const handleCreatePosQr = async () => {
    if (submittingPos) return;
    if (enrichedCart.length === 0) {
      showToast("Vui lòng quét ít nhất 1 sản phẩm trước khi tạo mã thanh toán.");
      return;
    }
    if (!isWalkIn && (!custName.trim() || !custPhone.trim())) {
      showToast(
        "Vui lòng nhập Họ tên & Số điện thoại khách hàng, hoặc chọn Khách vãng lai."
      );
      return;
    }

    const apiItems = enrichedCart
      .filter((r) => Boolean(r.sku.apiSkuId))
      .map((r) => ({
        skuId: r.sku.apiSkuId as string,
        quantity: r.quantity,
      }));

    if (apiItems.length > 0) {
      setSubmittingPos(true);
      try {
        await createPosOrderApi({
          items: apiItems,
          customerNameSnapshot: isWalkIn ? "Khách vãng lai" : custName.trim(),
          customerPhoneSnapshot: isWalkIn ? "0000000000" : custPhone.trim(),
          paymentMethod: "QR_TRANSFER",
        });
      } catch (err: unknown) {
        showToast(
          err instanceof Error
            ? err.message
            : "Tạo đơn POS chuyển khoản QR trên hệ thống thất bại."
        );
        setSubmittingPos(false);
        return;
      } finally {
        setSubmittingPos(false);
      }
    }

    const res = posCreateQrOrder({
      items: posItems,
      customer: {
        isWalkIn,
        fullName: isWalkIn ? "Khách vãng lai" : custName.trim(),
        phone: isWalkIn ? undefined : custPhone.trim(),
        email: isWalkIn ? undefined : custEmail.trim() || undefined,
      },
    });

    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }

    if (res.orderId) {
      setActiveQrOrderId(res.orderId);
    }
  };

  const parsedCashAmount = cashInput.trim()
    ? Number(cashInput.replace(/\D/g, ""))
    : 0;
  const cashChangePreview =
    parsedCashAmount > subtotal ? parsedCashAmount - subtotal : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* CỘT TRÁI (7/12): MÁY QUÉT BARCODE & DANH SÁCH SẢN PHẨM */}
        <div className="xl:col-span-7 space-y-5">
          {/* Card Máy quét Barcode */}
          <div className="rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-[0_1px_2px_rgba(60,64,67,0.05)] space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8]">
                <ScanBarcode className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-[#202124]">
                Quét mã vạch (Barcode)
              </h2>
            </div>

            <form onSubmit={handleScanSubmit} className="flex gap-2.5">
              <div className="relative flex-1">
                <Barcode className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6368]" />
                <input
                  ref={scanInputRef}
                  type="text"
                  value={scanText}
                  onChange={(e) => setScanText(e.target.value)}
                  placeholder="Quét barcode hoặc nhập mã SKU..."
                  className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-10 pr-4 py-2.5 font-mono text-xs text-[#202124] placeholder:text-[#80868B] focus:border-[#1A73E8] focus:bg-white focus:ring-2 focus:ring-[#1A73E8]/15 focus:outline-none transition-all"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#1A73E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
              >
                Quét
              </button>
            </form>
          </div>

          {/* Card Danh sách sản phẩm tại quầy */}
          <div className="rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-[0_1px_2px_rgba(60,64,67,0.05)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#202124]">
                Sản phẩm tại quầy ({allSkusCatalog.length})
              </h3>

              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
                <input
                  type="text"
                  value={shelfFilter}
                  onChange={(e) => setShelfFilter(e.target.value)}
                  placeholder="Tìm tên, SKU, màu, size..."
                  className="w-full rounded-full border border-[#DADCE0] bg-[#F1F3F4] pl-9 pr-3.5 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:bg-white focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Bộ lọc nhanh Danh mục / Size / Còn hàng */}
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
                  <span className="text-[11px] font-medium text-[#5F6368] mr-0.5">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInStockOnly((v) => !v)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      inStockOnly
                        ? "bg-emerald-100 text-emerald-800 font-semibold"
                        : "border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4]"
                    }`}
                  >
                    Chỉ còn hàng
                  </button>

                  {hasShelfFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setShelfFilter("");
                        setCategoryFilter("all");
                        setSizeFilter("all");
                        setInStockOnly(false);
                      }}
                      className="text-[11px] font-medium text-[#1A73E8] hover:underline cursor-pointer"
                    >
                      Xóa lọc
                    </button>
                  )}
                </div>
              </div>
            </div>

            {allSkusCatalog.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DADCE0] bg-[#F8F9FA] py-10 text-center text-xs text-[#5F6368]">
                Không tìm thấy sản phẩm phù hợp bộ lọc.
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {allSkusCatalog.map((item) => {
                const outOfStock = item.availableStock <= 0;
                const inPosQty =
                  posItems.find((p) => p.sku === item.sku)?.quantity ?? 0;

                return (
                  <div
                    key={item.sku}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all ${
                      outOfStock
                        ? "border-[#ECEEF1] bg-[#F8F9FA] opacity-55"
                        : inPosQty > 0
                          ? "border-[#1A73E8] bg-[#F4F8FE]"
                          : "border-[#E8EAED] bg-white hover:border-[#C6C9CE] hover:shadow-xs"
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
                        <p className="text-xs font-semibold text-[#202124] truncate">
                          {item.productName}
                        </p>
                        <p className="font-mono text-[11px] text-[#5F6368]">
                          {item.sku}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                          <span className="font-semibold text-[#202124]">
                            {formatVND(item.price)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              outOfStock
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {outOfStock
                              ? "Hết hàng"
                              : `Còn ${item.availableStock}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleScanBarcode(item.sku)}
                        title="Thêm vào phiếu tính tiền"
                        aria-label={`Thêm ${item.productName} (${item.sku})`}
                        className={`inline-flex items-center justify-center gap-1 rounded-full bg-[#202124] text-xs font-semibold text-white hover:bg-[#1A73E8] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed transition-colors cursor-pointer ${
                          inPosQty > 0 ? "h-8 px-3" : "h-8 w-8"
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                        {inPosQty > 0 && (
                          <span className="tabular-nums">{inPosQty}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewBarcodeSku(item.sku)}
                        className="text-[11px] text-[#5F6368] hover:text-[#1A73E8] cursor-pointer"
                      >
                        Xem mã vạch
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI (5/12): PHIẾU TÍNH TIỀN TẠI QUẦY */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[#E8EAED] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(60,64,67,0.06)] space-y-5">
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F3F4] text-[#202124]">
                  <ShoppingBag className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#202124]">
                    Phiếu tính tiền tại quầy
                  </h2>
                  <p className="text-xs text-[#5F6368]">
                    {totalUnits} sản phẩm đã quét
                  </p>
                </div>
              </div>
              {posItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosItems([])}
                  className="rounded-full px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Xóa tất cả
                </button>
              )}
            </div>

            {enrichedCart.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DADCE0] bg-[#F8F9FA] py-8 px-4 text-center space-y-1">
                <ScanBarcode className="mx-auto h-5 w-5 text-[#9AA0A6]" />
                <p className="text-xs font-medium text-[#5F6368]">
                  Chưa có sản phẩm
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#ECEEF1] max-h-64 overflow-y-auto pr-1">
                {enrichedCart.map((row) => (
                  <div
                    key={row.sku.sku}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F1F3F4] border border-[#E8EAED]">
                        <GarmentVisual
                          silhouette={row.product.silhouette}
                          colorHex={row.color.hex}
                          colorName={row.color.name}
                          imageUrl={row.color.images?.[0]}
                          compact
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#202124] truncate">
                          {row.product.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#5F6368] truncate">
                          {row.sku.sku} • Size {row.sku.size}
                        </p>
                        <p className="text-xs font-semibold text-[#1A73E8] mt-0.5">
                          {formatVND(row.product.price * row.quantity)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center rounded-full border border-[#DADCE0] bg-[#F8F9FA] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateItemQty(row.sku.sku, row.quantity - 1)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-semibold tabular-nums">
                          {row.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateItemQty(row.sku.sku, row.quantity + 1)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateItemQty(row.sku.sku, 0)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#80868B] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        aria-label="Xóa dòng"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Khách hàng */}
            <div className="border-t border-[#ECEEF1] pt-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#202124]">Khách hàng</p>
              <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F1F3F4] p-1">
                <button
                  type="button"
                  onClick={() => setIsWalkIn(true)}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition-all cursor-pointer ${
                    isWalkIn
                      ? "bg-white text-[#1A73E8] shadow-xs font-semibold"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  <UserRound className="h-3.5 w-3.5" />
                  <span>Khách vãng lai</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsWalkIn(false)}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition-all cursor-pointer ${
                    !isWalkIn
                      ? "bg-white text-[#1A73E8] shadow-xs font-semibold"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Lưu thông tin</span>
                </button>
              </div>

              {!isWalkIn && (
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-3 text-xs">
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Họ và tên khách hàng *"
                    className="w-full rounded-xl border border-[#DADCE0] bg-white px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="tel"
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      placeholder="Số điện thoại *"
                      className="w-full rounded-xl border border-[#DADCE0] bg-white px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                    />
                    <input
                      type="email"
                      value={custEmail}
                      onChange={(e) => setCustEmail(e.target.value)}
                      placeholder="Email (tùy chọn)"
                      className="w-full rounded-xl border border-[#DADCE0] bg-white px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Phương thức thanh toán */}
            <div className="border-t border-[#ECEEF1] pt-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#202124]">
                Phương thức thanh toán
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F1F3F4] p-1">
                <button
                  type="button"
                  onClick={() => setPayMethod("CASH")}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition-all cursor-pointer ${
                    payMethod === "CASH"
                      ? "bg-white text-[#1A73E8] shadow-xs font-semibold"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  <Banknote className="h-4 w-4" />
                  <span>Tiền mặt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("QR")}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition-all cursor-pointer ${
                    payMethod === "QR"
                      ? "bg-white text-[#1A73E8] shadow-xs font-semibold"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  <QrCode className="h-4 w-4" />
                  <span>Chuyển khoản QR</span>
                </button>
              </div>

              {payMethod === "CASH" && subtotal > 0 && (
                <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5F6368]">Tiền khách đưa (₫)</span>
                    <input
                      type="text"
                      value={cashInput}
                      onChange={(e) => setCashInput(e.target.value)}
                      placeholder={`${subtotal}`}
                      className="w-36 rounded-xl border border-[#DADCE0] bg-white px-3 py-1.5 text-right font-mono focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>
                  {cashChangePreview > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 font-semibold">
                      <span>Tiền thối lại</span>
                      <span>{formatVND(cashChangePreview)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tổng tiền & Nút thanh toán */}
            <div className="border-t border-[#ECEEF1] pt-4 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#5F6368]">
                  Tổng thanh toán
                </span>
                <span className="text-2xl font-bold text-[#202124] tabular-nums">
                  {formatVND(subtotal)}
                </span>
              </div>

              {payMethod === "CASH" ? (
                <button
                  type="button"
                  disabled={enrichedCart.length === 0}
                  onClick={handleCashConfirm}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#188038] py-3.5 text-xs font-semibold text-white hover:bg-[#137333] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Xác nhận thu tiền & Xuất hóa đơn</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={enrichedCart.length === 0}
                  onClick={handleCreatePosQr}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] py-3.5 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#80868B] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <QrCode className="h-4 w-4" />
                  <span>Tạo mã chuyển khoản QR</span>
                </button>
              )}
            </div>
          </div>

          {recentPosOrders.length > 0 && (
            <div className="rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-[0_1px_2px_rgba(60,64,67,0.05)] space-y-3">
              <h3 className="text-xs font-semibold text-[#202124]">
                Hóa đơn vừa bán trong ca ({recentPosOrders.length})
              </h3>
              <div className="divide-y divide-[#ECEEF1] text-xs">
                {recentPosOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#202124]">
                        {ord.id}{" "}
                        <span className="font-sans font-normal text-[#5F6368]">
                          • {ord.posCustomer?.fullName ?? "Khách vãng lai"}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#80868B]">
                        {formatDateTime(ord.createdAt)} •{" "}
                        {ord.paymentMethod === "CASH"
                          ? "Tiền mặt"
                          : "Chuyển khoản QR"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-[#202124]">
                        {formatVND(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReceiptOrderId(ord.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1 text-[11px] font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                      >
                        <Receipt className="h-3 w-3" />
                        <span>Hóa đơn</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL MÃ CHUYỂN KHOẢN QR (TỰ ĐỘNG CHUYỂN SANG HÓA ĐƠN KHI QUÉT THÀNH CÔNG) */}
      {activeQrOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px]" />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-[#ECEEF1] pb-4">
              <div>
                <p className="text-[11px] font-medium text-[#1A73E8]">
                  Chuyển khoản VietQR
                </p>
                <h3 className="text-base font-semibold text-[#202124] mt-0.5">
                  Quét mã thanh toán • {activeQrOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  posCancelPendingQrOrder(activeQrOrder.id);
                  setActiveQrOrderId(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
                aria-label="Hủy mã QR"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-5 text-center space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://img.vietqr.io/image/${brandConfig.paymentQr.bankBin}-${brandConfig.paymentQr.accountNumber}-compact2.png?amount=${activeQrOrder.totalAmount}&addInfo=${encodeURIComponent(activeQrOrder.id)}&accountName=${encodeURIComponent(brandConfig.paymentQr.accountHolder)}`}
                alt={`VietQR ${activeQrOrder.id}`}
                className="mx-auto h-60 w-60 rounded-xl object-contain bg-white p-2 border border-[#E8EAED]"
              />
              <div className="text-xs space-y-1">
                <p className="text-2xl font-bold text-[#202124]">
                  {formatVND(activeQrOrder.totalAmount)}
                </p>
                <p className="text-[11px] text-[#5F6368]">
                  {brandConfig.paymentQr.bankName} •{" "}
                  {brandConfig.paymentQr.accountNumber} (
                  {brandConfig.paymentQr.accountHolder})
                </p>
                <p className="font-mono text-[11px] text-[#3C4043]">
                  Nội dung CK: <strong>{activeQrOrder.id}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5 rounded-2xl bg-[#E8F0FE] px-4 py-3 text-xs font-medium text-[#1967D2]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>
                Đang chờ khách quét chuyển khoản... Tự động xuất hóa đơn khi nhận tiền.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM TEM MÃ VẠCH (BARCODE 1D) */}
      {previewBarcodeSku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setPreviewBarcodeSku(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-[#E8EAED] bg-white p-6 text-center space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#202124]">
                Tem mã vạch sản phẩm (Barcode)
              </p>
              <button
                type="button"
                onClick={() => setPreviewBarcodeSku(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E8EAED] bg-white p-5">
              <BarcodeSvg value={previewBarcodeSku} height={72} />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  handleScanBarcode(previewBarcodeSku);
                  setPreviewBarcodeSku(null);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1A73E8] py-2.5 text-xs font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                <ScanBarcode className="h-4 w-4" />
                <span>Quét mã vạch này</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewBarcodeSku(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {receiptOrder && (
        <PosReceiptModal
          order={receiptOrder}
          onClose={() => setReceiptOrderId(null)}
        />
      )}
    </div>
  );
}
