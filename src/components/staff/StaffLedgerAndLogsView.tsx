"use client";

import React, { useMemo, useState } from "react";
import {
  Boxes,
  Eye,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  Search,
  Store,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime } from "@/lib/format";
import { AuditLogEntry, StockLedgerEntry } from "@/types/store";

type WarehouseMainTab = "inventory" | "ledger";
type LedgerLogChannel = "online" | "offline";

interface UnifiedLogRow {
  id: string;
  timestamp: string;
  channel: LedgerLogChannel;
  kind: "STOCK" | "ACTION";
  code: string;
  badgeText: string;
  badgeClass: string;
  delta?: number;
  balanceAfter?: number;
  summary: string;
  detailNote?: string;
  actorName: string;
  productName?: string;
  size?: string;
  evidenceImageUrl?: string;
  evidenceLabel?: string;
}

function isOfflineAuditLog(log: AuditLogEntry): boolean {
  return log.actionType.startsWith("POS_") || log.targetId.startsWith("POS-");
}

function isOfflineLedgerEntry(entry: StockLedgerEntry): boolean {
  return (
    entry.referenceId?.startsWith("POS-") === true ||
    entry.reason.toLowerCase().includes("pos")
  );
}

export function StaffLedgerAndLogsView() {
  const { products, stockLedger, auditLogs } = useStore();
  const [mainTab, setMainTab] = useState<WarehouseMainTab>("inventory");
  const [logChannel, setLogChannel] = useState<LedgerLogChannel>("online");
  const [skuSearch, setSkuSearch] = useState("");
  const [onlineLogSearch, setOnlineLogSearch] = useState("");
  const [offlineLogSearch, setOfflineLogSearch] = useState("");
  const [selectedRow, setSelectedRow] = useState<UnifiedLogRow | null>(null);

  const inventoryRows = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    return products.flatMap((prod) =>
      prod.skus
        .filter((s) => {
          if (!q) return true;
          return (
            s.sku.toLowerCase().includes(q) ||
            prod.name.toLowerCase().includes(q) ||
            s.size.toLowerCase() === q
          );
        })
        .map((s) => ({
          sku: s.sku,
          productName: prod.name,
          size: s.size,
          availableStock: s.availableStock,
          reservedStock: s.reservedStock,
          defectiveStock: s.defectiveStock,
        }))
    );
  }, [products, skuSearch]);

  const unifiedLogs = useMemo(() => {
    const rows: UnifiedLogRow[] = [];

    for (const entry of stockLedger) {
      const channel: LedgerLogChannel = isOfflineLedgerEntry(entry)
        ? "offline"
        : "online";
      rows.push({
        id: `stk-${entry.id}`,
        timestamp: entry.timestamp,
        channel,
        kind: "STOCK",
        code: entry.sku,
        badgeText:
          entry.bucket === "AVAILABLE"
            ? "Khả dụng"
            : entry.bucket === "RESERVED"
              ? "Tạm giữ"
              : "Kho lỗi",
        badgeClass:
          entry.bucket === "AVAILABLE"
            ? "bg-emerald-50 text-emerald-700"
            : entry.bucket === "RESERVED"
              ? "bg-amber-50 text-amber-800"
              : "bg-red-50 text-red-700",
        delta: entry.delta,
        balanceAfter: entry.balanceAfter,
        summary: entry.reason,
        actorName: entry.actorName,
        productName: entry.productName,
        size: entry.size,
      });
    }

    for (const log of auditLogs) {
      const channel: LedgerLogChannel = isOfflineAuditLog(log)
        ? "offline"
        : "online";
      rows.push({
        id: `aud-${log.id}`,
        timestamp: log.timestamp,
        channel,
        kind: "ACTION",
        code: log.targetId,
        badgeText: "Thao tác",
        badgeClass: "bg-[#E8F0FE] text-[#1967D2]",
        summary: log.summary,
        detailNote: log.reason,
        actorName: log.actorName,
        evidenceImageUrl: log.evidenceImageUrl,
        evidenceLabel: log.evidenceLabel,
      });
    }

    return rows.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [auditLogs, stockLedger]);

  const onlineLogs = useMemo(
    () => unifiedLogs.filter((r) => r.channel === "online"),
    [unifiedLogs]
  );
  const offlineLogs = useMemo(
    () => unifiedLogs.filter((r) => r.channel === "offline"),
    [unifiedLogs]
  );

  const activeLogSearch =
    logChannel === "online" ? onlineLogSearch : offlineLogSearch;
  const setActiveLogSearch = (val: string) => {
    if (logChannel === "online") {
      setOnlineLogSearch(val);
    } else {
      setOfflineLogSearch(val);
    }
  };

  const visibleLogs = useMemo(() => {
    const source = logChannel === "online" ? onlineLogs : offlineLogs;
    const q = activeLogSearch.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.actorName.toLowerCase().includes(q) ||
        r.badgeText.toLowerCase().includes(q) ||
        (r.productName ?? "").toLowerCase().includes(q) ||
        (r.detailNote ?? "").toLowerCase().includes(q)
    );
  }, [activeLogSearch, logChannel, offlineLogs, onlineLogs]);

  return (
    <div className="space-y-4">
      {/* Hàng 1: 2 tab chính Tồn kho | Sổ cái kho */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMainTab("inventory")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              mainTab === "inventory"
                ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            <span>Tồn kho</span>
          </button>

          <button
            type="button"
            onClick={() => setMainTab("ledger")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              mainTab === "ledger"
                ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Sổ cái kho ({unifiedLogs.length})</span>
          </button>
        </div>

        {mainTab === "inventory" && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={skuSearch}
              onChange={(e) => setSkuSearch(e.target.value)}
              placeholder="Tìm SKU, tên sản phẩm, size..."
              className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
            {skuSearch && (
              <button
                type="button"
                onClick={() => setSkuSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Hàng 2 (khi ở Sổ cái kho): 2 tab Log Online & Log Offline + thanh tìm kiếm riêng */}
      {mainTab === "ledger" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLogChannel("online")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                logChannel === "online"
                  ? "bg-[#202124] text-white font-semibold"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Log Online ({onlineLogs.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setLogChannel("offline")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                logChannel === "offline"
                  ? "bg-[#202124] text-white font-semibold"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>Log Offline ({offlineLogs.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={activeLogSearch}
              onChange={(e) => setActiveLogSearch(e.target.value)}
              placeholder={
                logChannel === "online"
                  ? "Tìm Log Online (mã đơn, SKU, nhân viên...)"
                  : "Tìm Log Offline (mã POS, SKU, nhân viên...)"
              }
              className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
            {activeLogSearch && (
              <button
                type="button"
                onClick={() => setActiveLogSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: TỒN KHO */}
      {mainTab === "inventory" && (
        <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                  <th className="py-3.5 px-4">SKU</th>
                  <th className="py-3.5 px-4">Sản phẩm</th>
                  <th className="py-3.5 px-4">Size</th>
                  <th className="py-3.5 px-4 text-right">Khả dụng</th>
                  <th className="py-3.5 px-4 text-right">Tạm giữ</th>
                  <th className="py-3.5 px-4 text-right">Kho lỗi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {inventoryRows.map((row) => (
                  <tr key={row.sku} className="hover:bg-[#F8F9FA]">
                    <td className="py-3 px-4 font-mono font-semibold text-[#202124]">
                      {row.sku}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#202124]">
                      {row.productName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-[#F1F3F4] px-2.5 py-0.5 font-semibold text-[#3C4043]">
                        {row.size}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-mono font-semibold ${
                          row.availableStock === 0
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {row.availableStock}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-amber-800">
                      {row.reservedStock}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono ${
                        row.defectiveStock > 0
                          ? "font-bold text-red-700"
                          : "text-[#9AA0A6]"
                      }`}
                    >
                      {row.defectiveStock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SỔ CÁI KHO -> LOG ONLINE / LOG OFFLINE */}
      {mainTab === "ledger" && (
        <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
          {visibleLogs.length === 0 ? (
            <div className="py-16 text-center space-y-1.5">
              <FileText className="mx-auto h-6 w-6 text-[#9AA0A6]" />
              <p className="text-xs font-medium text-[#5F6368]">
                Chưa có bản ghi nào trong{" "}
                {logChannel === "online" ? "Log Online" : "Log Offline"}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                    <th className="py-3.5 px-4">Thời gian</th>
                    <th className="py-3.5 px-4">Mã</th>
                    <th className="py-3.5 px-4">Loại</th>
                    <th className="py-3.5 px-4 text-right">Biến động</th>
                    <th className="py-3.5 px-4">Tóm tắt</th>
                    <th className="py-3.5 px-4">Thực hiện</th>
                    <th className="py-3.5 px-4 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF1]">
                  {visibleLogs.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8F9FA]">
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {formatDateTime(row.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#202124] whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${row.badgeClass}`}
                        >
                          {row.badgeText}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                        {typeof row.delta === "number" ? (
                          <span
                            className={
                              row.delta > 0
                                ? "text-emerald-700"
                                : "text-red-700"
                            }
                          >
                            {row.delta > 0 ? `+${row.delta}` : row.delta}
                          </span>
                        ) : (
                          <span className="text-[#9AA0A6]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#3C4043] max-w-md truncate">
                        {row.summary}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {row.actorName}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedRow(row)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
                        >
                          {row.evidenceImageUrl ? (
                            <ImageIcon className="h-3 w-3" />
                          ) : (
                            <Eye className="h-3 w-3" />
                          )}
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL CHI TIẾT BẢN GHI LOG */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSelectedRow(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#202124]">
                  {selectedRow.code}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${selectedRow.badgeClass}`}
                >
                  {selectedRow.badgeText}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F9FA] p-4">
              <div>
                <p className="text-[#80868B]">Thời gian</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {formatDateTime(selectedRow.timestamp)}
                </p>
              </div>
              <div>
                <p className="text-[#80868B]">Nhân viên</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {selectedRow.actorName}
                </p>
              </div>
              <div>
                <p className="text-[#80868B]">Kênh</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {selectedRow.channel === "online" ? "Online" : "Offline (POS)"}
                </p>
              </div>
              {typeof selectedRow.delta === "number" && (
                <div>
                  <p className="text-[#80868B]">Biến động / Tồn sau</p>
                  <p className="font-mono font-bold text-[#202124] mt-0.5">
                    {selectedRow.delta > 0
                      ? `+${selectedRow.delta}`
                      : selectedRow.delta}{" "}
                    (Tồn sau: {selectedRow.balanceAfter})
                  </p>
                </div>
              )}
              {selectedRow.productName && (
                <div className="col-span-2">
                  <p className="text-[#80868B]">Sản phẩm</p>
                  <p className="font-medium text-[#202124] mt-0.5">
                    {selectedRow.productName} • Size {selectedRow.size}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#202124]">Nội dung chi tiết</p>
              <p className="text-[#3C4043] leading-relaxed">
                {selectedRow.summary}
              </p>
              {selectedRow.detailNote && (
                <p className="text-[#5F6368]">
                  Ghi chú: {selectedRow.detailNote}
                </p>
              )}
            </div>

            {selectedRow.evidenceImageUrl && (
              <div className="space-y-2">
                <p className="font-semibold text-[#202124]">
                  {selectedRow.evidenceLabel ?? "Ảnh chứng từ"}
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedRow.evidenceImageUrl}
                  alt={selectedRow.evidenceLabel ?? "Ảnh chứng từ"}
                  className="max-h-72 w-auto mx-auto rounded-2xl border border-[#E8EAED] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
