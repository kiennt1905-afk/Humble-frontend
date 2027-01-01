"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { OrderHistoryList } from "@/components/account/OrderHistoryList";
import { AccountSubNav } from "@/components/account/AccountSubNav";

export default function AccountOrdersPage() {
  const router = useRouter();
  const {
    hydrated,
    currentUser,
    findSkuDetails,
    addToCart,
    logout,
    showToast,
  } = useStore();

  useEffect(() => {
    if (hydrated && !currentUser) {
      router.replace("/login?redirect=/account/orders");
    }
  }, [hydrated, currentUser, router]);

  if (!hydrated || !currentUser) {
    return (
      <div className="py-20 text-center text-xs tracking-[0.16em] text-neutral-400 uppercase">
        Đang tải lịch sử mua hàng...
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[0.05em] uppercase text-[#141413]">
            LỊCH SỬ MUA HÀNG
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

        <AccountSubNav active="orders" />

        <OrderHistoryList
          findSkuDetails={findSkuDetails}
          onReorderItems={(items) => {
            let addedCount = 0;
            for (const item of items) {
              const matched = findSkuDetails(item.skuCode);
              if (!matched) continue;
              const res = addToCart(
                matched.product.id,
                item.skuCode,
                item.quantity
              );
              if (res.ok) addedCount += 1;
            }
            if (addedCount > 0) {
              router.push("/cart");
            } else {
              showToast(
                "Sản phẩm trong đơn hiện không còn khả dụng để mua lại."
              );
            }
          }}
        />
      </div>
    </div>
  );
}
