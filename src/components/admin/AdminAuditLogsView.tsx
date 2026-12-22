"use client";

import React, { useMemo, useState } from "react";
import { Eye, FileText, Image as ImageIcon, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDateTime } from "@/lib/format";
import { AuditLogEntry, StaffAuditActionType } from "@/types/store";

type ActionCategoryFilter =
  | "ALL"
  | "SM_CATALOG"
  | "SM_STOCK"
  | "STAFF_POS"
  | "STAFF_ONLINE"
  | "STAFF_REJECT"
  | "STAFF_REFUND"
  | "STAFF_RETURN"
  | "ADMIN_RBAC";

type DateRangeFilter = "ALL" | "TODAY" | "LAST_7_DAYS" | "THIS_MONTH" | "CUSTOM";

function classifyAction(actionType: StaffAuditActionType): {
  category: ActionCategoryFilter;
  label: string;
  cls: string;
} {
  if (
    actionType === "SM_PRODUCT_CREATED" ||
    actionType === "SM_PRODUCT_UPDATED" ||
    actionType === "SM_PRODUCT_SOFT_DELETED" ||
    actionType === "SM_PRODUCT_RESTORED" ||
    actionType === "SM_SKU_ADDED" ||
    actionType === "SM_SKU_SOFT_DELETED" ||
    actionType === "SM_SKU_RESTORED"
  ) {
    return {
      category: "SM_CATALOG",
      label: "SM • Danh mục SP",
      cls: "bg-purple-50 text-purple-800",
    };
  }
  if (
    actionType === "SM_STOCK_IMPORT" ||
    actionType === "SM_STOCK_DISPOSE_DEFECTIVE" ||
    actionType === "SM_STOCK_STOCKTAKE"
  ) {
    return {
      category: "SM_STOCK",
      label: "SM • Phiếu kho",
      cls: "bg-emerald-50 text-emerald-800",
    };
  }
  if (
    actionType === "POS_CASH_COMPLETED" ||
    actionType === "POS_QR_CREATED" ||
    actionType === "POS_QR_WEBHOOK_COMPLETED"
  ) {
    return {
      category: "STAFF_POS",
      label: "Staff • POS",
      cls: "bg-amber-50 text-amber-800",
    };
  }
  if (actionType === "ONLINE_ORDER_REJECT_DEFECT") {
    return {
      category: "STAFF_REJECT",
      label: "Staff • Reject lỗi",
      cls: "bg-red-50 text-red-700",
    };
  }
  if (actionType === "ONLINE_ORDER_REFUNDED") {
    return {
      category: "STAFF_REFUND",
      label: "Staff • Hoàn tiền",
      cls: "bg-teal-50 text-teal-800",
    };
  }
  if (
    actionType === "ONLINE_ORDER_RETURN_RECEIVED" ||
    actionType === "ONLINE_ORDER_RETURN_INSPECTED"
  ) {
    return {
      category: "STAFF_RETURN",
      label: "Staff • Hàng hoàn",
      cls: "bg-orange-50 text-orange-800",
    };
  }
  if (actionType.startsWith("ADMIN_")) {
    return {
      category: "ADMIN_RBAC",
      label: "Admin • Tài khoản",
      cls: "bg-neutral-900 text-white",
    };
  }
  return {
    category: "STAFF_ONLINE",
    label: "Staff • Đơn Online",
    cls: "bg-[#E8F0FE] text-[#1967D2]",
  };
}

export function AdminAuditLogsView() {
  const { auditLogs, staffAccounts } = useStore();

  const [actorFilter, setActorFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>("ALL");
  const [customDate, setCustomDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [actionFilter, setActionFilter] = useState<ActionCategoryFilter>("ALL");
  const [onlyWithEvidence, setOnlyWithEvidence] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const actorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const acc of staffAccounts) {
      map.set(acc.id, `${acc.fullName} (${acc.role})`);
    }
    for (const log of auditLogs) {
      if (!map.has(log.actorId)) {
        map.set(log.actorId, `${log.actorName} (${log.actorRole})`);
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [auditLogs, staffAccounts]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const thisMonthIso = now.toISOString().slice(0, 7);
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    return auditLogs.filter((log) => {
      if (actorFilter !== "ALL" && log.actorId !== actorFilter) return false;

      const meta = classifyAction(log.actionType);
      if (actionFilter !== "ALL" && meta.category !== actionFilter) {
        return false;
      }

      if (onlyWithEvidence && !log.evidenceImageUrl) return false;

      if (dateFilter !== "ALL") {
        const d = new Date(log.timestamp);
        const isoDay = d.toISOString().slice(0, 10);
        const isoMonth = d.toISOString().slice(0, 7);
        if (dateFilter === "TODAY" && isoDay !== todayIso) return false;
        if (dateFilter === "THIS_MONTH" && isoMonth !== thisMonthIso) {
          return false;
        }
        if (dateFilter === "LAST_7_DAYS" && d.getTime() < sevenDaysAgoMs) {
          return false;
        }
        if (dateFilter === "CUSTOM" && isoDay !== customDate) return false;
      }

      if (!q) return true;
      return (
        log.targetId.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        (log.reason ?? "").toLowerCase().includes(q)
      );
    });
  }, [
    actionFilter,
    actorFilter,
    auditLogs,
    customDate,
    dateFilter,
    onlyWithEvidence,
    search,
  ]);

  return (
    <div className="space-y-4">
      {/* Bộ lọc 3 tiêu chí theo đặc tả: Nhân viên / Thời gian / Loại thao tác */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 shadow-[0_1px_2px_rgba(60,64,67,0.04)] space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* 1. Lọc theo Nhân viên */}
          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="rounded-xl border border-[#DADCE0] bg-[#F8F9FA] px-3 py-2 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          >
            <option value="ALL">Tất cả nhân sự</option>
            {actorOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* 2. Lọc theo Thời gian */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
            className="rounded-xl border border-[#DADCE0] bg-[#F8F9FA] px-3 py-2 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          >
            <option value="ALL">Mọi thời gian</option>
            <option value="TODAY">Hôm nay</option>
            <option value="LAST_7_DAYS">7 ngày qua</option>
            <option value="THIS_MONTH">Tháng này</option>
            <option value="CUSTOM">Chọn ngày cụ thể...</option>
          </select>

          {/* 3. Lọc theo Loại thao tác */}
          <select
            value={actionFilter}
            onChange={(e) =>
              setActionFilter(e.target.value as ActionCategoryFilter)
            }
            className="rounded-xl border border-[#DADCE0] bg-[#F8F9FA] px-3 py-2 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          >
            <option value="ALL">Tất cả loại thao tác</option>
            <option value="SM_CATALOG">SM: Thêm / Sửa / Xóa mềm SP</option>
            <option value="SM_STOCK">SM: Phiếu tăng / giảm tồn kho</option>
            <option value="STAFF_POS">Staff: Bán tại quầy (POS)</option>
            <option value="STAFF_ONLINE">Staff: Nhận / Giao đơn Online</option>
            <option value="STAFF_REJECT">Staff: Từ chối đơn lỗi (Reject)</option>
            <option value="STAFF_REFUND">Staff: Hoàn tiền (Ảnh chứng từ)</option>
            <option value="STAFF_RETURN">Staff: Hàng hoàn (Ảnh hiện trạng)</option>
            <option value="ADMIN_RBAC">Admin: Quản trị tài khoản</option>
          </select>

          {/* Tìm kiếm nhanh */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn, SKU, lý do..."
              className="w-full rounded-xl border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {dateFilter === "CUSTOM" && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="rounded-full border border-[#DADCE0] px-3 py-1 font-mono text-xs focus:border-[#1A73E8] focus:outline-none"
              />
            )}

            <button
              type="button"
              onClick={() => setOnlyWithEvidence((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer ${
                onlyWithEvidence
                  ? "bg-teal-100 text-teal-800 font-semibold"
                  : "border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4]"
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              <span>Chỉ hiện log có ảnh chứng từ / hàng hoàn</span>
            </button>
          </div>

          <span className="text-[11px] text-[#5F6368]">
            Hiển thị <strong>{filteredLogs.length}</strong> / {auditLogs.length}{" "}
            bản ghi
          </span>
        </div>
      </div>

      {/* Bảng Audit Logs */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        {filteredLogs.length === 0 ? (
          <div className="py-16 text-center space-y-1.5">
            <FileText className="mx-auto h-6 w-6 text-[#9AA0A6]" />
            <p className="text-xs text-[#5F6368]">
              Không có bản ghi nhật ký phù hợp bộ lọc.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Nhân sự</th>
                  <th className="py-3.5 px-4">Loại thao tác</th>
                  <th className="py-3.5 px-4">Đối tượng</th>
                  <th className="py-3.5 px-4">Nội dung & Lý do</th>
                  <th className="py-3.5 px-4 text-right">Đối soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1]">
                {filteredLogs.map((log) => {
                  const meta = classifyAction(log.actionType);
                  return (
                    <tr key={log.id} className="hover:bg-[#F8F9FA]">
                      <td className="py-3 px-4 whitespace-nowrap text-[#5F6368]">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-[#202124]">
                          {log.actorName}
                        </p>
                        <p className="text-[10.5px] text-[#80868B]">
                          {log.actorRole}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.cls}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#202124] whitespace-nowrap">
                        {log.targetId}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="text-[#202124] truncate">{log.summary}</p>
                        {log.reason && (
                          <p className="text-[11px] text-[#5F6368] truncate">
                            Lý do: {log.reason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                            log.evidenceImageUrl
                              ? "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
                              : "border-[#DADCE0] bg-white text-[#1A73E8] hover:bg-[#E8F0FE]"
                          }`}
                        >
                          {log.evidenceImageUrl ? (
                            <>
                              <ImageIcon className="h-3 w-3" />
                              <span>Xem ảnh</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3 w-3" />
                              <span>Chi tiết</span>
                            </>
                          )}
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

      {/* MODAL CHI TIẾT AUDIT LOG & ẢNH CHỨNG TỪ */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSelectedLog(null)}
          />
          <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E8EAED] bg-white p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#202124]">
                  {selectedLog.targetId}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    classifyAction(selectedLog.actionType).cls
                  }`}
                >
                  {classifyAction(selectedLog.actionType).label}
                </span>
              </div>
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
                <p className="text-[#80868B]">Nhân sự thực hiện</p>
                <p className="font-medium text-[#202124] mt-0.5">
                  {selectedLog.actorName} ({selectedLog.actorRole})
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#202124]">Chi tiết thao tác</p>
              <p className="text-[#3C4043] leading-relaxed">
                {selectedLog.summary}
              </p>
              {selectedLog.reason && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-950">
                  <strong>Lý do ghi nhận:</strong> {selectedLog.reason}
                </div>
              )}
            </div>

            {selectedLog.evidenceImageUrl && (
              <div className="space-y-2">
                <p className="font-semibold text-[#202124]">
                  {selectedLog.evidenceLabel ?? "Ảnh chứng từ đối soát"}
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedLog.evidenceImageUrl}
                  alt={selectedLog.evidenceLabel ?? "Ảnh chứng từ"}
                  className="max-h-80 w-auto mx-auto rounded-2xl border border-[#E8EAED] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
