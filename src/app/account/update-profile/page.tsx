"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  getProfileStatusApi,
  ProfileStatusResponse,
  sendOtpApi,
  updateUserProfileApi,
  verifyOtpApi,
} from "@/lib/api/authApi";

function UpdateProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/account";

  const { hydrated, currentUser, updateCustomerProfile, showToast } = useStore();

  const [statusLoading, setStatusLoading] = useState(true);
  const [profileStatus, setProfileStatus] =
    useState<ProfileStatusResponse | null>(null);

  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const defaultAddress = currentUser?.savedAddress
    ? [
        currentUser.savedAddress.streetAddress,
        currentUser.savedAddress.ward,
        currentUser.savedAddress.district,
        currentUser.savedAddress.city,
      ]
        .map((s) => s?.trim())
        .filter(Boolean)
        .join(", ")
    : "";

  const email = emailInput ?? currentUser?.email ?? "";
  const phone = phoneInput ?? currentUser?.phone ?? "";
  const address = addressInput ?? defaultAddress;

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login");
    }
  }, [hydrated, currentUser, router]);

  useEffect(() => {
    if (!hydrated || !currentUser) return;
    const controller = new AbortController();
    getProfileStatusApi(controller.signal)
      .then((res) => {
        setProfileStatus(res);
      })
      .catch(() => {
        // Fallback nếu không kết nối được BE
        setProfileStatus({
          isComplete: Boolean(currentUser.phone && currentUser.savedAddress),
          hasFullName: Boolean(currentUser.fullName),
          hasPhone: Boolean(currentUser.phone),
          hasAddress: Boolean(currentUser.savedAddress),
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatusLoading(false);
      });
    return () => controller.abort();
  }, [hydrated, currentUser]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg("Vui lòng nhập email tài khoản của bạn để nhận mã OTP.");
      return;
    }
    setSendingOtp(true);
    try {
      await sendOtpApi({ email: email.trim() });
      setOtpSent(true);
      setOtpVerified(false);
      setOtpCooldown(60);
      setInfoMsg(
        `Đã gửi mã OTP 6 số tới ${email.trim()}. Vui lòng kiểm tra hộp thư đến (hoặc Thư rác).`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không thể gửi mã OTP."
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
      setInfoMsg("Xác thực Email OTP thành công. Bạn có thể lưu số điện thoại và địa chỉ ngay.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Mã OTP chưa đúng hoặc đã hết hạn."
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!phone.trim() || !address.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ Số điện thoại và Địa chỉ nhận hàng.");
      return;
    }

    if (!otpVerified) {
      setErrorMsg(
        "Hệ thống yêu cầu xác thực mã OTP qua email trước khi lưu số điện thoại và địa chỉ."
      );
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateUserProfileApi({
        phone: phone.trim(),
        address: address.trim(),
      });

      const resolvedName =
        updated.fullName?.trim() || currentUser?.fullName || "Khách hàng";
      const resolvedEmail =
        updated.email?.trim() || email.trim() || currentUser?.email || "";
      const resolvedPhone = updated.phone?.trim() || phone.trim();
      const resolvedAddress = updated.address?.trim() || address.trim();

      updateCustomerProfile({
        fullName: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        savedAddress: {
          fullName: resolvedName,
          phone: resolvedPhone,
          streetAddress: resolvedAddress,
          ward: "",
          district: "",
          city: "",
        },
      });

      showToast("Đã cập nhật số điện thoại và địa chỉ nhận hàng.");
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/account";
      router.replace(safeNext);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Cập nhật thông tin thất bại. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!hydrated || !currentUser) {
    return (
      <div className="py-20 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
        ĐANG TẢI THÔNG TIN TÀI KHOẢN...
      </div>
    );
  }

  const missingPhone = profileStatus ? !profileStatus.hasPhone : !currentUser.phone;
  const missingAddress = profileStatus
    ? !profileStatus.hasAddress
    : !currentUser.savedAddress;

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="mb-7 border-b border-[#E6E4DF] pb-5">
        <p className="text-[11px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
          HOÀN THIỆN HỒ SƠ KHÁCH HÀNG
        </p>
        <h1 className="font-display mt-1.5 text-2xl sm:text-3xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          CẬP NHẬT SỐ ĐIỆN THOẠI &amp; ĐỊA CHỈ
        </h1>
        <p className="mt-2 text-xs text-neutral-600 leading-relaxed">
          {currentUser.authProvider === "google"
            ? "Tài khoản đăng nhập bằng Google cần bổ sung Số điện thoại và Địa chỉ nhận hàng để thuận tiện đặt hàng và giao nhận."
            : "Vui lòng cập nhật đầy đủ Số điện thoại và Địa chỉ nhận hàng để tiếp tục mua sắm."}
        </p>
      </div>

      {!statusLoading && (missingPhone || missingAddress) && (
        <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold">Thông tin còn thiếu trên hệ thống:</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {missingPhone && <li>Chưa có Số điện thoại liên hệ</li>}
              {missingAddress && <li>Chưa có Địa chỉ nhận hàng</li>}
            </ul>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="mb-5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{infoMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 border border-[#E6E4DF] bg-[#FAF9F7] p-6 sm:p-7"
      >
        {/* Bước 1: Xác thực OTP Email */}
        <div className="space-y-3 border-b border-[#E6E4DF] pb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#141413]">
              <Mail className="h-4 w-4" />
              <span>BƯỚC 1: XÁC THỰC EMAIL OTP</span>
            </div>
            {otpVerified && (
              <span className="inline-flex items-center gap-1 border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                <ShieldCheck className="h-3 w-3" />
                Đã xác thực
              </span>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1.5 text-neutral-700">
              EMAIL TÀI KHOẢN *
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setOtpVerified(false);
                }}
                placeholder="Nhập đúng email đăng nhập của bạn (VD: example@gmail.com)"
                className="flex-1 border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingOtp || otpCooldown > 0}
                onClick={handleSendOtp}
                className="font-display shrink-0 border border-[#141413] bg-white px-3.5 py-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {sendingOtp
                  ? "ĐANG GỬI..."
                  : otpCooldown > 0
                    ? `GỬI LẠI (${otpCooldown}S)`
                    : otpSent
                      ? "GỬI LẠI OTP"
                      : "GỬI MÃ OTP"}
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="Nhập mã OTP 6 số trong email"
              className="flex-1 border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs tracking-[0.2em] focus:border-[#141413] focus:outline-none"
            />
            <button
              type="button"
              disabled={verifyingOtp || otp.length < 6 || otpVerified}
              onClick={handleVerifyOtp}
              className="font-display shrink-0 bg-[#141413] px-4 py-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {verifyingOtp
                ? "ĐANG KIỂM TRA..."
                : otpVerified
                  ? "ĐÃ XÁC THỰC"
                  : "XÁC THỰC OTP"}
            </button>
          </div>
        </div>

        {/* Bước 2: Nhập Số điện thoại & Địa chỉ */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#141413]">
            <Phone className="h-4 w-4" />
            <span>BƯỚC 2: THÔNG TIN LIÊN HỆ &amp; GIAO HÀNG</span>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1.5 text-neutral-700">
              SỐ ĐIỆN THOẠI *
            </label>
            <input
              type="tel"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="VD: 0901234567"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1.5 text-neutral-700">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                ĐỊA CHỈ NHẬN HÀNG *
              </span>
            </label>
            <textarea
              rows={3}
              required
              value={address}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="VD: 123 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh"
              className="w-full border border-[#D5D2CA] bg-white px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={submitting || !otpVerified}
            className="font-display flex-1 inline-flex items-center justify-center gap-2 bg-[#141413] py-3.5 px-5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>
              {submitting ? "ĐANG LƯU THÔNG TIN..." : "LƯU THÔNG TIN"}
            </span>
          </button>

          {!missingPhone && !missingAddress && (
            <Link
              href="/account"
              className="font-display inline-flex items-center justify-center border border-[#D5D2CA] bg-white py-3.5 px-4 text-xs tracking-[0.14em] text-neutral-700 uppercase hover:border-[#141413]"
            >
              QUAY LẠI
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}

export default function UpdateProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG TẢI TRANG CẬP NHẬT HỒ SƠ...
        </div>
      }
    >
      <UpdateProfileContent />
    </Suspense>
  );
}
