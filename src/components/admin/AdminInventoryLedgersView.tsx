"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  ApiInventoryLedgerItem,
  ApiInventoryMovementType,
  fetchInventoryLedgers,
  INVENTORY_BUCKET_MAP,
  INVENTORY_MOVEMENT_TYPE_LIST,
  INVENTORY_MOVEMENT_TYPE_MAP,
  LEDGER_REFERENCE_TYPE_MAP,
} from "@/lib/api/inventoryLedgersApi";
import { formatDateTime } from "@/lib/format";

const PAGE_LIMIT = 10;

export function AdminInventoryLedgersView() {
  const [selectedMovement, setSelectedMovement] =
    useState<ApiInventoryMovementType | null>(null);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  const [ledgers, setLedgers] = useState<ApiInventoryLedgerItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    fetchInventoryLedgers(
      {
        page,
        limit: PAGE_LIMIT,
        movementType: selectedMovement,
      },
      controller.signal
    )
      .then((res) => {
        if (!mounted) return;
        setLedgers(res.ledgers);
        setTotal(res.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!mounted || controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải sổ cái kho từ server."
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [page, reloadNonce, selectedMovement]);

  const filteredLedgers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ledgers;
    return ledgers.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.skuId.toLowerCase().includes(q) ||
        item.movementType.toLowerCase().includes(q) ||
        item.bucket.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q) ||
        (item.referenceId ?? "").toLowerCase().includes(q) ||
        (item.actorId ?? "").toLowerCase().includes(q)
    );
  }, [ledgers, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  const handleSelectMovement = (type: ApiInventoryMovementType | null) => {
    if (type === selectedMovement && page === 1) return;
    setSelectedMovement(type);
    setPage(1);
    setLoading(true);
  };

  const handleRefresh = () => {
    setLoading(true);
    setReloadNonce((n) => n + 1);
  };

  return (
    <div className="space-y-4">
      {/* Thanh lọc đầy đủ 9 movementType + tìm kiếm + làm mới */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 shadow-[0_1px_2px_rgba(60,64,67,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-[#5F6368]">
            <span>
              Tổng bản ghi:{" "}
              <strong className="text-[#202124] tabular-nums">{total}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm SKU ID, lý do, mã tham chiếu..."
                className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-1.5 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Đầy đủ 9 tab movementType */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#F1F3F4]">
          <button
            type="button"
            onClick={() => handleSelectMovement(null)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedMovement === null
                ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
            }`}
          >
            Tất cả
          </button>

          {INVENTORY_MOVEMENT_TYPE_LIST.map((item) => {
            const active = selectedMovement === item.type;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => handleSelectMovement(item.type)}
                title={item.type}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-white px-3 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-xl bg-[#F1F3F4]" />
          ))}
        </div>
      ) : filteredLedgers.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white py-16 px-4 text-center">
          <p className="text-xs font-medium text-[#5F6368]">
            Không có bản ghi sổ cái kho nào
            {selectedMovement
              ? ` cho loại "${INVENTORY_MOVEMENT_TYPE_MAP[selectedMovement].label}" (${selectedMovement})`
              : ""}
            .
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8EAED] bg-[#F8F9FA] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5F6368]">
                <tr>
                  <th className="px-4 py-3">ID / Thời gian</th>
                  <th className="px-4 py-3">SKU ID</th>
                  <th className="px-4 py-3">Loại biến động (movementType)</th>
                  <th className="px-4 py-3">Nhóm kho (bucket)</th>
                  <th className="px-4 py-3 text-right">Thay đổi</th>
                  <th className="px-4 py-3 text-right">Tồn sau</th>
                  <th className="px-4 py-3">Tham chiếu</th>
                  <th className="px-4 py-3">Lý do & Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {filteredLedgers.map((row) => {
                  const moveMeta = INVENTORY_MOVEMENT_TYPE_MAP[
                    row.movementType
                  ] ?? {
                    label: row.movementType,
                    badgeClass:
                      "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const bucketMeta = INVENTORY_BUCKET_MAP[row.bucket] ?? {
                    label: row.bucket,
                    badgeClass:
                      "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  const refLabel =
                    LEDGER_REFERENCE_TYPE_MAP[row.referenceType] ??
                    row.referenceType;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-[#F8F9FA] transition-colors"
                    >
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <p className="font-mono font-bold text-[#202124]">
                          #{row.id}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5F6368]">
                          {formatDateTime(row.createdAt)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top font-mono font-semibold text-[#202124] whitespace-nowrap">
                        SKU #{row.skuId}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${moveMeta.badgeClass}`}
                        >
                          {moveMeta.label}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-[#80868B]">
                          {row.movementType}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${bucketMeta.badgeClass}`}
                        >
                          {bucketMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right font-mono font-bold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            row.changeQty > 0
                              ? "text-emerald-700"
                              : row.changeQty < 0
                                ? "text-red-600"
                                : "text-[#5F6368]"
                          }
                        >
                          {row.changeQty > 0
                            ? `+${row.changeQty}`
                            : row.changeQty}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right font-mono font-semibold text-[#202124] tabular-nums whitespace-nowrap">
                        {row.balanceAfter}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <p className="font-medium text-[#202124]">{refLabel}</p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-[#80868B]">
                          {row.referenceId ? `Ref #${row.referenceId}` : "—"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top max-w-xs">
                        <p className="text-[#202124] leading-relaxed">
                          {row.reason}
                        </p>
                        {row.actorId && (
                          <p className="mt-1 font-mono text-[10px] text-[#80868B]">
                            Actor: {row.actorId}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {total > PAGE_LIMIT && (
            <div className="flex items-center justify-between border-t border-[#ECEEF1] px-4 py-3 text-xs text-[#5F6368]">
              <span>
                Trang <strong className="text-[#202124]">{page}</strong> /{" "}
                {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-label="Trang trước"
                  title="Trang trước"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p + 1);
                  }}
                  aria-label="Trang sau"
                  title="Trang sau"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
