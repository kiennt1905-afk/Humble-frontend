"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import {
  AdminShellLayout,
  AdminTab,
} from "@/components/admin/AdminShellLayout";
import { AdminReportsView } from "@/components/admin/AdminReportsView";
import { AdminInventoryLedgersView } from "@/components/admin/AdminInventoryLedgersView";
import { AdminAccountsView } from "@/components/admin/AdminAccountsView";
import { AdminAuditLogsView } from "@/components/admin/AdminAuditLogsView";

export default function AdminPortalPage() {
  const router = useRouter();
  const { hydrated, currentStaff, auditLogs, staffLogout } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>("reports");

  const hasAccess = Boolean(currentStaff) && currentStaff?.role === "ADMIN";

  useEffect(() => {
    if (hydrated && !hasAccess) {
      router.replace("/login");
    }
  }, [hasAccess, hydrated, router]);

  const handleLogout = () => {
    staffLogout();
    router.replace("/login");
  };

  if (!hydrated || !currentStaff || !hasAccess) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang chuyển hướng về trang đăng nhập...
      </div>
    );
  }

  return (
    <AdminShellLayout
      admin={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      auditCount={auditLogs.length}
      onLogout={handleLogout}
    >
      {activeTab === "reports" && <AdminReportsView />}
      {activeTab === "ledgers" && <AdminInventoryLedgersView />}
      {activeTab === "accounts" && <AdminAccountsView />}
      {activeTab === "audit" && <AdminAuditLogsView />}
    </AdminShellLayout>
  );
}
