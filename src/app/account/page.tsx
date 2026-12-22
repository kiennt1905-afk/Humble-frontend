"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Store } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProfileCard } from "@/components/account/ProfileCard";
import { OrderHistoryList } from "@/components/account/OrderHistoryList";

export default function AccountPage() {
  const router = useRouter();
  const {
    hydrated,
    currentUser,
    orders,
    findSkuDetails,
    updateCustomerProfile,
    reorderFromOrder,
    staffLogin,
    logout,
  } = useStore();

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login?redirect=/account");
    }
  }, [hydrated, currentUser, router]);

  if (!hydrated || !currentUser) {
    return (
      <div className="py-20 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
        ĐANG TẢI TÀI KHOẢN...
      </div>
    );
  }

  const providerBadge =
    currentUser.authProvider === "google"
      ? "GOOGLE (GMAIL)"
      : currentUser.authProvider === "facebook"
        ? "FACEBOOK"
        : "EMAIL THÀNH VIÊN";

  const myOrders = orders.filter((o) => o.userId === currentUser.id);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E6E4DF] pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                MEMBER ACCOUNT
              </p>
              <span className="border border-[#E6E4DF] bg-[#FAF9F7] px-2 py-0.5 text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
                {providerBadge}
              </span>
            </div>
            <h1 className="font-display mt-1.5 text-3xl sm:text-4xl font-medium tracking-[0.05em] uppercase text-[#141413]">
              TÀI KHOẢN CỦA TÔI
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                staffLogin("staff@humble.vn", "123");
                router.push("/staff");
              }}
              className="font-display inline-flex items-center gap-2 bg-[#141413] px-4 py-2 text-xs tracking-[0.14em] uppercase text-amber-300 hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Store className="h-3.5 w-3.5" />
              <span>CHUYỂN SANG ROLE: STAFF →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="font-display inline-flex items-center gap-2 border border-[#D5D2CA] px-4 py-2 text-xs tracking-[0.14em] uppercase text-[#141413] hover:border-[#141413] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ĐĂNG XUẤT</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProfileCard
              currentUser={currentUser}
              onUpdateProfile={updateCustomerProfile}
            />
          </div>

          <div className="lg:col-span-7">
            <OrderHistoryList
              orders={myOrders}
              findSkuDetails={findSkuDetails}
              onReorder={(orderId) => {
                const res = reorderFromOrder(orderId);
                if (res.ok) router.push("/cart");
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
