"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { INITIAL_PRODUCTS } from "@/data/products";
import { DEMO_ACCOUNTS, RegisteredAccount } from "@/data/demoAccounts";
import { DEMO_STAFF_ACCOUNTS } from "@/data/demoStaff";
import { brandConfig } from "@/config/brand";
import { logoutApi, refreshTokenApi } from "@/lib/api/authApi";
import {
  AuditLogEntry,
  CartItem,
  CustomerUser,
  Order,
  OrderLineItem,
  PaymentMethod,
  PosCustomerInfo,
  Product,
  ProductColor,
  ProductSKU,
  ReturnParcelCondition,
  SafeStaffUser,
  ShippingAddress,
  StaffAccount,
  StaffRole,
  StockLedgerEntry,
} from "@/types/store";
import {
  clearResettableStoreKeys,
  readStorageJson,
  STORAGE_KEYS,
  writeStorageJson,
} from "./store/storage";
import {
  commitShippedStockInProducts,
  findSkuInProducts,
  markDefectiveStockInProducts,
  releaseReservedStockInProducts,
  reserveStockInProducts,
} from "./store/inventoryHelpers";
import {
  computeMergedGuestCart,
  computeReorderedCart,
} from "./store/cartHelpers";
import {
  buildOrderFromCart,
  computeStaffOrderTransition,
  StaffSimulationAction,
} from "./store/orderHelpers";
import {
  createPosQrSession,
  executePosCashCheckout,
  PosCartDraftItem,
  processPosQrWebhook,
} from "./store/staffPosHelpers";
import {
  executeStaffAcceptOnlineOrder,
  executeStaffConfirmRefund,
  executeStaffCreateOnlineOrder,
  executeStaffInspectReturnedOrder,
  executeStaffMarkDelivered,
  executeStaffReceiveReturnedOrder,
  executeStaffRejectOrderDefect,
  executeStaffRequestPostDeliveryReturn,
  executeStaffShipOnlineOrder,
  StaffCreateOnlineOrderDraftItem,
} from "./store/staffOnlineHelpers";
import {
  executeSmAddSku,
  executeSmAdjustStockVoucher,
  executeSmCreateProduct,
  executeSmToggleProductDiscontinued,
  executeSmToggleSkuDiscontinued,
  executeSmUpdateProduct,
  SmAddSkuInput,
  SmCreateProductInput,
  SmStockVoucherInput,
  SmUpdateProductInput,
} from "./store/storageManagerHelpers";
import {
  AdminCreateAccountInput,
  executeAdminCreateAccount,
  executeAdminResetPassword,
  executeAdminToggleAccountLock,
  executeAdminUpdateAccountRole,
} from "./store/adminHelpers";

export type {
  StaffSimulationAction,
  PosCartDraftItem,
  StaffCreateOnlineOrderDraftItem,
  SmCreateProductInput,
  SmUpdateProductInput,
  SmAddSkuInput,
  SmStockVoucherInput,
  AdminCreateAccountInput,
};

interface ActionResult {
  ok: boolean;
  message?: string;
  orderId?: string;
  role?: StaffRole;
}

export interface ToastActionLink {
  label: string;
  href: string;
}

interface StoreContextValue {
  hydrated: boolean;
  products: Product[];
  currentUser: CustomerUser | null;
  currentStaff: SafeStaffUser | null;
  staffAccounts: SafeStaffUser[];
  cart: CartItem[];
  orders: Order[];
  stockLedger: StockLedgerEntry[];
  auditLogs: AuditLogEntry[];
  recentlyViewedProducts: Product[];
  wishlistIds: string[];
  wishlistProducts: Product[];
  toastMessage: string | null;
  toastAction: ToastActionLink | null;
  dismissToast: () => void;
  showToast: (msg: string, action?: ToastActionLink | null) => void;
  trackProductView: (productId: string) => void;
  clearRecentlyViewed: () => void;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  clearWishlist: () => void;
  findSkuDetails: (skuCode: string) => {
    product: Product;
    sku: ProductSKU;
    color: ProductColor;
  } | null;
  upsertApiProduct: (product: Product) => void;
  addToCart: (
    productId: string,
    skuCode: string,
    quantity?: number
  ) => ActionResult;
  updateCartQuantity: (skuCode: string, quantity: number) => ActionResult;
  removeFromCart: (skuCode: string) => void;
  clearCart: () => void;
  // Customer Auth
  login: (email: string, password: string) => ActionResult;
  loginFromApi: (payload: {
    email?: string;
    fullName?: string;
    userId?: string;
    deviceId?: string;
    authProvider?: "credentials" | "google" | "facebook";
  }) => ActionResult;
  loginWithSocial: (provider: "google" | "facebook") => ActionResult;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    address?: string;
  }) => ActionResult;
  refreshSession: () => Promise<boolean>;
  updateCustomerProfile: (payload: {
    fullName: string;
    email: string;
    phone: string;
    savedAddress?: ShippingAddress;
  }) => ActionResult;
  logout: () => void;
  // Customer Orders
  placeOrder: (payload: {
    address: ShippingAddress;
    paymentMethod: PaymentMethod;
  }) => ActionResult;
  confirmQrPaymentWebhook: (orderId: string) => ActionResult;
  expireQrOrder: (orderId: string) => ActionResult;
  cancelOrderByCustomer: (orderId: string, reason?: string) => ActionResult;
  reorderFromOrder: (orderId: string) => ActionResult;
  simulateStaffAction: (
    orderId: string,
    action: StaffSimulationAction
  ) => ActionResult;
  // Staff Auth
  staffLogin: (email: string, password: string) => ActionResult;
  staffLoginFromApi: (payload: {
    email: string;
    fullName?: string;
    userId?: string;
    role: StaffRole;
  }) => ActionResult;
  staffLogout: () => void;
  // Staff Luồng 1: POS Bán hàng tại quầy
  posCashCheckout: (payload: {
    items: PosCartDraftItem[];
    customer: PosCustomerInfo;
    cashReceived?: number;
  }) => ActionResult;
  posCreateQrOrder: (payload: {
    items: PosCartDraftItem[];
    customer: PosCustomerInfo;
  }) => ActionResult;
  posTriggerQrWebhook: (orderId: string) => ActionResult;
  posCancelPendingQrOrder: (orderId: string) => ActionResult;
  // Staff Luồng 2: Xử lý đơn hàng Online
  staffCreateOnlineOrder: (payload: {
    items: StaffCreateOnlineOrderDraftItem[];
    address: ShippingAddress;
    customerEmail?: string;
    paymentMethod: "COD" | "QR";
    qrAlreadyPaid?: boolean;
  }) => ActionResult;
  staffAcceptOrder: (orderId: string) => ActionResult;
  staffShipOrder: (
    orderId: string,
    carrierName: string,
    trackingCode: string
  ) => ActionResult;
  staffMarkDelivered: (orderId: string) => ActionResult;
  staffRejectOrderDefect: (payload: {
    orderId: string;
    defectiveSku: string;
    defectiveQty?: number;
    reason: string;
  }) => ActionResult;
  staffConfirmRefund: (payload: {
    orderId: string;
    proofImageUrl: string;
    note?: string;
  }) => ActionResult;
  staffReceiveReturn: (orderId: string, reason?: string) => ActionResult;
  staffRequestPostDeliveryReturn: (
    orderId: string,
    reason?: string
  ) => ActionResult;
  staffInspectReturn: (payload: {
    orderId: string;
    conditionImageUrl: string;
    condition: ReturnParcelCondition;
    note?: string;
  }) => ActionResult;
  staffSeedDemoOnlineOrder: (paymentMethod: "COD" | "QR") => ActionResult;
  // Storage Manager (SM): Danh mục sản phẩm (CRUD + Soft Delete) & Phiếu điều chỉnh kho
  smCreateProduct: (input: SmCreateProductInput) => ActionResult;
  smUpdateProduct: (input: SmUpdateProductInput) => ActionResult;
  smToggleProductDiscontinued: (
    productId: string,
    discontinue: boolean,
    reason: string
  ) => ActionResult;
  smAddSku: (input: SmAddSkuInput) => ActionResult;
  smToggleSkuDiscontinued: (
    sku: string,
    discontinue: boolean,
    reason: string
  ) => ActionResult;
  smAdjustStockVoucher: (input: SmStockVoucherInput) => ActionResult;
  // Admin (Ad): Quản trị tài khoản (RBAC)
  adminCreateAccount: (input: AdminCreateAccountInput) => ActionResult;
  adminUpdateAccountRole: (
    accountId: string,
    nextRole: "STAFF" | "SM"
  ) => ActionResult;
  adminResetPassword: (accountId: string, newPassword: string) => ActionResult;
  adminToggleAccountLock: (accountId: string, reason?: string) => ActionResult;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>(DEMO_ACCOUNTS);
  const [staffAccounts, setStaffAccounts] =
    useState<StaffAccount[]>(DEMO_STAFF_ACCOUNTS);
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(null);
  const [currentStaff, setCurrentStaff] = useState<SafeStaffUser | null>(null);
  const [guestCart, setGuestCart] = useState<CartItem[]>([]);
  const [userCarts, setUserCarts] = useState<Record<string, CartItem[]>>({});
  const [orders, setOrders] = useState<Order[]>([]);
  const [stockLedger, setStockLedger] = useState<StockLedgerEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [guestWishlist, setGuestWishlist] = useState<string[]>([]);
  const [userWishlists, setUserWishlists] = useState<Record<string, string[]>>(
    {}
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<ToastActionLink | null>(null);

  const showToast = useCallback(
    (msg: string, action: ToastActionLink | null = null) => {
      setToastMessage(msg);
      setToastAction(action);
    },
    []
  );

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    setToastAction(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const savedProducts = readStorageJson<Product[]>(STORAGE_KEYS.PRODUCTS);
        if (savedProducts) {
          const baseIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));
          const mergedBase = INITIAL_PRODUCTS.map((base) => {
            const existing = savedProducts.find((p) => p.id === base.id);
            return existing ? { ...base, ...existing } : base;
          });
          const customCreated = savedProducts.filter((p) => !baseIds.has(p.id));
          setProducts([...customCreated, ...mergedBase]);
        }

        const savedAccounts = readStorageJson<RegisteredAccount[]>(
          STORAGE_KEYS.ACCOUNTS
        );
        if (savedAccounts) setAccounts(savedAccounts);

        const savedStaffAccounts = readStorageJson<StaffAccount[]>(
          STORAGE_KEYS.STAFF_ACCOUNTS
        );
        if (savedStaffAccounts) {
          const existingEmails = new Set(
            savedStaffAccounts.map((a) => a.email.toLowerCase())
          );
          const missingDefaults = DEMO_STAFF_ACCOUNTS.filter(
            (def) => !existingEmails.has(def.email.toLowerCase())
          );
          setStaffAccounts([...savedStaffAccounts, ...missingDefaults]);
        }

        const savedUser = readStorageJson<CustomerUser>(
          STORAGE_KEYS.CURRENT_USER
        );
        if (savedUser) setCurrentUser(savedUser);

        const savedStaff = readStorageJson<SafeStaffUser>(
          STORAGE_KEYS.CURRENT_STAFF
        );
        if (savedStaff) setCurrentStaff(savedStaff);

        const savedGuestCart = readStorageJson<CartItem[]>(
          STORAGE_KEYS.GUEST_CART
        );
        if (savedGuestCart) setGuestCart(savedGuestCart);

        const savedUserCarts = readStorageJson<Record<string, CartItem[]>>(
          STORAGE_KEYS.USER_CARTS
        );
        if (savedUserCarts) setUserCarts(savedUserCarts);

        const savedOrders = readStorageJson<Order[]>(STORAGE_KEYS.ORDERS);
        if (savedOrders) setOrders(savedOrders);

        const savedLedger = readStorageJson<StockLedgerEntry[]>(
          STORAGE_KEYS.STOCK_LEDGER
        );
        if (savedLedger) setStockLedger(savedLedger);

        const savedAudit = readStorageJson<AuditLogEntry[]>(
          STORAGE_KEYS.AUDIT_LOGS
        );
        if (savedAudit) setAuditLogs(savedAudit);

        const savedRecent = readStorageJson<string[]>(
          STORAGE_KEYS.RECENTLY_VIEWED
        );
        if (savedRecent) setRecentlyViewedIds(savedRecent);

        const savedGuestWishlist = readStorageJson<string[]>(
          STORAGE_KEYS.GUEST_WISHLIST
        );
        if (savedGuestWishlist) setGuestWishlist(savedGuestWishlist);

        const savedUserWishlists = readStorageJson<Record<string, string[]>>(
          STORAGE_KEYS.USER_WISHLISTS
        );
        if (savedUserWishlists) setUserWishlists(savedUserWishlists);
      } finally {
        setHydrated(true);
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // Đồng bộ thời gian thực khi mở song song 2 tab (Customer <-> Staff)
  useEffect(() => {
    const handleCrossTabSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PRODUCTS && e.newValue) {
        try {
          setProducts(JSON.parse(e.newValue) as Product[]);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        try {
          setOrders(JSON.parse(e.newValue) as Order[]);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.STOCK_LEDGER && e.newValue) {
        try {
          setStockLedger(JSON.parse(e.newValue) as StockLedgerEntry[]);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.AUDIT_LOGS && e.newValue) {
        try {
          setAuditLogs(JSON.parse(e.newValue) as AuditLogEntry[]);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.STAFF_ACCOUNTS && e.newValue) {
        try {
          setStaffAccounts(JSON.parse(e.newValue) as StaffAccount[]);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleCrossTabSync);
    return () => window.removeEventListener("storage", handleCrossTabSync);
  }, []);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.PRODUCTS, products);
  }, [hydrated, products]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.ACCOUNTS, accounts);
  }, [hydrated, accounts]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.STAFF_ACCOUNTS, staffAccounts);
  }, [hydrated, staffAccounts]);

  useEffect(() => {
    if (!hydrated) return;
    if (currentUser) {
      writeStorageJson(STORAGE_KEYS.CURRENT_USER, currentUser);
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } catch {
        // ignore
      }
    }
  }, [hydrated, currentUser]);

  useEffect(() => {
    if (!hydrated) return;
    if (currentStaff) {
      writeStorageJson(STORAGE_KEYS.CURRENT_STAFF, currentStaff);
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_STAFF);
      } catch {
        // ignore
      }
    }
  }, [hydrated, currentStaff]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.GUEST_CART, guestCart);
  }, [hydrated, guestCart]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.USER_CARTS, userCarts);
  }, [hydrated, userCarts]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.ORDERS, orders);
  }, [hydrated, orders]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.STOCK_LEDGER, stockLedger);
  }, [hydrated, stockLedger]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.AUDIT_LOGS, auditLogs);
  }, [hydrated, auditLogs]);

  useEffect(() => {
    if (hydrated)
      writeStorageJson(STORAGE_KEYS.RECENTLY_VIEWED, recentlyViewedIds);
  }, [hydrated, recentlyViewedIds]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.GUEST_WISHLIST, guestWishlist);
  }, [hydrated, guestWishlist]);

  useEffect(() => {
    if (hydrated) writeStorageJson(STORAGE_KEYS.USER_WISHLISTS, userWishlists);
  }, [hydrated, userWishlists]);

  // ==================== WISHLIST & RECENTLY VIEWED ====================
  const wishlistIds = useMemo(() => {
    if (!currentUser) return guestWishlist;
    return userWishlists[currentUser.id] ?? [];
  }, [currentUser, guestWishlist, userWishlists]);

  const wishlistProducts = useMemo(() => {
    return wishlistIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [wishlistIds, products]);

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const target = products.find((p) => p.id === productId);
      const currentlySaved = wishlistIds.includes(productId);
      const computeNext = (prev: string[]) =>
        prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [productId, ...prev];

      if (!currentUser) {
        setGuestWishlist(computeNext);
      } else {
        const uid = currentUser.id;
        setUserWishlists((prev) => ({
          ...prev,
          [uid]: computeNext(prev[uid] ?? []),
        }));
      }

      if (target) {
        if (currentlySaved) {
          showToast(`Đã bỏ "${target.name}" khỏi danh sách Yêu thích.`);
        } else {
          showToast(`Đã lưu "${target.name}" vào danh sách Yêu thích.`, {
            label: "Xem Yêu thích",
            href: "/wishlist",
          });
        }
      }
    },
    [currentUser, products, showToast, wishlistIds]
  );

  const clearWishlist = useCallback(() => {
    if (!currentUser) {
      setGuestWishlist([]);
    } else {
      const uid = currentUser.id;
      setUserWishlists((prev) => ({ ...prev, [uid]: [] }));
    }
  }, [currentUser]);

  const mergeGuestWishlistIntoUser = useCallback(
    (userId: string) => {
      if (guestWishlist.length === 0) return;
      const existing = userWishlists[userId] ?? [];
      const combined = Array.from(new Set([...guestWishlist, ...existing]));
      setUserWishlists((prev) => ({ ...prev, [userId]: combined }));
      setGuestWishlist([]);
    },
    [guestWishlist, userWishlists]
  );

  const trackProductView = useCallback((productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      if (prev[0] === productId) return prev;
      return [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
    });
  }, []);

  const upsertApiProduct = useCallback((incoming: Product) => {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === incoming.id);
      if (idx === -1) {
        return [incoming, ...prev];
      }
      const next = [...prev];
      next[idx] = incoming;
      return next;
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewedIds([]);
  }, []);

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [recentlyViewedIds, products]);

  // ==================== GIỎ HÀNG & TỒN KHO SKU ====================
  const cart = useMemo(() => {
    if (!currentUser) return guestCart;
    return userCarts[currentUser.id] ?? [];
  }, [currentUser, guestCart, userCarts]);

  const setActiveCart = useCallback(
    (updater: (prev: CartItem[]) => CartItem[]) => {
      if (!currentUser) {
        setGuestCart((prev) => updater(prev));
      } else {
        const uid = currentUser.id;
        setUserCarts((prev) => ({
          ...prev,
          [uid]: updater(prev[uid] ?? []),
        }));
      }
    },
    [currentUser]
  );

  const findSkuDetails = useCallback(
    (skuCode: string) => findSkuInProducts(products, skuCode),
    [products]
  );

  const releaseReservedStockForItems = useCallback((items: OrderLineItem[]) => {
    setProducts((prev) => releaseReservedStockInProducts(prev, items));
  }, []);

  const addToCart = useCallback(
    (productId: string, skuCode: string, quantity = 1): ActionResult => {
      const details = findSkuDetails(skuCode);
      if (!details || details.product.id !== productId) {
        return { ok: false, message: "Không tìm thấy phiên bản SKU đã chọn." };
      }
      if (details.sku.availableStock <= 0) {
        return {
          ok: false,
          message: "Phiên bản Màu/Size này hiện đã hết tồn kho khả dụng.",
        };
      }

      const existing = cart.find((item) => item.sku === skuCode);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty + quantity > details.sku.availableStock) {
        return {
          ok: false,
          message: `Chỉ còn ${details.sku.availableStock} sản phẩm khả dụng trong kho cho size ${details.sku.size}.`,
        };
      }

      setActiveCart((prev) => {
        const idx = prev.findIndex((i) => i.sku === skuCode);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: updated[idx].quantity + quantity,
          };
          return updated;
        }
        return [
          ...prev,
          {
            sku: skuCode,
            productId,
            quantity,
            addedAt: new Date().toISOString(),
          },
        ];
      });

      showToast(
        `Đã thêm ${quantity} × ${details.product.name} (${details.color.name} / Size ${details.sku.size}) vào giỏ hàng.`,
        { label: "Xem giỏ hàng", href: "/cart" }
      );
      return { ok: true };
    },
    [cart, findSkuDetails, setActiveCart, showToast]
  );

  const updateCartQuantity = useCallback(
    (skuCode: string, quantity: number): ActionResult => {
      if (quantity <= 0) {
        setActiveCart((prev) => prev.filter((i) => i.sku !== skuCode));
        return { ok: true };
      }
      const details = findSkuDetails(skuCode);
      if (!details) return { ok: false, message: "SKU không tồn tại." };
      if (quantity > details.sku.availableStock) {
        return {
          ok: false,
          message: `Tồn kho khả dụng tối đa của SKU này là ${details.sku.availableStock}.`,
        };
      }
      setActiveCart((prev) =>
        prev.map((i) => (i.sku === skuCode ? { ...i, quantity } : i))
      );
      return { ok: true };
    },
    [findSkuDetails, setActiveCart]
  );

  const removeFromCart = useCallback(
    (skuCode: string) => {
      setActiveCart((prev) => prev.filter((i) => i.sku !== skuCode));
    },
    [setActiveCart]
  );

  const clearCart = useCallback(() => {
    setActiveCart(() => []);
  }, [setActiveCart]);

  const mergeGuestCartIntoUser = useCallback(
    (userId: string) => {
      const existingAccountItems = userCarts[userId] ?? [];
      const summary = computeMergedGuestCart(
        guestCart,
        existingAccountItems,
        findSkuDetails
      );
      if (guestCart.length > 0) {
        setUserCarts((prev) => ({ ...prev, [userId]: summary.nextUserCart }));
        setGuestCart([]);
      }
      return summary;
    },
    [findSkuDetails, guestCart, userCarts]
  );

  // ==================== CUSTOMER AUTH & HỒ SƠ ====================
  const login = useCallback(
    (email: string, password: string): ActionResult => {
      const normalized = email.trim().toLowerCase();
      const found = accounts.find(
        (acc) =>
          acc.email.toLowerCase() === normalized && acc.password === password
      );
      if (!found) {
        return {
          ok: false,
          message:
            "Email hoặc mật khẩu chưa chính xác. (Tài khoản mẫu: khachhang@humble.vn / 123)",
        };
      }

      const { password: _pw, ...safeUser } = found;
      void _pw;
      const mergeInfo = mergeGuestCartIntoUser(safeUser.id);
      mergeGuestWishlistIntoUser(safeUser.id);
      setCurrentUser(safeUser);

      if (mergeInfo.mergedUnits > 0 && mergeInfo.previousAccountUnits > 0) {
        showToast(
          `Xin chào ${safeUser.fullName}! Đã gộp ${mergeInfo.mergedUnits} sản phẩm từ giỏ tạm vào giỏ tài khoản sẵn có (Tổng: ${mergeInfo.totalUnits} sản phẩm)${
            mergeInfo.cappedByStock
              ? " — một số SKU trùng đã tự căn chỉnh theo tồn kho tối đa."
              : "."
          }`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else if (mergeInfo.mergedUnits > 0) {
        showToast(
          `Xin chào ${safeUser.fullName}! Đã tự động chuyển ${mergeInfo.mergedUnits} sản phẩm từ giỏ hàng tạm vào tài khoản của bạn.`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else {
        showToast(`Đăng nhập thành công. Xin chào ${safeUser.fullName}!`);
      }

      return { ok: true };
    },
    [accounts, mergeGuestCartIntoUser, mergeGuestWishlistIntoUser, showToast]
  );

  const loginFromApi = useCallback(
    (payload: {
      email?: string;
      fullName?: string;
      userId?: string;
      deviceId?: string;
      authProvider?: "credentials" | "google" | "facebook";
    }): ActionResult => {
      const normalized = (payload.email ?? "").trim().toLowerCase();
      const resolvedName =
        payload.fullName?.trim() ||
        (normalized ? normalized.split("@")[0] : "") ||
        "Thành viên";
      const existing = accounts.find(
        (acc) =>
          (payload.userId && acc.id === payload.userId) ||
          (normalized && acc.email.toLowerCase() === normalized)
      );

      let safeUser: CustomerUser;
      if (existing) {
        const updatedAcc: RegisteredAccount = {
          ...existing,
          fullName: payload.fullName?.trim() || existing.fullName,
          email: normalized || existing.email,
          authProvider: payload.authProvider ?? existing.authProvider,
        };
        setAccounts((prev) =>
          prev.map((a) => (a.id === updatedAcc.id ? updatedAcc : a))
        );
        const { password: _pw, ...rest } = updatedAcc;
        void _pw;
        safeUser = rest;
      } else {
        const newAcc: RegisteredAccount = {
          id:
            payload.userId ||
            `cust-api-${payload.deviceId ?? Date.now().toString(36)}`,
          fullName: resolvedName,
          email: normalized,
          phone: "",
          password: "",
          authProvider: payload.authProvider,
        };
        setAccounts((prev) => [...prev, newAcc]);
        const { password: _pw, ...rest } = newAcc;
        void _pw;
        safeUser = rest;
      }

      const mergeInfo = mergeGuestCartIntoUser(safeUser.id);
      mergeGuestWishlistIntoUser(safeUser.id);
      setCurrentStaff(null);
      setCurrentUser(safeUser);

      if (mergeInfo.mergedUnits > 0 && mergeInfo.previousAccountUnits > 0) {
        showToast(
          `Xin chào ${safeUser.fullName}! Đã gộp ${mergeInfo.mergedUnits} sản phẩm từ giỏ tạm vào giỏ tài khoản sẵn có (Tổng: ${mergeInfo.totalUnits} sản phẩm).`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else if (mergeInfo.mergedUnits > 0) {
        showToast(
          `Xin chào ${safeUser.fullName}! Đã tự động chuyển ${mergeInfo.mergedUnits} sản phẩm từ giỏ hàng tạm vào tài khoản của bạn.`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else {
        showToast(`Đăng nhập thành công. Xin chào ${safeUser.fullName}!`);
      }

      return { ok: true };
    },
    [accounts, mergeGuestCartIntoUser, mergeGuestWishlistIntoUser, showToast]
  );

  const register = useCallback(
    (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      address?: string;
    }): ActionResult => {
      const normalized = payload.email.trim().toLowerCase();
      const trimmedAddress = payload.address?.trim();
      const savedAddress: ShippingAddress | undefined = trimmedAddress
        ? {
            fullName: payload.fullName.trim(),
            phone: payload.phone.trim(),
            city: "",
            district: "",
            ward: "",
            streetAddress: trimmedAddress,
          }
        : undefined;

      const existingAcc = accounts.find(
        (a) => a.email.toLowerCase() === normalized
      );

      const activeAcc: RegisteredAccount = existingAcc
        ? {
            ...existingAcc,
            fullName: payload.fullName.trim(),
            phone: payload.phone.trim(),
            password: payload.password,
            ...(savedAddress ? { savedAddress } : {}),
          }
        : {
            id: `cust-${Date.now().toString(36)}`,
            fullName: payload.fullName.trim(),
            email: normalized,
            phone: payload.phone.trim(),
            password: payload.password,
            ...(savedAddress ? { savedAddress } : {}),
          };

      setAccounts((prev) =>
        existingAcc
          ? prev.map((a) => (a.id === activeAcc.id ? activeAcc : a))
          : [...prev, activeAcc]
      );
      const { password: _pw, ...safeUser } = activeAcc;
      void _pw;

      const mergeInfo = mergeGuestCartIntoUser(safeUser.id);
      mergeGuestWishlistIntoUser(safeUser.id);
      setCurrentUser(safeUser);

      if (mergeInfo.mergedUnits > 0) {
        showToast(
          `Tạo tài khoản thành công! Đã gộp ${mergeInfo.mergedUnits} sản phẩm từ giỏ hàng tạm vào tài khoản của bạn.`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else {
        showToast(`Chào mừng ${safeUser.fullName} đến với ${brandConfig.name}!`);
      }

      return { ok: true };
    },
    [accounts, mergeGuestCartIntoUser, mergeGuestWishlistIntoUser, showToast]
  );

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      await refreshTokenApi();
      return true;
    } catch {
      return false;
    }
  }, []);

  // Tự động gọi POST /api/v1/auth/refresh-token định kỳ mỗi 12 phút (accessToken sống 15 phút)
  useEffect(() => {
    if (!hydrated || (!currentUser && !currentStaff)) return;
    const intervalId = window.setInterval(() => {
      void refreshTokenApi().catch(() => undefined);
    }, 12 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [currentStaff, currentUser, hydrated]);

  const logout = useCallback(() => {
    void logoutApi().catch(() => undefined);
    setCurrentUser(null);
    showToast("Đã đăng xuất tài khoản.");
  }, [showToast]);

  const loginWithSocial = useCallback(
    (provider: "google" | "facebook"): ActionResult => {
      const socialDefaults =
        provider === "google"
          ? {
              email: "minhkhoi.humble@gmail.com",
              fullName: "Nguyễn Minh Khôi",
              phone: "0908123456",
              providerLabel: "Google (Gmail)",
            }
          : {
              email: "minhkhoi.facebook@humble.vn",
              fullName: "Minh Khôi",
              phone: "0908123456",
              providerLabel: "Facebook",
            };

      const existing = accounts.find(
        (acc) => acc.email.toLowerCase() === socialDefaults.email.toLowerCase()
      );

      let activeAcc: RegisteredAccount;
      if (existing) {
        activeAcc = {
          ...existing,
          authProvider: existing.authProvider ?? provider,
        };
      } else {
        activeAcc = {
          id: `cust-${provider}-01`,
          fullName: socialDefaults.fullName,
          email: socialDefaults.email,
          phone: socialDefaults.phone,
          password: `${provider}-oauth`,
          authProvider: provider,
          savedAddress: {
            fullName: socialDefaults.fullName,
            phone: socialDefaults.phone,
            city: "TP. Hồ Chí Minh",
            district: "Quận 1",
            ward: "Phường Bến Nghé",
            streetAddress: "42 Nguyễn Huệ",
          },
        };
        setAccounts((prev) => [...prev, activeAcc]);
      }

      const { password: _pw, ...safeUser } = activeAcc;
      void _pw;

      const mergeInfo = mergeGuestCartIntoUser(safeUser.id);
      mergeGuestWishlistIntoUser(safeUser.id);
      setCurrentUser(safeUser);

      if (mergeInfo.mergedUnits > 0) {
        showToast(
          `Đăng nhập bằng ${socialDefaults.providerLabel} thành công! Đã gộp ${mergeInfo.mergedUnits} sản phẩm từ giỏ hàng tạm vào tài khoản.`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else {
        showToast(
          `Đăng nhập bằng ${socialDefaults.providerLabel} thành công. Xin chào ${safeUser.fullName}!`
        );
      }

      return { ok: true };
    },
    [accounts, mergeGuestCartIntoUser, mergeGuestWishlistIntoUser, showToast]
  );

  const updateCustomerProfile = useCallback(
    (payload: {
      fullName: string;
      email: string;
      phone: string;
      savedAddress?: ShippingAddress;
    }): ActionResult => {
      if (!currentUser) {
        return {
          ok: false,
          message: "Vui lòng đăng nhập để chỉnh sửa thông tin.",
        };
      }

      const cleanName = payload.fullName.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanPhone = payload.phone.trim();

      if (!cleanName || !cleanEmail || !cleanPhone) {
        return {
          ok: false,
          message: "Họ tên, Email và Số điện thoại không được để trống.",
        };
      }

      const emailConflict = accounts.some(
        (acc) =>
          acc.id !== currentUser.id && acc.email.toLowerCase() === cleanEmail
      );
      if (emailConflict) {
        return {
          ok: false,
          message: "Email này đã được sử dụng bởi một tài khoản khác.",
        };
      }

      const nextAddress: ShippingAddress | undefined = payload.savedAddress
        ? {
            fullName: cleanName,
            phone: cleanPhone,
            city: payload.savedAddress.city.trim(),
            district: payload.savedAddress.district.trim(),
            ward: payload.savedAddress.ward.trim(),
            streetAddress: payload.savedAddress.streetAddress.trim(),
            note: payload.savedAddress.note?.trim() || undefined,
          }
        : currentUser.savedAddress;

      const updatedUser: CustomerUser = {
        ...currentUser,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        savedAddress: nextAddress,
      };

      setCurrentUser(updatedUser);
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === currentUser.id
            ? {
                ...acc,
                fullName: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                savedAddress: nextAddress,
              }
            : acc
        )
      );

      showToast("Đã cập nhật thông tin cá nhân và địa chỉ thành công.");
      return { ok: true };
    },
    [accounts, currentUser, showToast]
  );

  // ==================== STAFF AUTH ====================
  const staffLogin = useCallback(
    (email: string, password: string): ActionResult => {
      const normalized = email.trim().toLowerCase();
      const found = staffAccounts.find(
        (s) => s.email.toLowerCase() === normalized && s.password === password
      );
      if (!found) {
        return {
          ok: false,
          message:
            "Email hoặc mật khẩu nhân viên chưa đúng. (Tài khoản mẫu: staff@humble.vn / 123)",
        };
      }
      if (!found.active) {
        return {
          ok: false,
          message: "Tài khoản nhân viên này đã bị khóa.",
        };
      }
      const { password: _pw, ...safeStaff } = found;
      void _pw;
      setCurrentStaff(safeStaff);
      showToast(
        `Đăng nhập thành công: ${safeStaff.fullName} (${safeStaff.code})`
      );
      return { ok: true, role: safeStaff.role };
    },
    [showToast, staffAccounts]
  );

  const staffLoginFromApi = useCallback(
    (payload: {
      email: string;
      fullName?: string;
      userId?: string;
      role: StaffRole;
    }): ActionResult => {
      const normalized = payload.email.trim().toLowerCase();
      const existing = staffAccounts.find(
        (s) => s.email.toLowerCase() === normalized
      );

      const codePrefix =
        payload.role === "ADMIN"
          ? "AD"
          : payload.role === "SM"
            ? "SM"
            : "NV";

      const safeStaff: SafeStaffUser = existing
        ? {
            id: payload.userId || existing.id,
            code: existing.code,
            fullName: payload.fullName?.trim() || existing.fullName,
            email: normalized,
            phone: existing.phone,
            role: payload.role,
            active: true,
          }
        : {
            id: payload.userId || `staff-api-${Date.now().toString(36)}`,
            code: `${codePrefix}-${(payload.userId ?? "01").slice(-4).toUpperCase()}`,
            fullName:
              payload.fullName?.trim() ||
              normalized.split("@")[0] ||
              "Nhân viên",
            email: normalized,
            phone: "",
            role: payload.role,
            active: true,
          };

      setCurrentUser(null);
      setCurrentStaff(safeStaff);
      const roleLabel =
        safeStaff.role === "ADMIN"
          ? "Admin"
          : safeStaff.role === "SM"
            ? "Storage Manager"
            : "Staff";
      showToast(`Đăng nhập ${roleLabel}: ${safeStaff.fullName}.`);
      return { ok: true, role: safeStaff.role };
    },
    [showToast, staffAccounts]
  );

  const staffLogout = useCallback(() => {
    void logoutApi().catch(() => undefined);
    setCurrentStaff(null);
    showToast("Đã đăng xuất tài khoản nội bộ.");
  }, [showToast]);

  // ==================== CUSTOMER ĐẶT HÀNG & VIETQR ====================
  const expireQrOrder = useCallback(
    (orderId: string): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };
      if (target.status !== "CHO_THANH_TOAN") {
        return {
          ok: false,
          message: "Đơn hàng không còn ở trạng thái Chờ thanh toán.",
        };
      }

      const nowIso = new Date().toISOString();
      releaseReservedStockForItems(target.items);

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "DA_HUY_HET_HAN",
                cancelReason: "Quá hạn 15 phút thanh toán mã QR.",
                history: [
                  ...o.history,
                  {
                    status: "DA_HUY_HET_HAN",
                    timestamp: nowIso,
                    note: "Nhánh phụ C.2: Hết hạn 15 phút thanh toán QR — Hệ thống tự động đóng mã QR và nhả tồn kho Tạm giữ về lại Khả dụng.",
                  },
                ],
              }
            : o
        )
      );

      showToast(
        `Đơn ${orderId} đã hết hạn thanh toán QR. Tồn kho tạm giữ đã được nhả lại.`
      );
      return { ok: true };
    },
    [orders, releaseReservedStockForItems, showToast]
  );

  useEffect(() => {
    if (!hydrated) return;
    const interval = setInterval(() => {
      const now = Date.now();
      orders.forEach((o) => {
        if (o.status === "CHO_THANH_TOAN" && o.qrExpiresAt) {
          if (now >= new Date(o.qrExpiresAt).getTime()) {
            expireQrOrder(o.id);
          }
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [hydrated, orders, expireQrOrder]);

  const placeOrder = useCallback(
    (payload: {
      address: ShippingAddress;
      paymentMethod: PaymentMethod;
    }): ActionResult => {
      if (!currentUser) {
        return {
          ok: false,
          message: "Vui lòng đăng nhập hoặc đăng ký trước khi đặt hàng.",
        };
      }

      const activeCart = userCarts[currentUser.id] ?? [];
      if (activeCart.length === 0) {
        return { ok: false, message: "Giỏ hàng của bạn đang trống." };
      }

      const built = buildOrderFromCart({
        userId: currentUser.id,
        customerEmail: currentUser.email,
        activeCart,
        address: payload.address,
        paymentMethod: payload.paymentMethod,
        lookupSku: findSkuDetails,
      });

      if (!built.ok) {
        return { ok: false, message: built.message };
      }

      const nowIso = new Date().toISOString();
      const reserveLedgers: StockLedgerEntry[] = built.lineItems.map((li) => {
        const currentAvail = findSkuDetails(li.sku)?.sku.availableStock ?? li.quantity;
        return {
          id: `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          sku: li.sku,
          productName: li.productName,
          colorName: li.colorName,
          size: li.size,
          bucket: "AVAILABLE",
          delta: -li.quantity,
          balanceAfter: Math.max(0, currentAvail - li.quantity),
          reason: `Khách đặt đơn Online ${built.order.id} — Chuyển từ Khả dụng sang Tạm giữ (Reserve)`,
          referenceId: built.order.id,
          actorName: currentUser.fullName,
          actorRole: "CUSTOMER",
        };
      });

      setProducts((prev) => reserveStockInProducts(prev, built.lineItems));
      setOrders((prev) => [built.order, ...prev]);
      setStockLedger((prev) => [...reserveLedgers, ...prev]);

      const updatedUser: CustomerUser = {
        ...currentUser,
        savedAddress: payload.address,
      };
      setCurrentUser(updatedUser);
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === currentUser.id ? { ...a, savedAddress: payload.address } : a
        )
      );
      setUserCarts((prev) => ({ ...prev, [currentUser.id]: [] }));

      return { ok: true, orderId: built.order.id };
    },
    [currentUser, findSkuDetails, userCarts]
  );

  const confirmQrPaymentWebhook = useCallback(
    (orderId: string): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };
      if (target.status !== "CHO_THANH_TOAN") {
        return {
          ok: false,
          message:
            "Đơn hàng không còn ở trạng thái Chờ thanh toán (có thể đã hết hạn hoặc đã hủy).",
        };
      }

      if (
        target.qrExpiresAt &&
        Date.now() >= new Date(target.qrExpiresAt).getTime()
      ) {
        expireQrOrder(orderId);
        return { ok: false, message: "Mã QR đã quá thời hạn 15 phút." };
      }

      const nowIso = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "DA_THANH_TOAN_CHO_XU_LY",
                paidAt: nowIso,
                history: [
                  ...o.history,
                  {
                    status: "DA_THANH_TOAN_CHO_XU_LY",
                    timestamp: nowIso,
                    note: "Cổng thanh toán gửi Webhook thành công — Hệ thống tự động chuyển sang ĐÃ THANH TOÁN - CHỜ XỬ LÝ và đẩy sang hàng đợi Staff.",
                  },
                ],
              }
            : o
        )
      );

      showToast(`Thanh toán thành công đơn ${orderId}!`);
      return { ok: true };
    },
    [expireQrOrder, orders, showToast]
  );

  const cancelOrderByCustomer = useCallback(
    (orderId: string, reason?: string): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const nowIso = new Date().toISOString();
      const cleanReason =
        reason?.trim() || "Khách hàng chủ động yêu cầu hủy đơn.";

      if (target.status === "CHO_XAC_NHAN") {
        releaseReservedStockForItems(target.items);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "DA_HUY_KHACH_HUY",
                  cancelReason: cleanReason,
                  history: [
                    ...o.history,
                    {
                      status: "DA_HUY_KHACH_HUY",
                      timestamp: nowIso,
                      note: `Khách hủy đơn COD khi đang Chờ xác nhận (${cleanReason}) — Hệ thống đã nhả Tạm giữ về lại Khả dụng.`,
                    },
                  ],
                }
              : o
          )
        );
        showToast(
          `Đã hủy đơn ${orderId} và hoàn trả số lượng tạm giữ về kho khả dụng.`
        );
        return { ok: true };
      }

      if (target.status === "CHO_THANH_TOAN") {
        releaseReservedStockForItems(target.items);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "DA_HUY_HET_HAN",
                  cancelReason: cleanReason,
                  history: [
                    ...o.history,
                    {
                      status: "DA_HUY_HET_HAN",
                      timestamp: nowIso,
                      note: `Nhánh phụ C.2: Khách hủy phiên thanh toán QR (${cleanReason}) — Đóng mã QR và nhả Tạm giữ về lại Khả dụng.`,
                    },
                  ],
                }
              : o
          )
        );
        showToast(
          `Đã đóng phiên thanh toán QR của đơn ${orderId} và nhả tồn kho tạm giữ.`
        );
        return { ok: true };
      }

      if (target.status === "DA_THANH_TOAN_CHO_XU_LY") {
        releaseReservedStockForItems(target.items);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "CHO_HOAN_TIEN",
                  cancelReason: cleanReason,
                  history: [
                    ...o.history,
                    {
                      status: "CHO_HOAN_TIEN",
                      timestamp: nowIso,
                      note: `Khách hủy đơn QR trước khi Staff nhận đơn (${cleanReason}) — Hệ thống nhả Tạm giữ về Khả dụng và chuyển sang CHỜ HOÀN TIỀN.`,
                    },
                  ],
                }
              : o
          )
        );
        showToast(
          `Đơn ${orderId} đã chuyển sang trạng thái CHỜ HOÀN TIỀN và nhả tồn kho tạm giữ.`
        );
        return { ok: true };
      }

      return {
        ok: false,
        message:
          "Nhân viên đã nhận đơn (ĐANG CHUẨN BỊ HÀNG) hoặc đơn đã sang bước tiếp theo — Quyền hủy đơn đã bị khóa.",
      };
    },
    [orders, releaseReservedStockForItems, showToast]
  );

  const reorderFromOrder = useCallback(
    (orderId: string): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng cũ." };

      const result = computeReorderedCart(cart, target.items, findSkuDetails);
      if (result.addedAny === 0) {
        return {
          ok: false,
          message:
            "Rất tiếc, các SKU trong đơn cũ hiện đã hết tồn kho khả dụng.",
        };
      }

      setActiveCart(() => result.nextCart);

      if (result.outOfStockNames.length > 0) {
        showToast(
          `Đã thêm sản phẩm còn hàng vào giỏ (một số size đã hết: ${result.outOfStockNames.join(", ")}).`,
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      } else {
        showToast(
          "Đã thêm lại toàn bộ sản phẩm vào giỏ hàng để bạn đặt đơn mới!",
          { label: "Xem giỏ hàng", href: "/cart" }
        );
      }

      return { ok: true };
    },
    [cart, findSkuDetails, orders, setActiveCart, showToast]
  );

  const simulateStaffAction = useCallback(
    (orderId: string, action: StaffSimulationAction): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const transition = computeStaffOrderTransition(target, action);
      if (!transition.ok) {
        return { ok: false, message: transition.message };
      }

      if (transition.stockEffect === "COMMIT_SHIP") {
        setProducts((prev) => commitShippedStockInProducts(prev, target.items));
      } else if (transition.stockEffect === "MARK_DEFECT") {
        setProducts((prev) => markDefectiveStockInProducts(prev, target.items));
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? transition.updatedOrder : o))
      );
      showToast(transition.toastMessage);
      return { ok: true };
    },
    [orders, showToast]
  );

  // ==================== STAFF LUỒNG 1: POS BÁN HÀNG TẠI QUẦY ====================
  const posCashCheckout = useCallback(
    (payload: {
      items: PosCartDraftItem[];
      customer: PosCustomerInfo;
      cashReceived?: number;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const res = executePosCashCheckout({
        products,
        draftItems: payload.items,
        customer: payload.customer,
        cashReceived: payload.cashReceived,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) => [res.order, ...prev]);
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã thu tiền mặt & hoàn tất đơn POS ${res.order.id}!`);
      return { ok: true, orderId: res.order.id };
    },
    [currentStaff, products, showToast]
  );

  const posCreateQrOrder = useCallback(
    (payload: {
      items: PosCartDraftItem[];
      customer: PosCustomerInfo;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const res = createPosQrSession({
        products,
        draftItems: payload.items,
        customer: payload.customer,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) => [res.order, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      return { ok: true, orderId: res.order.id };
    },
    [currentStaff, products]
  );

  const posTriggerQrWebhook = useCallback(
    (orderId: string): ActionResult => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn POS." };

      const res = processPosQrWebhook({
        products,
        targetOrder: target,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Webhook QR báo thành công! Đơn POS ${orderId} đã tự động chuyển sang HOÀN TẤT & trừ kho.`
      );
      return { ok: true, orderId };
    },
    [orders, products, showToast]
  );

  const posCancelPendingQrOrder = useCallback((orderId: string): ActionResult => {
    setOrders((prev) =>
      prev.filter(
        (o) => !(o.id === orderId && o.status === "CHO_THANH_TOAN_POS")
      )
    );
    return { ok: true };
  }, []);

  // ==================== STAFF LUỒNG 2: XỬ LÝ ĐƠN HÀNG ONLINE ====================
  const staffCreateOnlineOrder = useCallback(
    (payload: {
      items: StaffCreateOnlineOrderDraftItem[];
      address: ShippingAddress;
      customerEmail?: string;
      paymentMethod: "COD" | "QR";
      qrAlreadyPaid?: boolean;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }

      const res = executeStaffCreateOnlineOrder({
        products,
        items: payload.items,
        address: payload.address,
        customerEmail: payload.customerEmail,
        paymentMethod: payload.paymentMethod,
        qrAlreadyPaid: payload.qrAlreadyPaid,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) => [res.order, ...prev]);
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã tạo đơn Online ${res.order.id} thành công!`);
      return { ok: true, orderId: res.order.id };
    },
    [currentStaff, products, showToast]
  );

  const staffAcceptOrder = useCallback(
    (orderId: string): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffAcceptOnlineOrder({
        order: target,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Đã nhận đơn ${orderId} — Trạng thái chuyển sang ĐANG CHUẨN BỊ HÀNG (Đã khóa quyền hủy của khách).`
      );
      return { ok: true };
    },
    [currentStaff, orders, showToast]
  );

  const staffShipOrder = useCallback(
    (
      orderId: string,
      carrierName: string,
      trackingCode: string
    ): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffShipOnlineOrder({
        products,
        order: target,
        carrierName,
        trackingCode,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Đã giao đơn ${orderId} cho ĐVVC (${res.updatedOrder.trackingCode}) & chốt trừ tồn kho tạm giữ.`
      );
      return { ok: true };
    },
    [currentStaff, orders, products, showToast]
  );

  const staffMarkDelivered = useCallback(
    (orderId: string): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffMarkDelivered({
        order: target,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đơn ${orderId} đã GIAO THÀNH CÔNG và ghi nhận Doanh thu thực.`);
      return { ok: true };
    },
    [currentStaff, orders, showToast]
  );

  const staffRejectOrderDefect = useCallback(
    (payload: {
      orderId: string;
      defectiveSku: string;
      defectiveQty?: number;
      reason: string;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === payload.orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffRejectOrderDefect({
        products,
        order: target,
        defectiveSku: payload.defectiveSku,
        defectiveQty: payload.defectiveQty,
        reason: payload.reason,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.orderId ? res.updatedOrder : o))
      );
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        res.updatedOrder.status === "CHO_HOAN_TIEN"
          ? `Đã từ chối đơn QR ${payload.orderId}, chuyển hàng lỗi sang Kho lỗi và đưa vào Chờ hoàn tiền.`
          : `Đã từ chối đơn COD ${payload.orderId}, chuyển hàng lỗi sang Kho lỗi và gửi Email cho khách.`
      );
      return { ok: true };
    },
    [currentStaff, orders, products, showToast]
  );

  const staffConfirmRefund = useCallback(
    (payload: {
      orderId: string;
      proofImageUrl: string;
      note?: string;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === payload.orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffConfirmRefund({
        order: target,
        proofImageUrl: payload.proofImageUrl,
        note: payload.note,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) =>
        prev.map((o) => (o.id === payload.orderId ? res.updatedOrder : o))
      );
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Đã cập nhật ĐÃ HOÀN TIỀN đơn ${payload.orderId} và lưu ảnh chứng từ đối soát!`
      );
      return { ok: true };
    },
    [currentStaff, orders, showToast]
  );

  const staffReceiveReturn = useCallback(
    (orderId: string, reason?: string): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffReceiveReturnedOrder({
        order: target,
        reason,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        res.updatedOrder.status === "CHO_HOAN_TIEN"
          ? `Đã hủy giao đơn chuyển khoản ${orderId} — chuyển sang Chờ hoàn tiền.`
          : `Đã hủy giao đơn COD ${orderId} — chuyển sang Đơn đã hủy.`
      );
      return { ok: true };
    },
    [currentStaff, orders, showToast]
  );

  const staffRequestPostDeliveryReturn = useCallback(
    (orderId: string, reason?: string): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffRequestPostDeliveryReturn({
        order: target,
        reason,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.updatedOrder : o))
      );
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Đã tiếp nhận yêu cầu hoàn đơn ${orderId} — chuyển sang Chờ hoàn tiền.`
      );
      return { ok: true };
    },
    [currentStaff, orders, showToast]
  );

  const staffInspectReturn = useCallback(
    (payload: {
      orderId: string;
      conditionImageUrl: string;
      condition: ReturnParcelCondition;
      note?: string;
    }): ActionResult => {
      if (!currentStaff) {
        return { ok: false, message: "Vui lòng đăng nhập tài khoản Staff." };
      }
      const target = orders.find((o) => o.id === payload.orderId);
      if (!target) return { ok: false, message: "Không tìm thấy đơn hàng." };

      const res = executeStaffInspectReturnedOrder({
        products,
        order: target,
        conditionImageUrl: payload.conditionImageUrl,
        condition: payload.condition,
        note: payload.note,
        staff: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.orderId ? res.updatedOrder : o))
      );
      setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        `Đã hoàn tất kiểm định hàng hoàn & cập nhật tồn kho cho đơn ${payload.orderId}.`
      );
      return { ok: true };
    },
    [currentStaff, orders, products, showToast]
  );

  const staffSeedDemoOnlineOrder = useCallback(
    (paymentMethod: "COD" | "QR"): ActionResult => {
      const candidateProduct = products.find((p) =>
        p.skus.some((s) => s.availableStock > 0)
      );
      const candidateSku = candidateProduct?.skus.find(
        (s) => s.availableStock > 0
      );
      if (!candidateProduct || !candidateSku) {
        return { ok: false, message: "Không còn SKU khả dụng nào để tạo đơn mẫu." };
      }

      const built = buildOrderFromCart({
        userId: "cust-demo-01",
        customerEmail: "khachhang@humble.vn",
        activeCart: [
          {
            sku: candidateSku.sku,
            productId: candidateProduct.id,
            quantity: 1,
            addedAt: new Date().toISOString(),
          },
        ],
        address: {
          fullName: "Nguyễn Minh Khôi",
          phone: "0908123456",
          city: "TP. Hồ Chí Minh",
          district: "Quận 1",
          ward: "Phường Bến Nghé",
          streetAddress: "42 Nguyễn Huệ",
          note: "Đơn mẫu kiểm thử luồng Staff Online",
        },
        paymentMethod,
        lookupSku: findSkuDetails,
      });

      if (!built.ok) return built;

      const nowIso = new Date().toISOString();
      const readyOrder: Order =
        paymentMethod === "QR"
          ? {
              ...built.order,
              status: "DA_THANH_TOAN_CHO_XU_LY",
              paidAt: nowIso,
              history: [
                ...built.order.history,
                {
                  status: "DA_THANH_TOAN_CHO_XU_LY",
                  timestamp: nowIso,
                  note: "Khách đã hoàn tất chuyển khoản VietQR (Webhook xác nhận) — Đẩy sang Luồng 2 của Staff.",
                },
              ],
            }
          : built.order;

      setProducts((prev) => reserveStockInProducts(prev, built.lineItems));
      setOrders((prev) => [readyOrder, ...prev]);
      showToast(
        `Đã tạo nhanh đơn Online mẫu ${readyOrder.id} (${paymentMethod === "COD" ? "COD - CHỜ XÁC NHẬN" : "QR - ĐÃ THANH TOÁN CHỜ XỬ LÝ"})!`
      );
      return { ok: true, orderId: readyOrder.id };
    },
    [findSkuDetails, products, showToast]
  );

  // ==================== STORAGE MANAGER (SM) ====================
  const smCreateProduct = useCallback(
    (input: SmCreateProductInput): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmCreateProduct({
        products,
        input,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      if (res.ledgerEntries.length > 0) {
        setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      }
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã thêm mới sản phẩm "${res.product.name}" (${res.product.code}).`);
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  const smUpdateProduct = useCallback(
    (input: SmUpdateProductInput): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmUpdateProduct({
        products,
        input,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast("Đã cập nhật thông tin sản phẩm & ghi Audit Log.");
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  const smToggleProductDiscontinued = useCallback(
    (productId: string, discontinue: boolean, reason: string): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmToggleProductDiscontinued({
        products,
        productId,
        discontinue,
        reason,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        discontinue
          ? "Đã xóa mềm (ngừng kinh doanh) sản phẩm — ẩn khỏi trang bán hàng."
          : "Đã khôi phục kinh doanh sản phẩm."
      );
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  const smAddSku = useCallback(
    (input: SmAddSkuInput): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmAddSku({
        products,
        input,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      if (res.ledgerEntries.length > 0) {
        setStockLedger((prev) => [...res.ledgerEntries, ...prev]);
      }
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã thêm SKU mới ${res.skuCode}.`);
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  const smToggleSkuDiscontinued = useCallback(
    (sku: string, discontinue: boolean, reason: string): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmToggleSkuDiscontinued({
        products,
        sku,
        discontinue,
        reason,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        discontinue
          ? `Đã xóa mềm SKU ${sku} (ẩn khỏi trang bán).`
          : `Đã khôi phục SKU ${sku}.`
      );
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  const smAdjustStockVoucher = useCallback(
    (input: SmStockVoucherInput): ActionResult => {
      if (!currentStaff || (currentStaff.role !== "SM" && currentStaff.role !== "ADMIN")) {
        return { ok: false, message: "Yêu cầu quyền Storage Manager." };
      }
      const res = executeSmAdjustStockVoucher({
        products,
        input,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setProducts(res.nextProducts);
      setStockLedger((prev) => [res.ledgerEntry, ...prev]);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã ghi nhận phiếu kho ${res.voucherCode} & cập nhật sổ cái.`);
      return { ok: true };
    },
    [currentStaff, products, showToast]
  );

  // ==================== ADMIN (RBAC) ====================
  const safeStaffAccounts = useMemo<SafeStaffUser[]>(
    () =>
      staffAccounts.map((acc) => {
        const { password: _pw, ...safe } = acc;
        void _pw;
        return safe;
      }),
    [staffAccounts]
  );

  const adminCreateAccount = useCallback(
    (input: AdminCreateAccountInput): ActionResult => {
      if (!currentStaff || currentStaff.role !== "ADMIN") {
        return { ok: false, message: "Yêu cầu quyền Admin." };
      }
      const res = executeAdminCreateAccount({
        accounts: staffAccounts,
        input,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setStaffAccounts(res.nextAccounts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(`Đã tạo tài khoản ${res.created.fullName} (${res.created.role}).`);
      return { ok: true };
    },
    [currentStaff, showToast, staffAccounts]
  );

  const adminUpdateAccountRole = useCallback(
    (accountId: string, nextRole: "STAFF" | "SM"): ActionResult => {
      if (!currentStaff || currentStaff.role !== "ADMIN") {
        return { ok: false, message: "Yêu cầu quyền Admin." };
      }
      const res = executeAdminUpdateAccountRole({
        accounts: staffAccounts,
        accountId,
        nextRole,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setStaffAccounts(res.nextAccounts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast("Đã cập nhật phân quyền tài khoản.");
      return { ok: true };
    },
    [currentStaff, showToast, staffAccounts]
  );

  const adminResetPassword = useCallback(
    (accountId: string, newPassword: string): ActionResult => {
      if (!currentStaff || currentStaff.role !== "ADMIN") {
        return { ok: false, message: "Yêu cầu quyền Admin." };
      }
      const res = executeAdminResetPassword({
        accounts: staffAccounts,
        accountId,
        newPassword,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setStaffAccounts(res.nextAccounts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast("Đã cấp lại mật khẩu cho tài khoản.");
      return { ok: true };
    },
    [currentStaff, showToast, staffAccounts]
  );

  const adminToggleAccountLock = useCallback(
    (accountId: string, reason?: string): ActionResult => {
      if (!currentStaff || currentStaff.role !== "ADMIN") {
        return { ok: false, message: "Yêu cầu quyền Admin." };
      }
      const res = executeAdminToggleAccountLock({
        accounts: staffAccounts,
        accountId,
        reason,
        actor: currentStaff,
      });
      if (!res.ok) return res;

      setStaffAccounts(res.nextAccounts);
      setAuditLogs((prev) => [res.auditEntry, ...prev]);
      showToast(
        res.locked ? "Đã khóa tài khoản nhân sự." : "Đã mở khóa tài khoản nhân sự."
      );
      return { ok: true };
    },
    [currentStaff, showToast, staffAccounts]
  );

  const resetDemoData = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setOrders([]);
    setStockLedger([]);
    setAuditLogs([]);
    setGuestCart([]);
    setUserCarts({});
    setRecentlyViewedIds([]);
    setGuestWishlist([]);
    setUserWishlists({});
    clearResettableStoreKeys();
    showToast("Đã khôi phục tồn kho SKU và làm mới dữ liệu cửa hàng.");
  }, [showToast]);

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      products,
      currentUser,
      currentStaff,
      staffAccounts: safeStaffAccounts,
      cart,
      orders,
      stockLedger,
      auditLogs,
      recentlyViewedProducts,
      wishlistIds,
      wishlistProducts,
      toastMessage,
      toastAction,
      dismissToast,
      showToast,
      trackProductView,
      clearRecentlyViewed,
      isInWishlist,
      toggleWishlist,
      clearWishlist,
      findSkuDetails,
      upsertApiProduct,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      login,
      loginFromApi,
      loginWithSocial,
      register,
      refreshSession,
      updateCustomerProfile,
      logout,
      placeOrder,
      confirmQrPaymentWebhook,
      expireQrOrder,
      cancelOrderByCustomer,
      reorderFromOrder,
      simulateStaffAction,
      staffLogin,
      staffLoginFromApi,
      staffLogout,
      posCashCheckout,
      posCreateQrOrder,
      posTriggerQrWebhook,
      posCancelPendingQrOrder,
      staffCreateOnlineOrder,
      staffAcceptOrder,
      staffShipOrder,
      staffMarkDelivered,
      staffRejectOrderDefect,
      staffConfirmRefund,
      staffReceiveReturn,
      staffRequestPostDeliveryReturn,
      staffInspectReturn,
      staffSeedDemoOnlineOrder,
      smCreateProduct,
      smUpdateProduct,
      smToggleProductDiscontinued,
      smAddSku,
      smToggleSkuDiscontinued,
      smAdjustStockVoucher,
      adminCreateAccount,
      adminUpdateAccountRole,
      adminResetPassword,
      adminToggleAccountLock,
      resetDemoData,
    }),
    [
      hydrated,
      products,
      currentUser,
      currentStaff,
      safeStaffAccounts,
      cart,
      orders,
      stockLedger,
      auditLogs,
      recentlyViewedProducts,
      wishlistIds,
      wishlistProducts,
      toastMessage,
      toastAction,
      dismissToast,
      showToast,
      trackProductView,
      clearRecentlyViewed,
      isInWishlist,
      toggleWishlist,
      clearWishlist,
      findSkuDetails,
      upsertApiProduct,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      login,
      loginFromApi,
      loginWithSocial,
      register,
      refreshSession,
      updateCustomerProfile,
      logout,
      placeOrder,
      confirmQrPaymentWebhook,
      expireQrOrder,
      cancelOrderByCustomer,
      reorderFromOrder,
      simulateStaffAction,
      staffLogin,
      staffLoginFromApi,
      staffLogout,
      posCashCheckout,
      posCreateQrOrder,
      posTriggerQrWebhook,
      posCancelPendingQrOrder,
      staffCreateOnlineOrder,
      staffAcceptOrder,
      staffShipOrder,
      staffMarkDelivered,
      staffRejectOrderDefect,
      staffConfirmRefund,
      staffReceiveReturn,
      staffRequestPostDeliveryReturn,
      staffInspectReturn,
      staffSeedDemoOnlineOrder,
      smCreateProduct,
      smUpdateProduct,
      smToggleProductDiscontinued,
      smAddSku,
      smToggleSkuDiscontinued,
      smAdjustStockVoucher,
      adminCreateAccount,
      adminUpdateAccountRole,
      adminResetPassword,
      adminToggleAccountLock,
      resetDemoData,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore phải được sử dụng bên trong StoreProvider");
  }
  return ctx;
}
