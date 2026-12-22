/**
 * Quản lý khóa lưu trữ và đọc/ghi an toàn với localStorage.
 */
export const STORAGE_KEYS = {
  PRODUCTS: "humble_narcissist_products_v5",
  ACCOUNTS: "humble_narcissist_accounts_v2",
  CURRENT_USER: "humble_narcissist_current_user_v2",
  STAFF_ACCOUNTS: "humble_narcissist_staff_accounts_v1",
  CURRENT_STAFF: "humble_narcissist_current_staff_v1",
  GUEST_CART: "humble_narcissist_guest_cart_v2",
  USER_CARTS: "humble_narcissist_user_carts_v2",
  ORDERS: "humble_narcissist_orders_v2",
  STOCK_LEDGER: "humble_narcissist_stock_ledger_v1",
  AUDIT_LOGS: "humble_narcissist_audit_logs_v1",
  RECENTLY_VIEWED: "humble_narcissist_recently_viewed_v2",
  GUEST_WISHLIST: "humble_narcissist_guest_wishlist_v1",
  USER_WISHLISTS: "humble_narcissist_user_wishlists_v1",
} as const;

export function readStorageJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeStorageJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage hoặc hết dung lượng
  }
}

export function clearResettableStoreKeys(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.STOCK_LEDGER);
    localStorage.removeItem(STORAGE_KEYS.AUDIT_LOGS);
    localStorage.removeItem(STORAGE_KEYS.GUEST_CART);
    localStorage.removeItem(STORAGE_KEYS.USER_CARTS);
    localStorage.removeItem(STORAGE_KEYS.RECENTLY_VIEWED);
    localStorage.removeItem(STORAGE_KEYS.GUEST_WISHLIST);
    localStorage.removeItem(STORAGE_KEYS.USER_WISHLISTS);
  } catch {
    // ignore
  }
}
