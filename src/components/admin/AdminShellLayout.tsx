"use client";

import React from "react";
import {
  BarChart3,
  Boxes,
  FileSearch,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { SafeStaffUser } from "@/types/store";

export type AdminTab = "reports" | "ledgers" | "accounts" | "audit";

interface AdminShellLayoutProps {
  admin: SafeStaffUser;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  auditCount: number;
  onLogout: () => void;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const PAGE_TITLES: Record<AdminTab, string> = {
  reports: "Báo cáo đơn hàng & Doanh thu thực",
  ledgers: "Sổ cái kho (Inventory Ledgers)",
  accounts: "Quản trị tài khoản (RBAC)",
  audit: "Nhật ký hệ thống (Audit Logs)",
};

const SIDEBAR_BG_IMAGE = "/images/products/raglan-tee-1.jpg";

export function AdminShellLayout({
  admin,
  activeTab,
  onSelectTab,
  auditCount,
  onLogout,
  children,
}: AdminShellLayoutProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const initials = getInitials(admin.fullName);

  const handleSelect = (tab: AdminTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "reports", label: "Báo cáo & Doanh thu", icon: BarChart3 },
    { id: "ledgers", label: "Sổ cái kho", icon: Boxes },
    { id: "accounts", label: "Quản trị tài khoản", icon: Users },
    {
      id: "audit",
      label: "Nhật ký hệ thống",
      icon: FileSearch,
      badge: auditCount,
    },
  ];

  const renderSidebarInner = (isCompact: boolean) => (
    <div className="relative flex h-full flex-col overflow-hidden bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] overflow-hidden select-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SIDEBAR_BG_IMAGE}
          alt=""
          className={`h-full w-full object-cover object-[54%_60%] transition-opacity duration-300 ${
            isCompact ? "opacity-35 scale-110" : "opacity-95 scale-[1.02]"
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.95) 14%, rgba(255,255,255,0.6) 36%, rgba(255,255,255,0.08) 68%, rgba(255,255,255,0) 100%)",
          }}
        />
      </div>

      {/* Đầu sidebar */}
      <div
        className={`relative z-10 flex h-16 shrink-0 items-center ${
          isCompact ? "justify-center px-2" : "justify-between px-5"
        }`}
      >
        {!isCompact && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={brandConfig.logos.black}
            alt={brandConfig.name}
            className="h-4 w-auto object-contain select-none"
          />
        )}

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F4ECEC] hover:text-[#6E1F27] transition-colors cursor-pointer"
          title={isCompact ? "Mở rộng" : "Thu gọn"}
          aria-label="Thu gọn thanh điều hướng"
        >
          {isCompact ? (
            <PanelLeftOpen className="h-[18px] w-[18px] stroke-[1.7]" />
          ) : (
            <PanelLeftClose className="h-[18px] w-[18px] stroke-[1.7]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F4ECEC] lg:hidden cursor-pointer"
          aria-label="Đóng menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Thẻ Admin */}
      <div className="relative z-10 px-3 pb-3">
        {isCompact ? (
          <div
            title={`${admin.fullName} (${admin.code} - Admin)`}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#202124] text-xs font-semibold text-white"
          >
            {initials}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-[#EFE9E9] bg-[#FAF8F8] px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#202124] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-[#1F2937]">
                {admin.fullName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{admin.code} • Admin</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Menu 3 mục */}
      <nav className="relative z-10 px-3 pt-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={item.label}
              className={`flex w-full items-center rounded-2xl transition-all cursor-pointer ${
                isCompact
                  ? "justify-center p-2.5 relative"
                  : "justify-between px-3.5 py-2.5"
              } ${
                active
                  ? "bg-[#F5E8E9] font-semibold text-[#6E1F27] shadow-[0_1px_2px_rgba(110,31,39,0.06)]"
                  : "font-medium text-[#3C4043] hover:bg-[#F6F4F4]"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-[#7A2029]" : "text-[#6B7280]"
                  }`}
                />
                {!isCompact && (
                  <span className="truncate text-[13px]">{item.label}</span>
                )}
              </span>

              {item.badge && item.badge > 0 && !isCompact ? (
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                    active
                      ? "bg-[#7A2029] text-white"
                      : "bg-[#F1F3F4] text-[#5F6368]"
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#202124] flex">
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-svh border-r border-[#ECE8E8] bg-white transition-all duration-200 ${
          collapsed ? "w-[74px]" : "w-[260px]"
        }`}
      >
        {renderSidebarInner(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[85vw] shadow-2xl">
            {renderSidebarInner(false)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#ECE8E8] bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F4ECEC] lg:hidden cursor-pointer"
              aria-label="Mở thanh điều hướng"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="truncate text-base sm:text-lg font-semibold text-[#202124]">
              {PAGE_TITLES[activeTab]}
            </h1>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 text-xs font-medium text-[#3C4043] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
