export type CategoryId = "tops" | "outerwear" | "bottoms" | "accessories";

export type GenderTarget = "men" | "women" | "unisex";

export type SizeCode = "S" | "M" | "L" | "XL";

export type GarmentSilhouette =
  | "tee"
  | "tank"
  | "hoodie"
  | "jacket"
  | "polo"
  | "shirt"
  | "pants"
  | "shorts"
  | "jorts"
  | "bag"
  | "cap";

export interface ProductColor {
  code: string;
  name: string;
  hex: string;
  /** Danh sách ảnh sản phẩm theo màu (từ thư mục public/images/products) */
  images?: string[];
}

export interface ProductSKU {
  /** ID của SKU trên API backend (dùng khi gọi POST /api/v1/orders/online) */
  apiSkuId?: string;
  /** Định danh duy nhất: Sản phẩm + Màu + Size (VD: HN-RG01-WBK-M) */
  sku: string;
  colorCode: string;
  size: SizeCode;
  /** Tồn kho khả dụng (Khách được phép đặt / bán POS) */
  availableStock: number;
  /** Đang tạm giữ (Reserve khi khách vừa đặt COD hoặc đang chờ thanh toán QR) */
  reservedStock: number;
  /** Kho hàng lỗi (Tách biệt hoàn toàn khỏi tồn kho bán) */
  defectiveStock: number;
  /** Xóa mềm / Ngừng kinh doanh SKU (ẩn khỏi trang bán, không xóa khỏi DB) */
  isDiscontinued?: boolean;
  discontinuedReason?: string;
  discontinuedAt?: string;
}

export interface SizeChartColumns {
  lengthLabel: string;
  widthLabel: string;
  secondaryLabel: string;
}

export interface SizeChartRow {
  size: SizeCode;
  length: string;
  width: string;
  shoulderOrWaist: string;
  fitNote: string;
}

export interface ProductSpecItem {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  code: string;
  name: string;
  category: CategoryId;
  gender: GenderTarget;
  collectionSlug: string;
  collection: string;
  isEssential?: boolean;
  isHotItem?: boolean;
  price: number;
  fit: string;
  origin?: string;
  modelInfo: string;
  description: string;
  specs?: ProductSpecItem[];
  fabric: string[];
  care: string[];
  isNewDrop?: boolean;
  silhouette: GarmentSilhouette;
  colors: ProductColor[];
  skus: ProductSKU[];
  sizeColumns?: SizeChartColumns;
  sizeChart: SizeChartRow[];
  /** Xóa mềm / Ngừng kinh doanh sản phẩm (ẩn khỏi Storefront, cấm xóa cứng) */
  isDiscontinued?: boolean;
  discontinuedReason?: string;
  discontinuedAt?: string;
}

export interface CartItem {
  sku: string;
  productId: string;
  quantity: number;
  addedAt: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  streetAddress: string;
  note?: string;
}

export type AuthProviderType = "credentials" | "google" | "facebook";

export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  authProvider?: AuthProviderType;
  savedAddress?: ShippingAddress;
}

export type StaffRole = "STAFF" | "SM" | "ADMIN";

export interface StaffAccount {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
  active: boolean;
  password: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SafeStaffUser = Omit<StaffAccount, "password">;

export type OrderChannel = "ONLINE" | "POS";

export type PaymentMethod = "COD" | "QR" | "CASH";

export type OrderStatus =
  | "HOAN_TAT"
  | "CHO_THANH_TOAN_POS"
  | "CHO_XAC_NHAN"
  | "CHO_THANH_TOAN"
  | "DA_THANH_TOAN_CHO_XU_LY"
  | "DANG_CHUAN_BI_HANG"
  | "DANG_GIAO_HANG"
  | "GIAO_THANH_CONG"
  | "DA_HUY_KHACH_HUY"
  | "DA_HUY_HET_HAN"
  | "DA_HUY_SHOP_TU_CHOI"
  | "CHO_HOAN_TIEN"
  | "DA_HOAN_TIEN"
  | "DA_HOAN_TRA";

export interface OrderLineItem {
  sku: string;
  productId: string;
  productSlug: string;
  productName: string;
  silhouette: GarmentSilhouette;
  colorName: string;
  colorHex: string;
  imageUrl?: string;
  size: SizeCode;
  unitPrice: number;
  quantity: number;
}

export interface OrderStatusHistory {
  status: OrderStatus;
  timestamp: string;
  note: string;
  actorName?: string;
}

export interface PosCustomerInfo {
  isWalkIn: boolean;
  fullName: string;
  phone?: string;
  email?: string;
}

export interface OrderEmailNotification {
  sentAt: string;
  to: string;
  subject: string;
  body: string;
}

export interface OrderRefundProof {
  imageUrl: string;
  uploadedAt: string;
  note?: string;
  staffId: string;
  staffName: string;
}

export type ReturnParcelCondition = "INTACT" | "DAMAGED";

export interface OrderReturnInspection {
  imageUrl: string;
  inspectedAt: string;
  condition: ReturnParcelCondition;
  note?: string;
  staffId: string;
  staffName: string;
}

export interface Order {
  id: string;
  channel?: OrderChannel;
  userId: string;
  customerEmail?: string;
  posCustomer?: PosCustomerInfo;
  items: OrderLineItem[];
  address: ShippingAddress;
  paymentMethod: PaymentMethod;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  cashReceived?: number;
  cashChange?: number;
  status: OrderStatus;
  createdAt: string;
  qrExpiresAt?: string;
  paidAt?: string;
  cancelReason?: string;
  defectiveSku?: string;
  carrierName?: string;
  trackingCode?: string;
  handledByStaffId?: string;
  handledByStaffName?: string;
  emailNotification?: OrderEmailNotification;
  refundProof?: OrderRefundProof;
  returnInspection?: OrderReturnInspection;
  history: OrderStatusHistory[];
}

export type StockAdjustmentType =
  | "IMPORT_BATCH"
  | "DISPOSE_DEFECTIVE"
  | "STOCKTAKE_ADJUST";

export interface StockLedgerEntry {
  id: string;
  timestamp: string;
  sku: string;
  productName: string;
  colorName: string;
  size: SizeCode;
  bucket: "AVAILABLE" | "RESERVED" | "DEFECTIVE";
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string;
  voucherType?: StockAdjustmentType;
  actorName: string;
  actorRole: StaffRole | "CUSTOMER" | "SYSTEM";
}

export type StaffAuditActionType =
  | "POS_CASH_COMPLETED"
  | "POS_QR_CREATED"
  | "POS_QR_WEBHOOK_COMPLETED"
  | "ONLINE_ORDER_ACCEPTED"
  | "ONLINE_ORDER_SHIPPED"
  | "ONLINE_ORDER_DELIVERED"
  | "ONLINE_ORDER_REJECT_DEFECT"
  | "ONLINE_ORDER_REFUNDED"
  | "ONLINE_ORDER_RETURN_RECEIVED"
  | "ONLINE_ORDER_RETURN_INSPECTED"
  | "SM_PRODUCT_CREATED"
  | "SM_PRODUCT_UPDATED"
  | "SM_PRODUCT_SOFT_DELETED"
  | "SM_PRODUCT_RESTORED"
  | "SM_SKU_ADDED"
  | "SM_SKU_SOFT_DELETED"
  | "SM_SKU_RESTORED"
  | "SM_STOCK_IMPORT"
  | "SM_STOCK_DISPOSE_DEFECTIVE"
  | "SM_STOCK_STOCKTAKE"
  | "ADMIN_ACCOUNT_CREATED"
  | "ADMIN_ACCOUNT_ROLE_UPDATED"
  | "ADMIN_ACCOUNT_PASSWORD_RESET"
  | "ADMIN_ACCOUNT_LOCKED"
  | "ADMIN_ACCOUNT_UNLOCKED";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: StaffRole | "SYSTEM";
  actionType: StaffAuditActionType;
  targetId: string;
  summary: string;
  reason?: string;
  evidenceImageUrl?: string;
  evidenceLabel?: string;
}
