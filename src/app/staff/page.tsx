"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import {
  StaffSidebarLayout,
  StaffTab,
} from "@/components/staff/StaffShellHeader";
import { PosWorkspace } from "@/components/staff/PosWorkspace";
import { CreateOnlineOrderPanel } from "@/components/staff/CreateOnlineOrderPanel";
import { OnlineOrdersWorkspace } from "@/components/staff/OnlineOrdersWorkspace";
import { StaffLedgerAndLogsView } from "@/components/staff/StaffLedgerAndLogsView";

export default function StaffPortalPage() {
  const router = useRouter();
  const { hydrated, currentStaff, staffLogout } = useStore();
  const [activeTab, setActiveTab] = useState<StaffTab>("pos");

  useEffect(() => {
    if (hydrated && !currentStaff) {
      router.replace("/login");
    }
  }, [currentStaff, hydrated, router]);

  const handleLogout = () => {
    staffLogout();
    router.replace("/login");
  };

  if (!hydrated || !currentStaff) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang chuyển hướng về trang đăng nhập...
      </div>
    );
  }

  return (
    <StaffSidebarLayout
      staff={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={handleLogout}
    >
      {activeTab === "pos" && <PosWorkspace />}
      {activeTab === "create_online" && (
        <CreateOnlineOrderPanel onCreated={() => setActiveTab("online")} />
      )}
      {activeTab === "online" && <OnlineOrdersWorkspace />}
      {activeTab === "ledger" && <StaffLedgerAndLogsView />}
    </StaffSidebarLayout>
  );
}
