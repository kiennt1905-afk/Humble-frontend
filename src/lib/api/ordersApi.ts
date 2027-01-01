import { fetchWithAuthRefresh } from "./authApi";

export type ApiOrderChannel = "ONLINE" | "POS";

export type ApiOrderStatus =
  | "PENDING_PAYMENT"
  | "PENDING_CONFIRMATION"
  | "PAID_PENDING_PROCESSING"
  | "PACKING"
  | "READY_TO_SHIP"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED_BY_CUSTOMER"
  | "CANCELLED_EXPIRED"
  | "REJECTED_BY_SHOP"
  | "RETURNED";

export type ApiPaymentMethod = "COD" | "QR_TRANSFER" | "CASH";

export type ApiPaymentStatus =
  | "UNPAID"
  | "PAID"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface ApiOrderListItem {
  orderId: string;
  orderCode: string;
  channel: ApiOrderChannel;
  isOnlineOrder: boolean;
  orderStatus: ApiOrderStatus;
  paymentMethod: ApiPaymentMethod;
  paymentStatus: ApiPaymentStatus;
  totalAmount: string;
  customerNameSnapshot?: string | null;
  customerPhoneSnapshot?: string | null;
  shippingAddressSnapshot?: string | null;
  expiresAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiGetOrdersResponse {
  orders: ApiOrderListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface FetchOrdersParams {
  page?: number;
  limit?: number;
  isOnlineOrder?: boolean;
  orderStatus?: ApiOrderStatus | null;
}

export const API_ORDER_STATUS_LIST: Array<{
  status: ApiOrderStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    status: "PENDING_CONFIRMATION",
    label: "Chờ xác nhận",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    status: "PENDING_PAYMENT",
    label: "Chờ thanh toán",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  {
    status: "PAID_PENDING_PROCESSING",
    label: "Đã TT • Chờ xử lý",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    status: "PACKING",
    label: "Đang đóng gói",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  {
    status: "READY_TO_SHIP",
    label: "Sẵn sàng giao",
    badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
  },
  {
    status: "SHIPPING",
    label: "Đang giao hàng",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  {
    status: "DELIVERED",
    label: "Đã giao",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    status: "COMPLETED",
    label: "Hoàn tất",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
  },
  {
    status: "RETURNED",
    label: "Đã hoàn trả",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  {
    status: "CANCELLED_BY_CUSTOMER",
    label: "Khách hủy",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-300",
  },
  {
    status: "CANCELLED_EXPIRED",
    label: "Hết hạn TT",
    badgeClass: "bg-neutral-100 text-neutral-600 border-neutral-300",
  },
  {
    status: "REJECTED_BY_SHOP",
    label: "Shop từ chối",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
];

export const API_ORDER_STATUS_MAP: Record<
  ApiOrderStatus,
  { label: string; badgeClass: string }
> = Object.fromEntries(
  API_ORDER_STATUS_LIST.map((item) => [
    item.status,
    { label: item.label, badgeClass: item.badgeClass },
  ])
) as Record<ApiOrderStatus, { label: string; badgeClass: string }>;

export const API_PAYMENT_STATUS_MAP: Record<
  ApiPaymentStatus,
  { label: string; badgeClass: string }
> = {
  UNPAID: {
    label: "Chưa thanh toán",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
  PAID: {
    label: "Đã thanh toán",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  REFUND_PENDING: {
    label: "Chờ hoàn tiền",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  REFUNDED: {
    label: "Đã hoàn tiền",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
};

export const API_PAYMENT_METHOD_LABELS: Record<ApiPaymentMethod, string> = {
  COD: "COD",
  QR_TRANSFER: "Chuyển khoản QR",
  CASH: "Tiền mặt (POS)",
};

export interface CreateOnlineOrderItem {
  skuId: string;
  quantity: number;
}

export interface CreateOnlineOrderRequest {
  paymentMethod: "COD" | "QR_TRANSFER";
  items: CreateOnlineOrderItem[];
}

export interface CreateOnlineOrderResponse {
  orderId?: string;
  orderCode?: string;
  orderStatus?: ApiOrderStatus;
  paymentMethod?: ApiPaymentMethod;
  paymentStatus?: ApiPaymentStatus;
  totalAmount?: string;
  qrCode?: string | null;
  expiresAt?: string | null;
  [key: string]: unknown;
}

/**
 * POST /api/v1/orders/online
 * Customer đặt đơn hàng online (COD hoặc QR_TRANSFER).
 */
export async function createOnlineOrderApi(
  payload: CreateOnlineOrderRequest,
  signal?: AbortSignal
): Promise<CreateOnlineOrderResponse> {
  const res = await fetchWithAuthRefresh("/api/v1/orders/online", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      paymentMethod: payload.paymentMethod,
      items: payload.items.map((item) => ({
        skuId: String(item.skuId),
        quantity: item.quantity,
      })),
    }),
    signal,
  });

  if (!res.ok) {
    let message = `Đặt hàng online thất bại (HTTP ${res.status})`;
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

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as CreateOnlineOrderResponse;
  } catch {
    return {};
  }
}

export interface CreatePosOrderRequest {
  items: CreateOnlineOrderItem[];
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  paymentMethod: "CASH" | "QR_TRANSFER";
}

export type CreatePosOrderResponse = CreateOnlineOrderResponse;

/**
 * POST /api/v1/orders/pos
 * Staff / Storage Manager / Admin tạo đơn hàng tại quầy (CASH hoặc QR_TRANSFER).
 */
export async function createPosOrderApi(
  payload: CreatePosOrderRequest,
  signal?: AbortSignal
): Promise<CreatePosOrderResponse> {
  const res = await fetchWithAuthRefresh("/api/v1/orders/pos", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      items: payload.items.map((item) => ({
        skuId: String(item.skuId),
        quantity: item.quantity,
      })),
      customerNameSnapshot: payload.customerNameSnapshot.trim(),
      customerPhoneSnapshot: payload.customerPhoneSnapshot.trim(),
      paymentMethod: payload.paymentMethod,
    }),
    signal,
  });

  if (!res.ok) {
    let message = `Tạo đơn hàng tại quầy thất bại (HTTP ${res.status})`;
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

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as CreatePosOrderResponse;
  } catch {
    return {};
  }
}

/**
 * PATCH /api/v1/orders/:orderId/confirm-packing
 * Staff / Storage Manager / Admin xác nhận đóng gói cho đơn PAID_PENDING_PROCESSING hoặc PENDING_CONFIRMATION.
 */
export async function confirmOrderPackingApi(
  orderId: string,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/confirm-packing`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
      signal,
    }
  );

  if (!res.ok) {
    let message = `Xác nhận gói hàng thất bại (HTTP ${res.status})`;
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

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export interface ShipOrderRequest {
  shippingProvider: string;
  trackingCode: string;
}

export interface ReturnOrderRequest {
  reason?: string;
}

async function parseOrderError(res: Response, fallback: string): Promise<string> {
  try {
    const errData = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(errData.message) && errData.message.length > 0) {
      return errData.message.join(", ");
    }
    if (typeof errData.message === "string" && errData.message) {
      return errData.message;
    }
  } catch {
    // ignore non-json
  }
  return `${fallback} (HTTP ${res.status})`;
}

async function parseJsonOrEmpty(res: Response): Promise<Record<string, unknown>> {
  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * PATCH /api/v1/orders/:orderId/done-packing
 * Đánh dấu đơn đang PACKING đã đóng gói xong -> READY_TO_SHIP.
 */
export async function doneOrderPackingApi(
  orderId: string,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/done-packing`,
    {
      method: "PATCH",
      headers: { Accept: "application/json" },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Cập nhật đóng gói xong thất bại"));
  }
  return parseJsonOrEmpty(res);
}

/**
 * PATCH /api/v1/orders/:orderId/shipping
 * Bàn giao đơn READY_TO_SHIP cho đơn vị vận chuyển -> SHIPPING.
 */
export async function shipOrderApi(
  orderId: string,
  payload: ShipOrderRequest,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/shipping`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        shippingProvider: payload.shippingProvider.trim(),
        trackingCode: payload.trackingCode.trim(),
      }),
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Bàn giao vận chuyển thất bại"));
  }
  return parseJsonOrEmpty(res);
}

/**
 * PATCH /api/v1/orders/:orderId/delivered
 * Xác nhận đơn SHIPPING đã giao thành công -> DELIVERED.
 */
export async function deliverOrderApi(
  orderId: string,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/delivered`,
    {
      method: "PATCH",
      headers: { Accept: "application/json" },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Xác nhận đã giao thất bại"));
  }
  return parseJsonOrEmpty(res);
}

/**
 * PATCH /api/v1/orders/:orderId/return
 * Đánh dấu đơn SHIPPING bị hoàn trả -> RETURNED.
 */
export async function returnOrderApi(
  orderId: string,
  payload?: ReturnOrderRequest,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const cleanReason = payload?.reason?.trim();
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/return`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(cleanReason ? { reason: cleanReason } : {}),
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Xác nhận hoàn hàng thất bại"));
  }
  return parseJsonOrEmpty(res);
}

/**
 * GET /api/v1/orders?page=1&limit=10&order_status=...&is_online_order=...
 */
export async function fetchOrders(
  params: FetchOrdersParams = {},
  signal?: AbortSignal
): Promise<ApiGetOrdersResponse> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (typeof params.isOnlineOrder === "boolean") {
    qs.set("is_online_order", String(params.isOnlineOrder));
  }

  if (params.orderStatus) {
    qs.set("order_status", params.orderStatus);
  }

  const res = await fetchWithAuthRefresh(`/api/v1/orders?${qs.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    let message = `Không thể tải danh sách đơn hàng (HTTP ${res.status})`;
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

  const data = (await res.json()) as Partial<ApiGetOrdersResponse>;
  return {
    orders: Array.isArray(data.orders) ? data.orders : [],
    total: typeof data.total === "number" ? data.total : 0,
    page: typeof data.page === "number" ? data.page : page,
    limit: typeof data.limit === "number" ? data.limit : limit,
  };
}

export interface ApiMyOrderSummary {
  orderId: string;
  orderCode: string;
  totalAmount: string;
  trackingCode?: string | null;
}

export interface ApiGetMyOrdersResponse {
  orders: ApiMyOrderSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiMyOrderItem {
  id: string;
  orderId: string;
  skuId: string;
  productNameSnapshot: string;
  skuCodeSnapshot: string;
  colorSnapshot: string;
  sizeSnapshot: string;
  originalUnitPriceSnapshot: string;
  discountPercentSnapshot: number;
  unitPriceSnapshot: string;
  quantity: number;
}

export interface ApiMyOrderDetail {
  orderId: string;
  orderCode: string;
  channel: ApiOrderChannel;
  isOnlineOrder: boolean;
  customerId?: string;
  staffId?: string;
  confirmPackingStaffId?: string;
  donePackingStaffId?: string;
  shippingStaffId?: string;
  deliveredStaffId?: string;
  returnedStaffId?: string;
  orderStatus: ApiOrderStatus;
  paymentMethod: ApiPaymentMethod;
  paymentStatus: ApiPaymentStatus;
  totalAmount: string;
  customerNameSnapshot?: string;
  customerPhoneSnapshot?: string;
  shippingAddressSnapshot?: string;
  shippingProvider?: string;
  trackingCode?: string;
  expiresAt?: string;
  cancelOrRejectReason?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  items: ApiMyOrderItem[];
}

export interface CancelMyOrderRequest {
  reason?: string;
}

export interface CancelMyOrderResponse {
  orderId: string;
  orderStatus: ApiOrderStatus;
  paymentStatus: ApiPaymentStatus;
  reason?: string;
}

/**
 * GET /api/v1/orders/my-orders?page=1&limit=10
 * Customer lấy danh sách đơn hàng của mình (mới nhất trước).
 */
export async function fetchMyOrdersApi(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal
): Promise<ApiGetMyOrdersResponse> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/my-orders?${qs.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    }
  );

  if (!res.ok) {
    throw new Error(
      await parseOrderError(res, "Không thể tải lịch sử đơn hàng của bạn")
    );
  }

  const data = (await res.json()) as Partial<ApiGetMyOrdersResponse>;
  return {
    orders: Array.isArray(data.orders) ? data.orders : [],
    total: typeof data.total === "number" ? data.total : 0,
    page: typeof data.page === "number" ? data.page : page,
    limit: typeof data.limit === "number" ? data.limit : limit,
  };
}

/**
 * GET /api/v1/orders/my-orders/:orderId
 * Customer xem chi tiết đầy đủ một đơn hàng của mình.
 */
export async function fetchMyOrderDetailApi(
  orderId: string,
  signal?: AbortSignal
): Promise<ApiMyOrderDetail> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/my-orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    }
  );

  if (!res.ok) {
    throw new Error(
      await parseOrderError(res, "Không thể tải chi tiết đơn hàng")
    );
  }

  return (await res.json()) as ApiMyOrderDetail;
}

/**
 * PATCH /api/v1/orders/my-orders/:orderId/cancel
 * Customer tự hủy đơn hàng trước khi đóng gói
 * (PENDING_PAYMENT, PENDING_CONFIRMATION, PAID_PENDING_PROCESSING).
 */
export async function cancelMyOrderApi(
  orderId: string,
  payload?: CancelMyOrderRequest,
  signal?: AbortSignal
): Promise<CancelMyOrderResponse> {
  const cleanReason = payload?.reason?.trim();
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/my-orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(cleanReason ? { reason: cleanReason } : {}),
      signal,
    }
  );

  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Hủy đơn hàng thất bại"));
  }

  return (await res.json()) as CancelMyOrderResponse;
}

export interface CancelOrderByStaffRequest {
  orderStatus: "CANCELLED_BY_CUSTOMER" | "REJECTED_BY_SHOP";
  reason: string;
}

/**
 * PATCH /api/v1/orders/:orderId/cancel
 * Staff hủy hoặc từ chối đơn trước khi đóng gói
 * (PENDING_PAYMENT, PENDING_CONFIRMATION, PAID_PENDING_PROCESSING).
 */
export async function cancelOrderByStaffApi(
  orderId: string,
  payload: CancelOrderByStaffRequest,
  signal?: AbortSignal
): Promise<Record<string, unknown>> {
  const res = await fetchWithAuthRefresh(
    `/api/v1/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        orderStatus: payload.orderStatus,
        reason: payload.reason.trim(),
      }),
      signal,
    }
  );

  if (!res.ok) {
    throw new Error(await parseOrderError(res, "Hủy / từ chối đơn hàng thất bại"));
  }
  return parseJsonOrEmpty(res);
}
