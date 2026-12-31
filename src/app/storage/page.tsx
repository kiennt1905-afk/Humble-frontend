"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import {
  StorageShellLayout,
  StorageTab,
} from "@/components/storage/StorageShellLayout";
import { StorageCatalogView } from "@/components/storage/StorageCatalogView";
import { StorageVouchersView } from "@/components/storage/StorageVouchersView";
import { StorageLogsView } from "@/components/storage/StorageLogsView";

export default function StorageManagerPage() {
  const router = useRouter();
  const { hydrated, currentStaff, products, staffLogout } = useStore();
  const [activeTab, setActiveTab] = useState<StorageTab>("catalog");

  const hasAccess =
    Boolean(currentStaff) &&
    (currentStaff?.role === "SM" || currentStaff?.role === "ADMIN");

  useEffect(() => {
    if (hydrated && !hasAccess) {
      router.replace("/login");
    }
  }, [hasAccess, hydrated, router]);

  const handleLogout = () => {
    staffLogout();
    router.replace("/login");
  };

  const defectiveTotalCount = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + p.skus.reduce((s2, k) => s2 + k.defectiveStock, 0),
        0
      ),
    [products]
  );

  if (!hydrated || !currentStaff || !hasAccess) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-xs font-medium text-[#5F6368]">
        Đang chuyển hướng về trang đăng nhập...
      </div>
    );
  }

  return (
    <StorageShellLayout
      user={currentStaff}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      defectiveTotalCount={defectiveTotalCount}
      onLogout={handleLogout}
    >
      {activeTab === "catalog" && <StorageCatalogView />}
      {activeTab === "vouchers" && <StorageVouchersView />}
      {activeTab === "logs" && <StorageLogsView />}
    </StorageShellLayout>
  );
}
