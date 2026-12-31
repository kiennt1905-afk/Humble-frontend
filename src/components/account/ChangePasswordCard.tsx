"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import {
  changePasswordApi,
  sendOtpApi,
  verifyOtpApi,
} from "@/lib/api/authApi";

interface ChangePasswordCardProps {
  defaultEmail: string;
  isGoogleAccount?: boolean;
  onPasswordChanged: () => void;
}

export function ChangePasswordCard({
  defaultEmail,
  isGoogleAccount = false,
  onPasswordChanged,
}: ChangePasswordCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const email = emailInput ?? defaultEmail;
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  if (isGoogleAccount) {
    return null;
  }

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg("Vui lòng nhập email tài khoản để nhận mã OTP.");
      return;
    }
    setSendingOtp(true);
    try {
      await sendOtpApi({ email: email.trim() });
      setOtpSent(true);
      setOtpVerified(false);
      setOtpCooldown(60);
      setInfoMsg(
        `Đã gửi mã OTP 6 số tới ${email.trim()}. Vui lòng kiểm tra hộp thư (hoặc Thư rác).`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gửi mã OTP thất bại."
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !otp.trim()) {
      setErrorMsg("Vui lòng nhập Email và mã OTP 6 số.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await verifyOtpApi({ email: email.trim(), otp: otp.trim() });
      setOtpVerified(true);
      setInfoMsg("Đã xác thực Email OTP. Bạn có thể đổi mật khẩu ngay.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Mã OTP không đúng hoặc đã hết hạn."
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!otpVerified) {
      setErrorMsg("Vui lòng xác thực mã OTP qua email trước khi đổi mật khẩu.");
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
      await changePasswordApi({
        currentPassword,
        newPassword,
      });
      onPasswordChanged();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đổi mật khẩu thất bại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 sm:p-7 space-y-4">
      <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3.5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-[#141413] stroke-[1.6]" />
          <h2 className="font-display text-base font-medium tracking-[0.08em] uppercase text-[#141413]">
            ĐỔI MẬT KHẨU
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setExpanded((prev) => !prev);
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className="text-xs font-medium text-[#141413] underline underline-offset-4 hover:opacity-70 cursor-pointer"
        >
          {expanded ? "Đóng" : "Thay đổi"}
        </button>
      </div>

      {!expanded ? (
        <p className="text-xs text-neutral-500 leading-relaxed">
          Bảo vệ tài khoản bằng mật khẩu mạnh. Cần xác thực mã OTP qua email trước khi đổi mật khẩu.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="space-y-2 border-b border-[#E6E4DF] pb-4">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-medium tracking-[0.12em] uppercase text-neutral-700">
                XÁC THỰC OTP EMAIL *
              </label>
              {otpVerified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Đã xác thực
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setOtpVerified(false);
                }}
                placeholder="Email tài khoản"
                className="flex-1 border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingOtp || otpCooldown > 0}
                onClick={handleSendOtp}
                className="font-display shrink-0 border border-[#141413] bg-white px-3 py-2 text-[11px] font-medium tracking-[0.1em] uppercase text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {sendingOtp
                  ? "GỬI..."
                  : otpCooldown > 0
                    ? `${otpCooldown}S`
                    : otpSent
                      ? "GỬI LẠI"
                      : "GỬI OTP"}
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Nhập mã OTP 6 số"
                className="flex-1 border border-[#D5D2CA] bg-white px-3 py-2 text-xs tracking-[0.16em] text-[#141413] focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={verifyingOtp || otp.length < 6 || otpVerified}
                onClick={handleVerifyOtp}
                className="font-display shrink-0 bg-[#141413] px-3 py-2 text-[11px] font-medium tracking-[0.1em] uppercase text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {verifyingOtp
                  ? "KIỂM TRA..."
                  : otpVerified
                    ? "ĐÃ XÁC THỰC"
                    : "XÁC THỰC"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
              MẬT KHẨU HIỆN TẠI *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại"
              className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
              MẬT KHẨU MỚI *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
              XÁC NHẬN MẬT KHẨU MỚI *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !otpVerified}
            className="font-display w-full bg-[#141413] py-3 px-4 text-xs tracking-[0.16em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? "ĐANG ĐỔI MẬT KHẨU..." : "CẬP NHẬT MẬT KHẨU"}
          </button>
        </form>
      )}
    </div>
  );
}
