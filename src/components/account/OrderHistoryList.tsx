"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Package,
} from "lucide-react";
import { ProductColor } from "@/types/store";
import {
  API_ORDER_STATUS_MAP,
  ApiMyOrderDetail,
  ApiMyOrderSummary,
  fetchMyOrderDetailApi,
  fetchMyOrdersApi,
} from "@/lib/api/ordersApi";
import { formatVND } from "@/lib/format";
import { GarmentVisual } from "@/components/product/GarmentVisual";

type FilterGroup =
  | "all"
  | "pending"
  | "packing"
  | "shipping"
  | "completed"
  | "cancelled"
  | "returned";

interface OrderHistoryListProps {
  findSkuDetails: (skuCode: string) => { color: ProductColor } | null;
  onReorderItems?: (items: Array<{ skuCode: string; quantity: number }>) => void;
}

interface HydratedCustomerOrder {
  summary: ApiMyOrderSummary;
  detail: ApiMyOrderDetail | null;
}

const PAGE_LIMIT = 10;

interface CachedOrdersPage {
  total: number;
  rows: HydratedCustomerOrder[];
}

const cachedOrdersByPage = new Map<number, CachedOrdersPage>();
let inflightPage1Prefetch: Promise<void> | null = null;

export function prefetchMyOrdersPage1(): void {
  if (cachedOrdersByPage.has(1) || inflightPage1Prefetch) return;
  inflightPage1Prefetch = fetchMyOrdersApi({ page: 1, limit: PAGE_LIMIT })
    .then(async (listRes) => {
      if (listRes.orders.length === 0) {
        cachedOrdersByPage.set(1, { total: listRes.total, rows: [] });
        return;
      }
      const detailResults = await Promise.allSettled(
        listRes.orders.map((o) => fetchMyOrderDetailApi(o.orderId))
      );
      const hydratedRows = listRes.orders.map((summary, idx) => {
        const res = detailResults[idx];
        return {
          summary,
          detail: res && res.status === "fulfilled" ? res.value : null,
        };
      });
      cachedOrdersByPage.set(1, { total: listRes.total, rows: hydratedRows });
    })
    .catch(() => undefined)
    .finally(() => {
      inflightPage1Prefetch = null;
    });
}

export function OrderHistoryList({
  findSkuDetails,
  onReorderItems,
}: OrderHistoryListProps) {
  const [filterGroup, setFilterGroup] = useState<FilterGroup>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(() => cachedOrdersByPage.get(1)?.total ?? 0);
  const [rows, setRows] = useState<HydratedCustomerOrder[]>(
    () => cachedOrdersByPage.get(1)?.rows ?? []
  );
  const [loading, setLoading] = useState(() => !cachedOrdersByPage.has(1));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchMyOrdersApi({ page, limit: PAGE_LIMIT }, controller.signal)
      .then(async (listRes) => {
        if (controller.signal.aborted) return;

        if (listRes.orders.length === 0) {
          cachedOrdersByPage.set(page, { total: listRes.total, rows: [] });
          setTotal(listRes.total);
          setRows([]);
          setLoading(false);
          return;
        }

        const detailResults = await Promise.allSettled(
          listRes.orders.map((o) =>
            fetchMyOrderDetailApi(o.orderId, controller.signal)
          )
        );
        if (controller.signal.aborted) return;

        const hydratedRows = listRes.orders.map((summary, idx) => {
          const res = detailResults[idx];
          return {
            summary,
            detail: res && res.status === "fulfilled" ? res.value : null,
          };
        });

        cachedOrdersByPage.set(page, {
          total: listRes.total,
          rows: hydratedRows,
        });
        setTotal(listRes.total);
        setRows(hydratedRows);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Không thể tải lịch sử mua hàng."
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, reloadNonce]);

  const handleChangePage = (nextPage: number) => {
    setErrorMsg(null);
    const cached = cachedOrdersByPage.get(nextPage);
    if (cached) {
      setTotal(cached.total);
      setRows(cached.rows);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setPage(nextPage);
  };

  const filteredRows = rows.filter(({ detail }) => {
    if (filterGroup === "all") return true;
    const st = detail?.orderStatus;
    if (!st) return false;
    if (filterGroup === "pending") {
      return (
        st === "PENDING_CONFIRMATION" ||
        st === "PENDING_PAYMENT" ||
        st === "PAID_PENDING_PROCESSING"
      );
    }
    if (filterGroup === "packing") {
      return st === "PACKING" || st === "READY_TO_SHIP";
    }
    if (filterGroup === "shipping") {
      return st === "SHIPPING";
    }
    if (filterGroup === "completed") {
      return st === "DELIVERED" || st === "COMPLETED";
    }
    if (filterGroup === "returned") {
      return st === "RETURNED";
    }
    return (
      st === "CANCELLED_BY_CUSTOMER" ||
      st === "CANCELLED_EXPIRED" ||
      st === "REJECTED_BY_SHOP"
    );
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E4DF] pb-4">
        <h2 className="font-display text-xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          LỊCH SỬ MUA HÀNG ({total})
        </h2>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "Tất cả" },
            { id: "pending", label: "Chờ xử lý" },
            { id: "packing", label: "Đang đóng gói" },
            { id: "shipping", label: "Đang giao" },
            { id: "completed", label: "Đã giao" },
            { id: "cancelled", label: "Đã hủy" },
            { id: "returned", label: "Hoàn trả" },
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

      {errorMsg && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setLoading(true);
              setReloadNonce((n) => n + 1);
            }}
            className="underline font-medium cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {loading && rows.length === 0 ? (
        <div className="border border-[#E6E4DF] bg-[#FAF9F7] py-16 px-4 text-center space-y-2">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-neutral-400" />
          <p className="font-display text-xs tracking-[0.16em] text-neutral-500 uppercase">
            ĐANG TẢI LỊCH SỬ ĐƠN HÀNG...
          </p>
        </div>
      ) : filteredRows.length === 0 ? (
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
          {filteredRows.map(({ summary, detail }) => {
            const statusMeta = detail?.orderStatus
              ? API_ORDER_STATUS_MAP[detail.orderStatus]
              : null;
            const totalNumber = Number(
              detail?.totalAmount ?? summary.totalAmount ?? 0
            );
            const isCompleted =
              detail?.orderStatus === "DELIVERED" ||
              detail?.orderStatus === "COMPLETED";

            return (
              <div
                key={summary.orderId}
                className="border border-[#E6E4DF] bg-white p-5 hover:border-[#C7C3B9] transition-colors space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EEE9] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {(detail?.trackingCode || summary.trackingCode) && (
                      <span className="font-mono text-[11px] text-neutral-500">
                        Vận đơn: {detail?.trackingCode ?? summary.trackingCode}
                      </span>
                    )}
                  </div>

                  {statusMeta && (
                    <span
                      className={`border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  )}
                </div>

                {detail?.items && detail.items.length > 0 ? (
                  <div className="divide-y divide-[#F5F3EE]">
                    {detail.items.map((it) => {
                      const matched = findSkuDetails(it.skuCodeSnapshot);
                      const liveThumb = matched?.color.images?.[0];
                      const unitPrice = Number(it.unitPriceSnapshot || 0);
                      return (
                        <div
                          key={it.id}
                          className="flex items-center gap-3.5 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="h-16 w-12 shrink-0 overflow-hidden bg-[#F7F6F3]">
                            <GarmentVisual
                              silhouette="shirt"
                              colorHex={matched?.color.hex ?? "#141413"}
                              colorName={it.colorSnapshot}
                              imageUrl={liveThumb}
                              compact
                              className="h-full w-full"
                            />
                          </div>
                          <div className="flex-1 min-w-0 text-xs">
                            <p className="font-display text-sm font-normal tracking-[0.04em] text-[#141413] uppercase truncate">
                              {it.productNameSnapshot}
                            </p>
                            <p className="text-neutral-500">
                              {it.colorSnapshot} / Size {it.sizeSnapshot} ×{" "}
                              <strong className="text-[#141413]">
                                {it.quantity}
                              </strong>
                            </p>
                          </div>
                          <div className="text-xs font-semibold text-[#141413] tabular-nums">
                            {formatVND(unitPrice * it.quantity)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400">
                    Đang tải danh sách sản phẩm trong đơn...
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EEE9] pt-3.5">
                  <div>
                    <span className="text-[11px] text-neutral-400 uppercase mr-2">
                      Tổng thanh toán:
                    </span>
                    <span className="font-sans text-base font-bold text-[#141413] tabular-nums">
                      {formatVND(totalNumber)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isCompleted &&
                      onReorderItems &&
                      detail?.items &&
                      detail.items.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onReorderItems(
                              detail.items.map((it) => ({
                                skuCode: it.skuCodeSnapshot,
                                quantity: it.quantity,
                              }))
                            )
                          }
                          className="font-display inline-flex items-center justify-center border border-[#D5D2CA] px-3.5 py-2 text-[11px] tracking-[0.12em] text-neutral-700 uppercase hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                        >
                          <span>Mua lại</span>
                        </button>
                      )}

                    <Link
                      href={`/orders/${summary.orderId}`}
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

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-neutral-500">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => handleChangePage(page - 1)}
                  aria-label="Trang trước"
                  title="Trang trước"
                  className="inline-flex h-8 w-8 items-center justify-center border border-[#D5D2CA] text-neutral-700 hover:border-[#141413] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => handleChangePage(page + 1)}
                  aria-label="Trang sau"
                  title="Trang sau"
                  className="inline-flex h-8 w-8 items-center justify-center border border-[#D5D2CA] text-neutral-700 hover:border-[#141413] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
