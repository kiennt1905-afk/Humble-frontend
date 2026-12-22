"use client";

import React, { useMemo, useState } from "react";
import { Eye, FileText, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime } from "@/lib/format";
import { AuditLogEntry } from "@/types/store";

type LogGroup = "all" | "catalog" | "voucher";

const ACTION_BADGE: Record<string, { label: string; cls: string }> = {
  SM_PRODUCT_CREATED: {
    label: "Thêm SP",
    cls: "bg-emerald-50 text-emerald-700",
  },
  SM_PRODUCT_UPDATED: {
    label: "Sửa SP",
    cls: "bg-[#E8F0FE] text-[#1967D2]",
  },
  SM_PRODUCT_SOFT_DELETED: {
    label: "Xóa mềm SP",
    cls: "bg-red-50 text-red-700",
  },
  SM_PRODUCT_RESTORED: {
    label: "Khôi phục SP",
    cls: "bg-teal-50 text-teal-700",
  },
  SM_SKU_ADDED: { label: "Thêm SKU", cls: "bg-emerald-50 text-emerald-700" },
  SM_SKU_SOFT_DELETED: { label: "Xóa mềm SKU", cls: "bg-red-50 text-red-700" },
  SM_SKU_RESTORED: { label: "Khôi phục SKU", cls: "bg-teal-50 text-teal-700" },
  SM_STOCK_IMPORT: {
    label: "Nhập lô (+)",
    cls: "bg-emerald-100 text-emerald-800",
  },
  SM_STOCK_DISPOSE_DEFECTIVE: {
    label: "Xuất hủy lỗi (-)",
    cls: "bg-red-100 text-red-800",
  },
  SM_STOCK_STOCKTAKE: {
    label: "Kiểm kê (+/-)",
    cls: "bg-amber-50 text-amber-800",
  },
};

export function StorageLogsView() {
  const { auditLogs } = useStore();
  const [group, setGroup] = useState<LogGroup>("all");
  const [search, setSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const smLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (!log.actionType.startsWith("SM_")) return false;
      if (group === "catalog" && log.actionType.startsWith("SM_STOCK_")) {
        return false;
      }
      if (group === "voucher" && !log.actionType.startsWith("SM_STOCK_")) {
        return false;
      }
      if (!q) return true;
      return (
        log.targetId.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        (log.reason ?? "").toLowerCase().includes(q)
      );
    });
  }, [auditLogs, group, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "Tất cả" },
              { id: "catalog", label: "Thêm / Sửa / Xóa mềm SP" },
              { id: "voucher", label: "Phiếu điều chỉnh kho" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroup(tab.id)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium cursor-pointer ${
                group === tab.id
                  ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã SP/SKU, lý do, nhân viên..."
            className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        {smLogs.length === 0 ? (
          <div className="py-16 text-center space-y-1.5">
            <FileText className="mx-auto h-6 w-6 text-[#9AA0A6]" />
            <p className="text-xs text-[#5F6368]">
              Chưa có nhật ký thao tác kho nào.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Loại</th>
                  <th className="py-3.5 px-4">Đối tượng</th>
                  <th className="py-3.5 px-4">Tóm tắt</th>
                  <th className="py-3.5 px-4">Thực hiện</th>
                  <th className="py-3.5 px-4 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {smLogs.map((log) => {
                  const badge = ACTION_BADGE[log.actionType] ?? {
                    label: log.actionType,
                    cls: "bg-[#F1F3F4] text-[#3C4043]",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-[#F8F9FA]">
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#202124] whitespace-nowrap">
                        {log.targetId}
                      </td>
                      <td className="py-3 px-4 text-[#3C4043] max-w-md truncate">
                        {log.summary}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {log.actorName}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSelectedLog(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <span className="font-mono text-sm font-bold text-[#202124]">
                {selectedLog.targetId}
              </span>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F9FA] p-4">
              <div>
                <p className="text-[#80868B]">Thời gian</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {formatDateTime(selectedLog.timestamp)}
                </p>
              </div>
              <div>
                <p className="text-[#80868B]">Người thực hiện</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {selectedLog.actorName} ({selectedLog.actorRole})
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#202124]">Nội dung</p>
              <p className="text-[#3C4043] leading-relaxed">
                {selectedLog.summary}
              </p>
              {selectedLog.reason && (
                <p className="text-[#5F6368]">
                  <strong>Lý do:</strong> {selectedLog.reason}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
