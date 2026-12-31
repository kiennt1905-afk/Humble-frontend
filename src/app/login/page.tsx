"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { brandConfig } from "@/config/brand";
import {
  forgotPasswordApi,
  getAuthSessionApi,
  getProfileStatusApi,
  loginApi,
  registerApi,
  sendOtpApi,
  startGoogleLogin,
  verifyOtpApi,
} from "@/lib/api/authApi";

function GoogleColorIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.4l3.2 2.4C7.7 7.5 9.7 5.9 12 5.9c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-3.8 0-5.1-2.5-5.4-3.7l-3.2 2.5c1.6 3 4.8 4.9 8.6 4.9z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1.1 2.4-2 3l2.9 2.4c1.7-1.6 2.8-4.1 2.8-7.7z"
      />
    </svg>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";

  const {
    hydrated,
    currentUser,
    cart,
    login,
    loginFromApi,
    staffLogin,
    staffLoginFromApi,
    register,
  } = useStore();

  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regOtp, setRegOtp] = useState("");
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtpVerified, setRegOtpVerified] = useState(false);
  const [regOtpCooldown, setRegOtpCooldown] = useState(0);
  const [sendingRegOtp, setSendingRegOtp] = useState(false);
  const [verifyingRegOtp, setVerifyingRegOtp] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [registerSubmitting, setRegisterSubmitting] = useState(false);

  useEffect(() => {
    if (regOtpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setRegOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [regOtpCooldown]);

  const guestItemCount = !currentUser
    ? cart.reduce((sum, i) => sum + i.quantity, 0)
    : 0;

  // Form đăng nhập: gọi POST /api/v1/auth/login ({ email, password }), hỗ trợ fallback tài khoản demo nội bộ
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoginSubmitting(true);

    try {
      const apiRes = await loginApi({
        email: loginEmail,
        password: loginPassword,
      });
      const session = await getAuthSessionApi();
      const role = session.role ?? "CUSTOMER";

      if (role === "ADMIN") {
        staffLoginFromApi({
          email: loginEmail,
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "ADMIN",
        });
        router.push("/admin");
        return;
      }

      if (role === "STORAGE_MANAGER") {
        staffLoginFromApi({
          email: loginEmail,
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "SM",
        });
        router.push("/storage");
        return;
      }

      if (role === "STAFF") {
        staffLoginFromApi({
          email: loginEmail,
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "STAFF",
        });
        router.push("/staff");
        return;
      }

      loginFromApi({
        email: loginEmail,
        fullName: session.fullName ?? undefined,
        userId: session.userId ?? undefined,
        deviceId: apiRes.deviceId,
      });

      try {
        const profileStatus = await getProfileStatusApi();
        if (!profileStatus.hasPhone || !profileStatus.hasAddress) {
          router.push(
            `/account/update-profile?next=${encodeURIComponent(redirectTo)}`
          );
          return;
        }
      } catch {
        // Bỏ qua nếu không kiểm tra được profile-status
      }

      router.push(redirectTo);
      return;
    } catch (apiErr: unknown) {
      // Fallback sang tài khoản demo nội bộ (Staff / SM / Admin / Customer mẫu)
      const staffRes = staffLogin(loginEmail, loginPassword);
      if (staffRes.ok) {
        if (staffRes.role === "ADMIN") {
          router.push("/admin");
        } else if (staffRes.role === "SM") {
          router.push("/storage");
        } else {
          router.push("/staff");
        }
        return;
      }

      if (staffRes.message?.includes("đã bị khóa")) {
        setErrorMsg(staffRes.message);
        return;
      }

      const custRes = login(loginEmail, loginPassword);
      if (custRes.ok) {
        router.push(redirectTo);
        return;
      }

      setErrorMsg(
        apiErr instanceof Error
          ? apiErr.message
          : "Email hoặc mật khẩu chưa chính xác."
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    startGoogleLogin(searchParams.get("redirect") || undefined);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!forgotEmail.trim()) {
      setErrorMsg("Vui lòng nhập email tài khoản của bạn.");
      return;
    }
    setForgotSubmitting(true);
    try {
      const res = await forgotPasswordApi({ email: forgotEmail.trim() });
      setInfoMsg(
        res.message ||
          "Đã gửi liên kết đặt lại mật khẩu vào email của bạn (có hiệu lực 15 phút). Vui lòng kiểm tra cả mục Thư rác."
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Không thể gửi yêu cầu đặt lại mật khẩu."
      );
    } finally {
      setForgotSubmitting(false);
    }
  };

  const handleSendRegOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!regEmail.trim()) {
      setErrorMsg("Vui lòng nhập Email trước khi gửi mã OTP.");
      return;
    }
    setSendingRegOtp(true);
    try {
      await sendOtpApi({ email: regEmail.trim() });
      setRegOtpSent(true);
      setRegOtpVerified(false);
      setRegOtpCooldown(60);
      setInfoMsg(
        `Đã gửi mã OTP 6 số tới ${regEmail.trim()}. Vui lòng kiểm tra hộp thư đến (hoặc Thư rác).`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gửi mã OTP thất bại."
      );
    } finally {
      setSendingRegOtp(false);
    }
  };

  const handleVerifyRegOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!regEmail.trim() || !regOtp.trim()) {
      setErrorMsg("Vui lòng nhập Email và mã OTP 6 số.");
      return;
    }
    setVerifyingRegOtp(true);
    try {
      await verifyOtpApi({ email: regEmail.trim(), otp: regOtp.trim() });
      setRegOtpVerified(true);
      setInfoMsg("Xác thực Email OTP thành công. Bạn có thể bấm tạo tài khoản.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Mã OTP không hợp lệ hoặc đã hết hạn."
      );
    } finally {
      setVerifyingRegOtp(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (
      !fullName.trim() ||
      !regEmail.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !regPassword.trim()
    ) {
      setErrorMsg(
        "Vui lòng điền đầy đủ Họ tên, Email, Số điện thoại, Địa chỉ và Mật khẩu."
      );
      return;
    }
    if (!regOtpVerified) {
      setErrorMsg("Vui lòng gửi và xác thực mã OTP qua email trước khi đăng ký.");
      return;
    }

    setRegisterSubmitting(true);
    try {
      await registerApi({
        email: regEmail,
        password: regPassword,
        fullName,
        phone,
        address,
      });

      const res = register({
        fullName,
        email: regEmail,
        phone,
        password: regPassword,
        address,
      });
      if (!res.ok) {
        setErrorMsg(res.message ?? "Đăng ký thất bại.");
        return;
      }
      router.push(redirectTo);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đăng ký tài khoản thất bại."
      );
    } finally {
      setRegisterSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="text-center mb-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandConfig.logos.black}
            alt={brandConfig.name}
            className="mx-auto h-5 w-auto object-contain mb-4"
          />
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.06em] uppercase text-[#141413]">
            ĐĂNG NHẬP TÀI KHOẢN
          </h1>
        </div>
        <div className="space-y-4 animate-pulse">
          <div className="h-36 w-full bg-[#FAF9F7] border border-[#EFECE6]" />
          <div className="h-11 w-full bg-[#F2F0EC]" />
          <div className="h-11 w-full bg-[#F2F0EC]" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="text-center mb-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brandConfig.logos.black}
          alt={brandConfig.name}
          className="mx-auto h-5 w-auto object-contain mb-4"
        />
        <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          {mode === "login"
            ? "ĐĂNG NHẬP TÀI KHOẢN"
            : mode === "register"
              ? "ĐĂNG KÝ THÀNH VIÊN"
              : "QUÊN MẬT KHẨU"}
        </h1>
        {redirectTo === "/checkout" && (
          <p className="mt-2 text-xs text-neutral-600">
            Vui lòng đăng nhập hoặc đăng ký để tiếp tục hoàn tất đơn hàng.
          </p>
        )}
      </div>

      {/* Thông báo tự động gộp giỏ hàng tạm */}
      {guestItemCount > 0 && (
        <div className="mb-6 border border-[#E6E4DF] bg-[#FAF9F7] p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <ShoppingBag className="h-4 w-4 shrink-0 mt-0.5 text-[#141413]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#141413]">
                Đang có {guestItemCount} sản phẩm trong giỏ hàng tạm
              </p>
              <p className="text-neutral-600 leading-relaxed">
                Khi đăng nhập tài khoản Customer, hệ thống sẽ{" "}
                <strong>tự động gộp giỏ hàng tạm</strong> vào tài khoản của bạn.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 border border-[#D5D2CA] mb-6">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={`font-display py-3 text-xs font-medium tracking-[0.16em] uppercase transition-colors cursor-pointer ${
            mode === "login" || mode === "forgot"
              ? "bg-[#141413] text-white"
              : "bg-white text-neutral-600 hover:text-[#141413]"
          }`}
        >
          ĐĂNG NHẬP
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={`font-display py-3 text-xs font-medium tracking-[0.16em] uppercase transition-colors cursor-pointer ${
            mode === "register"
              ? "bg-[#141413] text-white"
              : "bg-white text-neutral-600 hover:text-[#141413]"
          }`}
        >
          ĐĂNG KÝ MỚI
        </button>
      </div>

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

      {mode === "login" ? (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              EMAIL
            </label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="khachhang@humble.vn hoặc staff@humble.vn"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-medium tracking-[0.14em] uppercase text-neutral-700">
                MẬT KHẨU
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(loginEmail);
                  setMode("forgot");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="text-[11px] text-neutral-500 underline underline-offset-4 hover:text-[#141413] cursor-pointer"
              >
                Quên mật khẩu?
              </button>
            </div>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loginSubmitting}
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>{loginSubmitting ? "ĐANG ĐĂNG NHẬP..." : "ĐĂNG NHẬP"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E6E4DF]" />
            </div>
            <span className="relative bg-white px-3 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
              HOẶC
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-3 border border-[#D5D2CA] bg-white py-3 px-4 text-xs font-medium text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
          >
            <GoogleColorIcon className="h-4 w-4 shrink-0" />
            <span>Đăng nhập bằng Google</span>
          </button>
        </form>
      ) : mode === "forgot" ? (
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <p className="text-xs text-neutral-600 leading-relaxed">
            Nhập địa chỉ email đã đăng ký. Hệ thống sẽ gửi đường dẫn đặt lại mật khẩu (có hiệu lực 15 phút) tới email của bạn.
          </p>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              EMAIL TÀI KHOẢN
            </label>
            <input
              type="email"
              required
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={forgotSubmitting}
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Mail className="h-4 w-4" />
            <span>
              {forgotSubmitting
                ? "ĐANG GỬI LIÊN KẾT..."
                : "GỬI LINK ĐẶT LẠI MẬT KHẨU"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="w-full py-2 text-center text-xs text-neutral-500 underline underline-offset-4 hover:text-[#141413] cursor-pointer"
          >
            Quay lại đăng nhập
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              HỌ VÀ TÊN
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              SỐ ĐIỆN THOẠI
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="090xxxxxxx"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              ĐỊA CHỈ
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-medium tracking-[0.14em] uppercase text-neutral-700">
                EMAIL &amp; XÁC THỰC OTP
              </label>
              {regOtpVerified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Đã xác thực OTP
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => {
                  setRegEmail(e.target.value);
                  setRegOtpVerified(false);
                }}
                placeholder="you@example.com"
                className="flex-1 border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingRegOtp || regOtpCooldown > 0}
                onClick={handleSendRegOtp}
                className="font-display shrink-0 border border-[#141413] bg-white px-3 py-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {sendingRegOtp
                  ? "ĐANG GỬI..."
                  : regOtpCooldown > 0
                    ? `${regOtpCooldown}S`
                    : regOtpSent
                      ? "GỬI LẠI"
                      : "GỬI OTP"}
              </button>
            </div>

            <div className="mt-2 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={regOtp}
                onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Nhập mã OTP 6 số nhận từ email"
                className="flex-1 border border-[#D5D2CA] px-3.5 py-2.5 text-xs tracking-[0.18em] focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={verifyingRegOtp || regOtp.length < 6 || regOtpVerified}
                onClick={handleVerifyRegOtp}
                className="font-display shrink-0 bg-[#141413] px-3.5 py-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {verifyingRegOtp
                  ? "KIỂM TRA..."
                  : regOtpVerified
                    ? "ĐÃ XÁC THỰC"
                    : "XÁC THỰC"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              MẬT KHẨU
            </label>
            <input
              type="password"
              required
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Tối thiểu 3 ký tự"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={registerSubmitting}
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>
              {registerSubmitting
                ? "ĐANG TẠO TÀI KHOẢN..."
                : "TẠO TÀI KHOẢN & TIẾP TỤC"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG TẢI TRANG TÀI KHOẢN...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
