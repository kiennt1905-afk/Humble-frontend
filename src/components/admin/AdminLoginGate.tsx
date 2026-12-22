"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Shield, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { DEMO_STAFF_ACCOUNTS } from "@/data/demoStaff";
import { SafeStaffUser } from "@/types/store";

interface AdminLoginGateProps {
  currentStaff: SafeStaffUser | null;
  onLogin: (
    email: string,
    password: string
  ) => { ok: boolean; message?: string };
  onLogout: () => void;
}

export function AdminLoginGate({
  currentStaff,
  onLogin,
  onLogout,
}: AdminLoginGateProps) {
  const [email, setEmail] = useState("admin@humble.vn");
  const [password, setPassword] = useState("123");
  const [error, setError] = useState<string | null>(null);

  const adminAccounts = DEMO_STAFF_ACCOUNTS.filter((a) => a.role === "ADMIN");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = onLogin(email, password);
    if (!res.ok) {
      setError(res.message ?? "Đăng nhập không thành công.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-between px-4 py-8">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#5F6368] hover:text-[#202124]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Về trang mua sắm</span>
        </Link>
        <span className="text-[11px] font-mono tracking-[0.14em] text-[#80868B] uppercase">
          ADMINISTRATION PORTAL
        </span>
      </div>

      <div className="mx-auto w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-7 sm:p-8 shadow-[0_12px_40px_rgba(60,64,67,0.08)] space-y-6">
        <div className="space-y-2.5 border-b border-[#ECEEF1] pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.logos.black}
            alt={brandConfig.name}
            className="h-4 w-auto object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202124] px-3 py-1 text-[11px] font-semibold text-white">
            <Shield className="h-3.5 w-3.5" />
            Role: Admin (Ad)
          </span>
          <h1 className="text-xl font-semibold text-[#202124]">
            Đăng nhập Quản trị viên
          </h1>
        </div>

        {currentStaff && currentStaff.role !== "ADMIN" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
            <p>
              Bạn đang đăng nhập tài khoản{" "}
              <strong>
                {currentStaff.fullName} ({currentStaff.role})
              </strong>
              , không có quyền truy cập cổng Admin.
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={currentStaff.role === "SM" ? "/storage" : "/staff"}
                className="rounded-full bg-[#202124] px-3 py-1 text-[11px] font-medium text-white"
              >
                Về trang của bạn
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-amber-400 px-3 py-1 text-[11px] font-medium text-amber-900 cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Email quản trị
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DADCE0] px-3.5 py-2.5 focus:border-[#202124] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DADCE0] px-3.5 py-2.5 focus:border-[#202124] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#202124] py-3 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            <span>Vào giao diện Admin</span>
          </button>
        </form>

        <div className="border-t border-[#ECEEF1] pt-4 space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5F6368]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Đăng nhập nhanh (1 click)</span>
          </p>
          {adminAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => {
                setError(null);
                const res = onLogin(acc.email, acc.password);
                if (!res.ok) setError(res.message ?? "Đăng nhập thất bại.");
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] px-3.5 py-2.5 text-left text-xs hover:border-[#202124] hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <div>
                <p className="font-semibold text-[#202124]">
                  {acc.fullName} ({acc.code} • ADMIN)
                </p>
                <p className="font-mono text-[11px] text-[#5F6368]">
                  {acc.email}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#202124]">
                Vào ngay →
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-center text-[11px] text-[#80868B]">
        © 2026 {brandConfig.name} — Governance & Audit Control
      </p>
    </div>
  );
}
