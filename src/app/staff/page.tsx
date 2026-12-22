"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { StaffLoginGate } from "@/components/staff/StaffLoginGate";
import { StaffSidebarLayout, StaffTab } from "@/components/staff/StaffShellHeader";
import { PosWorkspace } from "@/components/staff/PosWorkspace";
import { CreateOnlineOrderPanel } from "@/components/staff/CreateOnlineOrderPanel";
import { OnlineOrdersWorkspace } from "@/components/staff/OnlineOrdersWorkspace";
import { StaffLedgerAndLogsView } from "@/components/staff/StaffLedgerAndLogsView";

export default function StaffPortalPage() {
  const { hydrated, currentStaff, orders, staffLogin, staffLogout } = useStore();
  const [activeTab, setActiveTab] = useState<StaffTab>("pos");

  const actionableOnlineCount = useMemo(() => {
    return orders.filter(
      (o) =>
        (o.channel ?? "ONLINE") === "ONLINE" &&
        (o.status === "CHO_XAC_NHAN" ||
          o.status === "DA_THANH_TOAN_CHO_XU_LY" ||
          o.status === "DANG_CHUAN_BI_HANG" ||
          o.status === "CHO_HOAN_TIEN" ||
          (o.status === "DA_HOAN_TRA" && !o.returnInspection))
    ).length;
  }, [orders]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang khởi tạo hệ thống Staff...
      </div>
    );
  }

  if (!currentStaff) {
    return <StaffLoginGate onLogin={staffLogin} />;
  }

  return (
    <StaffSidebarLayout
      staff={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      actionableOnlineCount={actionableOnlineCount}
      onLogout={staffLogout}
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
