"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Package, QrCode, RefreshCw } from "lucide-react";
import { Order, ProductColor } from "@/types/store";
import { formatDateTime, formatVND, ORDER_STATUS_META } from "@/lib/format";
import { GarmentVisual } from "@/components/product/GarmentVisual";

type FilterGroup = "all" | "pending" | "shipping" | "completed" | "cancelled";

interface OrderHistoryListProps {
  orders: Order[];
  findSkuDetails: (skuCode: string) => { color: ProductColor } | null;
  onReorder: (orderId: string) => void;
}

export function OrderHistoryList({
  orders,
  findSkuDetails,
  onReorder,
}: OrderHistoryListProps) {
  const [filterGroup, setFilterGroup] = useState<FilterGroup>("all");

  const filteredOrders = orders.filter((o) => {
    if (filterGroup === "all") return true;
    if (filterGroup === "pending") {
      return (
        o.status === "CHO_XAC_NHAN" ||
        o.status === "CHO_THANH_TOAN" ||
        o.status === "DA_THANH_TOAN_CHO_XU_LY"
      );
    }
    if (filterGroup === "shipping") {
      return o.status === "DANG_CHUAN_BI_HANG" || o.status === "DANG_GIAO_HANG";
    }
    if (filterGroup === "completed") {
      return o.status === "GIAO_THANH_CONG";
    }
    return (
      o.status === "DA_HUY_KHACH_HUY" ||
      o.status === "DA_HUY_HET_HAN" ||
      o.status === "DA_HUY_SHOP_TU_CHOI" ||
      o.status === "CHO_HOAN_TIEN" ||
      o.status === "DA_HOAN_TIEN" ||
      o.status === "DA_HOAN_TRA"
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E4DF] pb-4">
        <h2 className="font-display text-xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          LỊCH SỬ MUA HÀNG ({orders.length})
        </h2>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "Tất cả" },
            { id: "pending", label: "Chờ xử lý / QR" },
            { id: "shipping", label: "Đang giao" },
            { id: "completed", label: "Hoàn tất" },
            { id: "cancelled", label: "Đã hủy / Hoàn" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterGroup(tab.id as FilterGroup)}
              className={`border px-3 py-1.5 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors cursor-pointer ${
                filterGroup === tab.id
                  ? "border-[#141413] bg-[#141413] text-white"
                  : "border-[#E6E4DF] bg-white text-neutral-600 hover:border-[#141413]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-16 px-4 text-center space-y-3">
          <Package className="mx-auto h-7 w-7 text-neutral-300 stroke-[1.4]" />
          <p className="font-display text-sm tracking-[0.12em] text-neutral-500 uppercase">
            CHƯA CÓ ĐƠN HÀNG NÀO TRONG MỤC NÀY
          </p>
          <Link
            href="/products"
            className="font-display inline-block bg-[#141413] px-7 py-3 text-xs tracking-[0.16em] text-white uppercase hover:bg-neutral-800 transition-colors"
          >
            KHÁM PHÁ SẢN PHẨM
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="border border-[#E6E4DF] bg-white p-5 hover:border-[#C7C3B9] transition-colors space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EEE9] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-base font-medium tracking-[0.05em] text-[#141413]">
                      {order.id}
                    </span>
                    <span className="text-xs text-neutral-300">•</span>
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(order.createdAt)}
                    </span>
                    <span className="border border-[#E6E4DF] bg-[#FAF9F7] px-2 py-0.5 text-[10px] font-medium text-neutral-600 uppercase">
                      {order.paymentMethod}
                    </span>
                  </div>

                  <span
                    className={`border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="divide-y divide-[#F5F3EE]">
                  {order.items.map((it) => {
                    const liveThumb =
                      it.imageUrl ??
                      findSkuDetails(it.sku)?.color.images?.[0];
                    return (
                      <div
                        key={it.sku}
                        className="flex items-center gap-3.5 py-2.5 first:pt-0 last:pb-0"
                      >
                        <Link
                          href={`/products/${it.productSlug}`}
                          className="h-16 w-12 shrink-0 overflow-hidden bg-[#F7F6F3]"
                        >
                          <GarmentVisual
                            silhouette={it.silhouette}
                            colorHex={it.colorHex}
                            colorName={it.colorName}
                            imageUrl={liveThumb}
                            compact
                            className="h-full w-full"
                          />
                        </Link>
                        <div className="flex-1 min-w-0 text-xs">
                          <Link
                            href={`/products/${it.productSlug}`}
                            className="font-display text-sm font-normal tracking-[0.04em] text-[#141413] uppercase hover:underline truncate block"
                          >
                            {it.productName}
                          </Link>
                          <p className="text-neutral-500">
                            {it.colorName} / Size {it.size} ×{" "}
                            <strong className="text-[#141413]">
                              {it.quantity}
                            </strong>
                          </p>
                        </div>
                        <div className="text-xs font-medium text-[#141413]">
                          {formatVND(it.unitPrice * it.quantity)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EEE9] pt-3.5">
                  <div>
                    <span className="text-[11px] text-neutral-400 uppercase mr-2">
                      Tổng thanh toán:
                    </span>
                    <span className="font-display text-base font-medium text-[#141413]">
                      {formatVND(order.totalAmount)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === "CHO_THANH_TOAN" && (
                      <Link
                        href={`/checkout/qr/${order.id}`}
                        className="font-display inline-flex items-center gap-1.5 bg-[#141413] px-3.5 py-2 text-[11px] tracking-[0.14em] text-white uppercase hover:bg-neutral-800"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Quét mã QR</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => onReorder(order.id)}
                      className="font-display inline-flex items-center gap-1.5 border border-[#D5D2CA] px-3 py-2 text-[11px] tracking-[0.12em] text-neutral-700 uppercase hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Mua lại</span>
                    </button>

                    <Link
                      href={`/orders/${order.id}`}
                      className="font-display inline-flex items-center gap-1 border border-[#141413] px-3.5 py-2 text-[11px] tracking-[0.12em] text-[#141413] uppercase hover:bg-[#141413] hover:text-white transition-colors"
                    >
                      <span>Chi tiết</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
