"use client";

import React, { useMemo, useState } from "react";
import {
  KeyRound,
  Lock,
  Search,
  Unlock,
  UserPlus,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { SafeStaffUser, StaffRole } from "@/types/store";

export function AdminAccountsView() {
  const {
    currentStaff,
    staffAccounts,
    adminCreateAccount,
    adminUpdateAccountRole,
    adminResetPassword,
    adminToggleAccountLock,
    showToast,
  } = useStore();

  const [roleFilter, setRoleFilter] = useState<"ALL" | StaffRole>("ALL");
  const [search, setSearch] = useState("");

  // Modal tạo tài khoản mới
  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"STAFF" | "SM">("STAFF");
  const [password, setPassword] = useState("123456");

  // Modal cấp lại mật khẩu
  const [resetTarget, setResetTarget] = useState<SafeStaffUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Modal khóa / mở khóa tài khoản
  const [lockTarget, setLockTarget] = useState<SafeStaffUser | null>(null);
  const [lockReason, setLockReason] = useState("");

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffAccounts.filter((acc) => {
      if (roleFilter !== "ALL" && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.fullName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.code.toLowerCase().includes(q) ||
        acc.phone.toLowerCase().includes(q)
      );
    });
  }, [roleFilter, search, staffAccounts]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminCreateAccount({
      fullName,
      code,
      email,
      phone,
      role,
      password,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setCreateOpen(false);
    setFullName("");
    setCode("");
    setEmail("");
    setPhone("");
    setPassword("123456");
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    const res = adminResetPassword(resetTarget.id, newPassword);
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setResetTarget(null);
    setNewPassword("");
  };

  const handleConfirmToggleLock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockTarget) return;
    const res = adminToggleAccountLock(lockTarget.id, lockReason);
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setLockTarget(null);
    setLockReason("");
  };

  return (
    <div className="space-y-4">
      {/* Thanh lọc + tìm kiếm + nút Tạo tài khoản mới */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: `Tất cả (${staffAccounts.length})` },
              {
                id: "STAFF",
                label: `Staff (${staffAccounts.filter((a) => a.role === "STAFF").length})`,
              },
              {
                id: "SM",
                label: `Storage Manager (${staffAccounts.filter((a) => a.role === "SM").length})`,
              },
              {
                id: "ADMIN",
                label: `Admin (${staffAccounts.filter((a) => a.role === "ADMIN").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium cursor-pointer ${
                roleFilter === tab.id
                  ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                  : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, email, mã NV..."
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

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tạo tài khoản</span>
          </button>
        </div>
      </div>

      {/* Bảng tài khoản nội bộ */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#ECEEF1] bg-[#F8F9FA] text-[11px] font-semibold text-[#5F6368] uppercase tracking-wider">
                <th className="py-3.5 px-4">Mã NV</th>
                <th className="py-3.5 px-4">Nhân sự</th>
                <th className="py-3.5 px-4">Email / SĐT</th>
                <th className="py-3.5 px-4">Phân quyền (RBAC)</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF1]">
              {filteredAccounts.map((acc) => {
                const isSelf = currentStaff?.id === acc.id;
                const isAdminAcc = acc.role === "ADMIN";
                return (
                  <tr
                    key={acc.id}
                    className={!acc.active ? "bg-red-50/30" : "hover:bg-[#F8F9FA]"}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-[#202124] whitespace-nowrap">
                      {acc.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#202124]">
                      {acc.fullName}
                      {isSelf && (
                        <span className="ml-2 rounded-full bg-[#F1F3F4] px-2 py-0.5 text-[10px] font-medium text-[#5F6368]">
                          Bạn
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#5F6368]">
                      <p className="font-mono text-[11.5px] text-[#202124]">
                        {acc.email}
                      </p>
                      <p className="text-[11px]">{acc.phone}</p>
                    </td>
                    <td className="py-3 px-4">
                      {isAdminAcc ? (
                        <span className="rounded-full bg-[#202124] px-3 py-1 text-[10.5px] font-semibold text-white">
                          ADMIN
                        </span>
                      ) : (
                        <select
                          value={acc.role}
                          onChange={(e) => {
                            const nextRole = e.target.value as "STAFF" | "SM";
                            const res = adminUpdateAccountRole(
                              acc.id,
                              nextRole
                            );
                            if (!res.ok && res.message) showToast(res.message);
                          }}
                          className="rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-medium text-[#202124] focus:border-[#1A73E8] focus:outline-none cursor-pointer"
                        >
                          <option value="STAFF">Staff (Bán hàng)</option>
                          <option value="SM">Storage Manager (Kho)</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {acc.active ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Đang hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-red-700">
                          <Lock className="h-3 w-3" />
                          Đã khóa
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(acc);
                            setNewPassword("");
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          <span>Cấp lại MK</span>
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => {
                              setLockTarget(acc);
                              setLockReason("");
                            }}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer ${
                              acc.active
                                ? "border-red-200 bg-white text-red-700 hover:bg-red-50"
                                : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            }`}
                          >
                            {acc.active ? (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>Khóa</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3 w-3" />
                                <span>Mở khóa</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO TÀI KHOẢN MỚI */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setCreateOpen(false)}
          />
          <form
            onSubmit={handleCreateSubmit}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Tạo tài khoản nhân sự mới
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Mã nhân viên *
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="NV-S03 hoặc SM-02"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono uppercase focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Email đăng nhập *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nhanvien@humble.vn"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909xxxxxx"
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Phân quyền *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "STAFF" | "SM")}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                >
                  <option value="STAFF">Staff (POS & Đơn Online)</option>
                  <option value="SM">Storage Manager (Quản lý kho)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Mật khẩu khởi tạo *
              </label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                Tạo tài khoản
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CẤP LẠI MẬT KHẨU */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setResetTarget(null)}
          />
          <form
            onSubmit={handleResetPasswordSubmit}
            className="relative z-10 w-full max-w-sm rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Cấp lại mật khẩu
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[#5F6368]">
              Tài khoản:{" "}
              <strong className="text-[#202124]">
                {resetTarget.fullName} ({resetTarget.email})
              </strong>
            </p>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Mật khẩu mới *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới..."
                  className="flex-1 rounded-xl border border-[#DADCE0] px-3 py-2 font-mono focus:border-[#1A73E8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNewPassword(
                      `HN${Math.floor(1000 + Math.random() * 9000)}`
                    )
                  }
                  className="rounded-xl border border-[#DADCE0] px-3 py-2 text-[11px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
                >
                  Tạo nhanh
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={newPassword.trim().length < 3}
                className="rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] disabled:bg-[#DADCE0] cursor-pointer"
              >
                Xác nhận
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL KHÓA / MỞ KHÓA TÀI KHOẢN */}
      {lockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setLockTarget(null)}
          />
          <form
            onSubmit={handleConfirmToggleLock}
            className="relative z-10 w-full max-w-sm rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                {lockTarget.active ? "Khóa tài khoản" : "Mở khóa tài khoản"}
              </h3>
              <button
                type="button"
                onClick={() => setLockTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[#5F6368]">
              {lockTarget.active
                ? `Khóa tài khoản ${lockTarget.fullName} (${lockTarget.code}) sẽ chặn ngay quyền đăng nhập vào hệ thống.`
                : `Khôi phục quyền đăng nhập cho ${lockTarget.fullName} (${lockTarget.code}).`}
            </p>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Lý do (Lưu Audit Log)
              </label>
              <input
                type="text"
                value={lockReason}
                onChange={(e) => setLockReason(e.target.value)}
                placeholder="VD: Nhân sự nghỉ việc / điều chuyển ca..."
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLockTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className={`rounded-full px-5 py-2 font-semibold text-white cursor-pointer ${
                  lockTarget.active
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#188038] hover:bg-[#137333]"
                }`}
              >
                {lockTarget.active ? "Khóa tài khoản" : "Mở khóa"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
