"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function ToastBanner() {
  const { toastMessage, toastAction, dismissToast } = useStore();

  if (!toastMessage) return null;

  return (
    <div className="fixed right-4 sm:right-6 bottom-[84px] z-50 max-w-md border border-[#2B2A28] bg-[#141413] px-5 py-4 text-white shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs leading-relaxed text-neutral-100">
            {toastMessage}
          </p>
          {toastAction && (
            <Link
              href={toastAction.href}
              onClick={dismissToast}
              className="inline-flex items-center gap-1.5 font-display text-xs font-medium tracking-[0.14em] uppercase text-white underline underline-offset-4 hover:opacity-80"
            >
              <span>{toastAction.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="text-neutral-400 hover:text-white cursor-pointer"
          aria-label="Đóng thông báo"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
