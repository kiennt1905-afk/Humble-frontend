"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { resetPasswordApi } from "@/lib/api/authApi";
import { useStore } from "@/context/StoreContext";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") ?? "";
  const { logout } = useStore();

  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!token.trim()) {
      setErrorMsg("Thiếu mã token đặt lại mật khẩu. Vui lòng mở lại liên kết từ email.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Xác nhận mật khẩu mới chưa khớp.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordApi({
        token: token.trim(),
        newPassword,
      });
      logout();
      setSuccessMsg(
        res.message || "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới."
      );
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đặt lại mật khẩu thất bại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="text-center mb-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brandConfig.logos.black}
          alt={brandConfig.name}
          className="mx-auto h-5 w-auto object-contain mb-4"
        />
        <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          ĐẶT LẠI MẬT KHẨU
        </h1>
        <p className="mt-2 text-xs text-neutral-500">
          Nhập mật khẩu mới cho tài khoản của bạn.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {successMsg ? (
        <div className="border border-emerald-200 bg-emerald-50 p-6 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <p className="text-xs text-emerald-800 leading-relaxed">{successMsg}</p>
          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="font-display inline-flex items-center justify-center gap-2 bg-[#141413] px-6 py-3 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <span>ĐẾN TRANG ĐĂNG NHẬP</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 border border-[#E6E4DF] bg-[#FAF9F7] p-6">
          {!tokenFromUrl && (
            <div>
              <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
                TOKEN ĐẶT LẠI MẬT KHẨU
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Dán token từ đường dẫn trong email..."
                className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              MẬT KHẨU MỚI
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              XÁC NHẬN MẬT KHẨU MỚI
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            <span>{submitting ? "ĐANG CẬP NHẬT..." : "XÁC NHẬN ĐỔI MẬT KHẨU"}</span>
          </button>

          <div className="pt-2 text-center">
            <Link
              href="/login"
              className="text-xs text-neutral-500 underline underline-offset-4 hover:text-[#141413]"
            >
              Quay lại trang đăng nhập
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG TẢI TRANG ĐẶT LẠI MẬT KHẨU...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
