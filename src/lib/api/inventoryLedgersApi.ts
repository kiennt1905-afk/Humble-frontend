import { fetchWithAuthRefresh } from "./authApi";

export type ApiInventoryBucket = "AVAILABLE" | "RESERVED" | "DEFECTIVE";

export type ApiInventoryMovementType =
  | "RESTOCK_IN"
  | "POS_SALE"
  | "ONLINE_RESERVE"
  | "ONLINE_RELEASE"
  | "ONLINE_DEDUCT"
  | "RETURN_RESTOCK"
  | "MARK_DEFECTIVE"
  | "DEFECTIVE_DISPOSAL"
  | "STOCKTAKE_ADJUSTMENT";

export type ApiLedgerReferenceType =
  | "ORDER"
  | "ORDER_RETURN"
  | "MANUAL_ADJUSTMENT";

export interface ApiInventoryLedgerItem {
  id: string;
  skuId: string;
  bucket: ApiInventoryBucket;
  changeQty: number;
  balanceAfter: number;
  movementType: ApiInventoryMovementType;
  referenceType: ApiLedgerReferenceType;
  referenceId?: string | null;
  reason: string;
  actorId?: string | null;
  createdAt: string;
}

export interface ApiGetInventoryLedgersResponse {
  ledgers: ApiInventoryLedgerItem[];
  total: number;
  page: number;
  limit: number;
}

export interface FetchInventoryLedgersParams {
  page?: number;
  limit?: number;
  movementType?: ApiInventoryMovementType | null;
}

export const INVENTORY_MOVEMENT_TYPE_LIST: Array<{
  type: ApiInventoryMovementType;
  label: string;
  badgeClass: string;
}> = [
  {
    type: "RESTOCK_IN",
    label: "Nhập kho",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    type: "POS_SALE",
    label: "Bán tại quầy (POS)",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
  {
    type: "ONLINE_RESERVE",
    label: "Tạm giữ Online",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    type: "ONLINE_RELEASE",
    label: "Hoàn tạm giữ Online",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  {
    type: "ONLINE_DEDUCT",
    label: "Xuất kho Online",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  {
    type: "RETURN_RESTOCK",
    label: "Nhập lại hàng hoàn",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    type: "MARK_DEFECTIVE",
    label: "Chuyển kho lỗi",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  {
    type: "DEFECTIVE_DISPOSAL",
    label: "Xuất hủy hàng lỗi",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  {
    type: "STOCKTAKE_ADJUSTMENT",
    label: "Điều chỉnh kiểm kê",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
];

export const INVENTORY_MOVEMENT_TYPE_MAP: Record<
  ApiInventoryMovementType,
  { label: string; badgeClass: string }
> = Object.fromEntries(
  INVENTORY_MOVEMENT_TYPE_LIST.map((item) => [
    item.type,
    { label: item.label, badgeClass: item.badgeClass },
  ])
) as Record<ApiInventoryMovementType, { label: string; badgeClass: string }>;

export const INVENTORY_BUCKET_MAP: Record<
  ApiInventoryBucket,
  { label: string; badgeClass: string }
> = {
  AVAILABLE: {
    label: "Khả dụng",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  RESERVED: {
    label: "Tạm giữ",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DEFECTIVE: {
    label: "Hàng lỗi",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
};

export const LEDGER_REFERENCE_TYPE_MAP: Record<ApiLedgerReferenceType, string> =
  {
    ORDER: "Đơn hàng",
    ORDER_RETURN: "Hoàn hàng",
    MANUAL_ADJUSTMENT: "Điều chỉnh thủ công",
  };

/**
 * GET /api/v1/get-all-inventory-ledgers?page=1&limit=10&movementType=...
 * Chỉ role ADMIN được phép truy cập.
 */
export async function fetchInventoryLedgers(
  params: FetchInventoryLedgersParams = {},
  signal?: AbortSignal
): Promise<ApiGetInventoryLedgersResponse> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (params.movementType) {
    qs.set("movementType", params.movementType);
  }

  const res = await fetchWithAuthRefresh(
    `/api/v1/get-all-inventory-ledgers?${qs.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    }
  );

  if (!res.ok) {
    let message = `Không thể tải sổ cái kho (HTTP ${res.status})`;
    try {
      const errData = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(errData.message) && errData.message.length > 0) {
        message = errData.message.join(", ");
      } else if (typeof errData.message === "string" && errData.message) {
        message = errData.message;
      }
    } catch {
      // ignore non-json
    }
    throw new Error(message);
  }

  const data = (await res.json()) as Partial<ApiGetInventoryLedgersResponse>;
  return {
    ledgers: Array.isArray(data.ledgers) ? data.ledgers : [],
    total: typeof data.total === "number" ? data.total : 0,
    page: typeof data.page === "number" ? data.page : page,
    limit: typeof data.limit === "number" ? data.limit : limit,
  };
}
