"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Package, User } from "lucide-react";
import { prefetchMyOrdersPage1 } from "./OrderHistoryList";

interface AccountSubNavProps {
  active: "profile" | "orders";
}

export function AccountSubNav({ active }: AccountSubNavProps) {
  useEffect(() => {
    if (active === "profile") {
      prefetchMyOrdersPage1();
    }
  }, [active]);
  return (
    <nav
      aria-label="Điều hướng tài khoản"
      className="mb-8 flex flex-wrap items-center gap-2 border-b border-[#E6E4DF]"
    >
      <Link
        href="/account"
        className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
          active === "profile"
            ? "border-[#141413] text-[#141413]"
            : "border-transparent text-neutral-500 hover:text-[#141413]"
        }`}
      >
        <User className="h-4 w-4 stroke-[1.6]" />
        <span>Thông tin cá nhân</span>
      </Link>

      <Link
        href="/account/orders"
        className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
          active === "orders"
            ? "border-[#141413] text-[#141413]"
            : "border-transparent text-neutral-500 hover:text-[#141413]"
        }`}
      >
        <Package className="h-4 w-4 stroke-[1.6]" />
        <span>Lịch sử mua hàng</span>
      </Link>
    </nav>
  );
}
