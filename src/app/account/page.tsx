"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProfileCard } from "@/components/account/ProfileCard";
import { ChangePasswordCard } from "@/components/account/ChangePasswordCard";
import { AccountSubNav } from "@/components/account/AccountSubNav";
import { getProfileStatusApi } from "@/lib/api/authApi";

export default function AccountPage() {
  const router = useRouter();
  const {
    hydrated,
    currentUser,
    updateCustomerProfile,
    logout,
    showToast,
  } = useStore();

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login");
    }
  }, [hydrated, currentUser, router]);

  useEffect(() => {
    if (!hydrated || !currentUser) return;
    const controller = new AbortController();
    getProfileStatusApi(controller.signal)
      .then((status) => {
        if (!status.hasPhone || !status.hasAddress) {
          router.replace("/account/update-profile?next=/account");
        }
      })
      .catch(() => {
        // Bỏ qua nếu BE chưa sẵn sàng hoặc phiên local
      });
    return () => controller.abort();
  }, [hydrated, currentUser, router]);

  if (!hydrated || !currentUser) {
    return (
      <div className="py-20 text-center text-xs tracking-[0.16em] text-neutral-400 uppercase">
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[0.05em] uppercase text-[#141413]">
            TÀI KHOẢN CỦA TÔI
          </h1>

          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="font-display self-start sm:self-auto inline-flex items-center gap-2 border border-[#D5D2CA] px-4 py-2 text-xs tracking-[0.14em] uppercase text-[#141413] hover:border-[#141413] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ĐĂNG XUẤT</span>
          </button>
        </div>

        <AccountSubNav active="profile" />

        <div className="mx-auto max-w-2xl space-y-6">
          <ProfileCard
            currentUser={currentUser}
            onUpdateProfile={updateCustomerProfile}
          />
          <ChangePasswordCard
            defaultEmail={currentUser.email}
            isGoogleAccount={currentUser.authProvider === "google"}
            onPasswordChanged={() => {
              showToast(
                "Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới."
              );
              logout();
              router.replace("/login");
            }}
          />
        </div>
      </div>
    </div>
  );
}
