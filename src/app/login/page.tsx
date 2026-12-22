"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Boxes,
  Shield,
  ShoppingBag,
  Store,
  UserCheck,
  UserPlus,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { brandConfig } from "@/config/brand";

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

function FacebookColorIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
      />
    </svg>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";

  const {
    currentUser,
    cart,
    login,
    staffLogin,
    loginWithSocial,
    register,
  } = useStore();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const guestItemCount = !currentUser
    ? cart.reduce((sum, i) => sum + i.quantity, 0)
    : 0;

  // Đăng nhập 1 chạm theo 4 Role
  const handleQuickRoleLogin = (
    role: "CUSTOMER" | "STAFF" | "SM" | "ADMIN"
  ) => {
    setErrorMsg(null);
    if (role === "CUSTOMER") {
      const res = login("khachhang@humble.vn", "123");
      if (res.ok) {
        router.push(redirectTo);
      } else {
        setErrorMsg(res.message ?? "Đăng nhập Customer thất bại.");
      }
      return;
    }

    const emailMap = {
      STAFF: "staff@humble.vn",
      SM: "sm@humble.vn",
      ADMIN: "admin@humble.vn",
    } as const;

    const routeMap = {
      STAFF: "/staff",
      SM: "/storage",
      ADMIN: "/admin",
    } as const;

    const res = staffLogin(emailMap[role], "123");
    if (res.ok) {
      router.push(routeMap[role]);
    } else {
      setErrorMsg(res.message ?? "Đăng nhập thất bại.");
    }
  };

  // Form đăng nhập chung: Tự nhận diện Customer, Staff, Storage Manager & Admin
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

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

    // Nếu tài khoản nội bộ bị khóa thì báo đúng lỗi khóa thay vì fallback sang customer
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
      "Email hoặc mật khẩu chưa chính xác. Bạn có thể bấm chọn 1 trong 4 Role ở khung Đăng nhập nhanh phía trên!"
    );
  };

  const handleSocialLogin = (provider: "google" | "facebook") => {
    setErrorMsg(null);
    const res = loginWithSocial(provider);
    if (!res.ok) {
      setErrorMsg(res.message ?? "Đăng nhập mạng xã hội thất bại.");
      return;
    }
    router.push(redirectTo);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (
      !fullName.trim() ||
      !regEmail.trim() ||
      !phone.trim() ||
      !regPassword.trim()
    ) {
      setErrorMsg(
        "Vui lòng điền đầy đủ Họ tên, Email, Số điện thoại và Mật khẩu."
      );
      return;
    }
    const res = register({
      fullName,
      email: regEmail,
      phone,
      password: regPassword,
    });
    if (!res.ok) {
      setErrorMsg(res.message ?? "Đăng ký thất bại.");
      return;
    }
    router.push(redirectTo);
  };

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
          {mode === "login" ? "ĐĂNG NHẬP TÀI KHOẢN" : "ĐĂNG KÝ THÀNH VIÊN"}
        </h1>
        {redirectTo === "/checkout" && (
          <p className="mt-2 text-xs text-neutral-600">
            Vui lòng đăng nhập hoặc đăng ký để tiếp tục hoàn tất đơn hàng.
          </p>
        )}
      </div>

      {/* KHUNG CHỌN ROLE ĐĂNG NHẬP NHANH (1 CLICK VÀO THẲNG GIAO DIỆN) */}
      <div className="mb-7 border-2 border-[#141413] bg-[#FAF9F7] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.14em] uppercase text-[#141413]">
            <Zap className="h-3.5 w-3.5 fill-[#141413]" />
            <span>CHỌN ROLE ĐĂNG NHẬP NHANH (1 CLICK)</span>
          </p>
          <span className="text-[10px] font-mono uppercase text-neutral-500">
            Vào thẳng không cần gõ
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickRoleLogin("CUSTOMER")}
            className="group flex flex-col items-start justify-between border border-[#D5D2CA] bg-white p-3.5 text-left transition-all hover:border-[#141413] hover:bg-[#141413] hover:text-white cursor-pointer"
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.12em] uppercase">
                <UserCheck className="h-3.5 w-3.5" />
                CUSTOMER (C)
              </span>
              <ArrowRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-transform" />
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-500 group-hover:text-neutral-300">
              Nguyễn Minh Khôi • Mua sắm, Giỏ hàng, COD / QR
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleQuickRoleLogin("STAFF")}
            className="group flex flex-col items-start justify-between border border-[#141413] bg-[#141413] p-3.5 text-left text-white transition-all hover:bg-neutral-800 cursor-pointer"
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.12em] uppercase text-amber-300">
                <Store className="h-3.5 w-3.5" />
                STAFF (S)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-amber-300 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-300">
              Trần Hoàng Nam • Bán POS & Xử lý đơn Online
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleQuickRoleLogin("SM")}
            className="group flex flex-col items-start justify-between border border-[#7A2029]/40 bg-[#FAF4F4] p-3.5 text-left transition-all hover:border-[#7A2029] hover:bg-[#7A2029] hover:text-white cursor-pointer"
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.12em] uppercase text-[#7A2029] group-hover:text-white">
                <Boxes className="h-3.5 w-3.5" />
                STORAGE MANAGER (SM)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7A2029] group-hover:text-white group-hover:translate-x-0.5 transition-transform" />
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-600 group-hover:text-white/85">
              Phạm Quốc Bảo • Danh mục SP, Xóa mềm & Phiếu kho
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleQuickRoleLogin("ADMIN")}
            className="group flex flex-col items-start justify-between border border-[#1A73E8]/40 bg-[#F3F8FE] p-3.5 text-left transition-all hover:border-[#1A73E8] hover:bg-[#1A73E8] hover:text-white cursor-pointer"
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.12em] uppercase text-[#1967D2] group-hover:text-white">
                <Shield className="h-3.5 w-3.5" />
                ADMIN (Ad)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#1967D2] group-hover:text-white group-hover:translate-x-0.5 transition-transform" />
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-600 group-hover:text-white/85">
              Nguyễn Trung Kiên • RBAC, Doanh thu thực & Audit
            </p>
          </button>
        </div>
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

      {/* Nút Đăng nhập nhanh bằng Google (Gmail) & Facebook */}
      <div className="space-y-2.5 mb-6">
        <button
          type="button"
          onClick={() => handleSocialLogin("google")}
          className="flex w-full items-center justify-center gap-3 border border-[#D5D2CA] bg-white py-3 px-4 text-xs font-medium text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
        >
          <GoogleColorIcon className="h-4 w-4 shrink-0" />
          <span>Tiếp tục với Google (Gmail)</span>
        </button>

        <button
          type="button"
          onClick={() => handleSocialLogin("facebook")}
          className="flex w-full items-center justify-center gap-3 border border-[#D5D2CA] bg-white py-3 px-4 text-xs font-medium text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
        >
          <FacebookColorIcon className="h-4 w-4 shrink-0" />
          <span>Tiếp tục với Facebook</span>
        </button>
      </div>

      {/* Dải phân cách HOẶC */}
      <div className="relative my-6 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#E6E4DF]" />
        </div>
        <span className="relative bg-white px-3 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          HOẶC DÙNG EMAIL (CUSTOMER / STAFF)
        </span>
      </div>

      <div className="grid grid-cols-2 border border-[#D5D2CA] mb-6">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setErrorMsg(null);
          }}
          className={`font-display py-3 text-xs font-medium tracking-[0.16em] uppercase transition-colors cursor-pointer ${
            mode === "login"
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
            <label className="block text-[11px] font-medium tracking-[0.14em] uppercase mb-1.5 text-neutral-700">
              MẬT KHẨU
            </label>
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
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <span>ĐĂNG NHẬP</span>
            <ArrowRight className="h-4 w-4" />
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
              EMAIL
            </label>
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#D5D2CA] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
            />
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
            className="font-display flex w-full items-center justify-center gap-2 bg-[#141413] py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>TẠO TÀI KHOẢN & TIẾP TỤC</span>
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
