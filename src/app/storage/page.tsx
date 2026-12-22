"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { StorageLoginGate } from "@/components/storage/StorageLoginGate";
import {
  StorageShellLayout,
  StorageTab,
} from "@/components/storage/StorageShellLayout";
import { StorageCatalogView } from "@/components/storage/StorageCatalogView";
import { StorageVouchersView } from "@/components/storage/StorageVouchersView";
import { StorageLogsView } from "@/components/storage/StorageLogsView";

export default function StorageManagerPage() {
  const { hydrated, currentStaff, products, staffLogin, staffLogout } =
    useStore();
  const [activeTab, setActiveTab] = useState<StorageTab>("catalog");

  const defectiveTotalCount = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + p.skus.reduce((s2, k) => s2 + k.defectiveStock, 0),
        0
      ),
    [products]
  );

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang khởi tạo hệ thống Quản lý kho...
      </div>
    );
  }

  if (
    !currentStaff ||
    (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")
  ) {
    return (
      <StorageLoginGate
        currentStaff={currentStaff}
        onLogin={staffLogin}
        onLogout={staffLogout}
      />
    );
  }

  return (
    <StorageShellLayout
      user={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      defectiveTotalCount={defectiveTotalCount}
      onLogout={staffLogout}
    >
      {activeTab === "catalog" && <StorageCatalogView />}
      {activeTab === "vouchers" && <StorageVouchersView />}
      {activeTab === "logs" && <StorageLogsView />}
    </StorageShellLayout>
  );
}
