"use client";

import React, { useState } from "react";
import { useStore } from "@/context/StoreContext";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import {
  AdminShellLayout,
  AdminTab,
} from "@/components/admin/AdminShellLayout";
import { AdminReportsView } from "@/components/admin/AdminReportsView";
import { AdminAccountsView } from "@/components/admin/AdminAccountsView";
import { AdminAuditLogsView } from "@/components/admin/AdminAuditLogsView";

export default function AdminPortalPage() {
  const { hydrated, currentStaff, auditLogs, staffLogin, staffLogout } =
    useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>("reports");

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang khởi tạo hệ thống Quản trị...
      </div>
    );
  }

  if (!currentStaff || currentStaff.role !== "ADMIN") {
    return (
      <AdminLoginGate
        currentStaff={currentStaff}
        onLogin={staffLogin}
        onLogout={staffLogout}
      />
    );
  }

  return (
    <AdminShellLayout
      admin={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      auditCount={auditLogs.length}
      onLogout={staffLogout}
    >
      {activeTab === "reports" && <AdminReportsView />}
      {activeTab === "accounts" && <AdminAccountsView />}
      {activeTab === "audit" && <AdminAuditLogsView />}
    </AdminShellLayout>
  );
}
