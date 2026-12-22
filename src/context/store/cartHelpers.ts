import { CartItem, OrderLineItem } from "@/types/store";
import { SkuLookupResult } from "./inventoryHelpers";

export interface CartMergeSummary {
  nextUserCart: CartItem[];
  mergedUnits: number;
  previousAccountUnits: number;
  totalUnits: number;
  cappedByStock: boolean;
}

/**
 * Gộp giỏ hàng tạm (guestCart) vào giỏ hàng của tài khoản Customer:
 * - Giữ nguyên toàn bộ sản phẩm đang có trong giỏ Customer.
 * - Cộng dồn số lượng nếu trùng SKU và giới hạn theo availableStock.
 */
export function computeMergedGuestCart(
  guestCart: CartItem[],
  existingAccountItems: CartItem[],
  lookupSku: (skuCode: string) => SkuLookupResult | null
): CartMergeSummary {
  const previousAccountUnits = existingAccountItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  if (guestCart.length === 0) {
    return {
      nextUserCart: existingAccountItems,
      mergedUnits: 0,
      previousAccountUnits,
      totalUnits: previousAccountUnits,
      cappedByStock: false,
    };
  }

  const nextUserCart: CartItem[] = existingAccountItems.map((item) => ({
    ...item,
  }));
  let mergedUnits = 0;
  let cappedByStock = false;

  for (const guestItem of guestCart) {
    const details = lookupSku(guestItem.sku);
    const maxAvail = details ? details.sku.availableStock : 0;
    if (maxAvail <= 0) {
      cappedByStock = true;
      continue;
    }

    const idx = nextUserCart.findIndex((i) => i.sku === guestItem.sku);
    if (idx >= 0) {
      const prevQty = nextUserCart[idx].quantity;
      const desiredQty = prevQty + guestItem.quantity;
      const finalQty = Math.min(maxAvail, desiredQty);
      if (desiredQty > maxAvail) cappedByStock = true;
      nextUserCart[idx] = {
        ...nextUserCart[idx],
        quantity: finalQty,
      };
      mergedUnits += Math.max(0, finalQty - prevQty);
    } else {
      const finalQty = Math.min(maxAvail, guestItem.quantity);
      if (guestItem.quantity > maxAvail) cappedByStock = true;
      nextUserCart.push({
        ...guestItem,
        quantity: finalQty,
      });
      mergedUnits += finalQty;
    }
  }

  const totalUnits = nextUserCart.reduce((sum, item) => sum + item.quantity, 0);

  return {
    nextUserCart,
    mergedUnits,
    previousAccountUnits,
    totalUnits,
    cappedByStock,
  };
}

/**
 * Tính toán giỏ hàng mới khi khách bấm "Mua lại" từ một đơn hàng cũ.
 */
export function computeReorderedCart(
  currentCart: CartItem[],
  orderItems: OrderLineItem[],
  lookupSku: (skuCode: string) => SkuLookupResult | null
): {
  nextCart: CartItem[];
  addedAny: number;
  outOfStockNames: string[];
} {
  const next = currentCart.map((item) => ({ ...item }));
  let addedAny = 0;
  const outOfStockNames: string[] = [];

  for (const item of orderItems) {
    const details = lookupSku(item.sku);
    const avail = details ? details.sku.availableStock : 0;
    if (avail <= 0) {
      outOfStockNames.push(`${item.productName} (${item.size})`);
      continue;
    }
    const idx = next.findIndex((c) => c.sku === item.sku);
    const qtyToAdd = Math.min(avail, item.quantity);
    if (idx >= 0) {
      next[idx] = {
        ...next[idx],
        quantity: Math.min(avail, next[idx].quantity + qtyToAdd),
      };
    } else {
      next.push({
        sku: item.sku,
        productId: item.productId,
        quantity: qtyToAdd,
        addedAt: new Date().toISOString(),
      });
    }
    addedAny += qtyToAdd;
  }

  return { nextCart: next, addedAny, outOfStockNames };
}
