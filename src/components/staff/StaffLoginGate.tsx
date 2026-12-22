"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldCheck, Store } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { DEMO_STAFF_ACCOUNTS } from "@/data/demoStaff";

interface StaffLoginGateProps {
  onLogin: (email: string, password: string) => { ok: boolean; message?: string };
}

export function StaffLoginGate({ onLogin }: StaffLoginGateProps) {
  const [email, setEmail] = useState("staff@humble.vn");
  const [password, setPassword] = useState("123");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = onLogin(email, password);
    if (!res.ok) {
      setError(res.message ?? "Đăng nhập không thành công.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] flex flex-col justify-between px-4 py-8">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase text-neutral-600 hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Về trang mua sắm khách hàng</span>
        </Link>
        <span className="text-[11px] font-mono tracking-[0.16em] text-neutral-400 uppercase">
          INTERNAL OPERATIONS • STAFF PORTAL
        </span>
      </div>

      <div className="mx-auto w-full max-w-md border border-[#141413] bg-white p-7 sm:p-9 shadow-[0_20px_50px_-12px_rgba(20,20,19,0.14)] space-y-6">
        <div className="space-y-3 border-b border-[#E6E4DF] pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.logos.black}
            alt={brandConfig.name}
            className="h-5 w-auto object-contain"
          />
          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 bg-[#141413] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.16em] text-white uppercase">
              <Store className="h-3 w-3" />
              ROLE: STAFF (S)
            </span>
          </div>
          <h1 className="font-display text-2xl font-medium tracking-[0.04em] uppercase text-[#141413]">
            ĐĂNG NHẬP CA TRỰC NHÂN VIÊN
          </h1>
          <p className="text-xs leading-relaxed text-neutral-600">
            Hệ thống vận hành tách bạch 2 quy trình: <strong>Luồng 1 — Bán hàng tại quầy (POS)</strong> và <strong>Luồng 2 — Xử lý đóng gói & vận chuyển đơn Online</strong>.
          </p>
        </div>

        {error && (
          <div className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-neutral-700 mb-1.5">
              EMAIL NHÂN VIÊN
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@humble.vn"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-neutral-700 mb-1.5">
              MẬT KHẨU CA TRỰC
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            <span>VÀO GIAO DIỆN VẬN HÀNH STAFF</span>
          </button>
        </form>

        <div className="border-t border-[#E6E4DF] pt-4 space-y-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-neutral-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>Bấm để đăng nhập ngay 1 chạm (Không cần gõ)</span>
          </p>
          <div className="grid grid-cols-1 gap-2">
            {DEMO_STAFF_ACCOUNTS.filter((acc) => acc.role === "STAFF").map(
              (acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setError(null);
                  const res = onLogin(acc.email, acc.password);
                  if (!res.ok) {
                    setError(res.message ?? "Đăng nhập không thành công.");
                  }
                }}
                className="flex items-center justify-between border border-[#141413] bg-[#FAF9F7] px-3.5 py-2.5 text-left text-xs hover:bg-[#141413] hover:text-white group transition-colors cursor-pointer"
              >
                <div>
                  <p className="font-semibold">
                    {acc.fullName} ({acc.code} — {acc.role})
                  </p>
                  <p className="font-mono text-[11px] text-neutral-500 group-hover:text-neutral-300">
                    {acc.email}
                  </p>
                </div>
                <span className="text-[10px] font-semibold tracking-[0.12em] uppercase underline">
                  Vào ngay →
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-neutral-400">
        © 2026 {brandConfig.name} — POS & Fulfillment System
      </p>
    </div>
  );
}
