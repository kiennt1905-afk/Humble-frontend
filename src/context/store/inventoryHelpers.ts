import {
  OrderLineItem,
  Product,
  ProductColor,
  ProductSKU,
} from "@/types/store";

export interface SkuLookupResult {
  product: Product;
  sku: ProductSKU;
  color: ProductColor;
}

/**
 * Tra cứu chi tiết Sản phẩm + SKU + Màu sắc từ mã SKU.
 */
export function findSkuInProducts(
  products: Product[],
  skuCode: string
): SkuLookupResult | null {
  for (const product of products) {
    const sku = product.skus.find((s) => s.sku === skuCode);
    if (sku) {
      const color =
        product.colors.find((c) => c.code === sku.colorCode) ??
        product.colors[0];
      return { product, sku, color };
    }
  }
  return null;
}

/**
 * Chuyển tồn kho từ Khả dụng (availableStock) sang Tạm giữ (reservedStock) khi khách tạo đơn.
 */
export function reserveStockInProducts(
  products: Product[],
  lineItems: OrderLineItem[]
): Product[] {
  return products.map((prod) => {
    const matching = lineItems.filter((li) => li.productId === prod.id);
    if (matching.length === 0) return prod;
    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const item = matching.find((li) => li.sku === s.sku);
        if (!item) return s;
        return {
          ...s,
          availableStock: s.availableStock - item.quantity,
          reservedStock: s.reservedStock + item.quantity,
        };
      }),
    };
  });
}

/**
 * Nhả tồn kho Tạm giữ (reservedStock) về lại Khả dụng (availableStock) khi đơn bị hủy hoặc hết hạn QR.
 */
export function releaseReservedStockInProducts(
  products: Product[],
  items: OrderLineItem[]
): Product[] {
  return products.map((prod) => {
    const matchingItems = items.filter((i) => i.productId === prod.id);
    if (matchingItems.length === 0) return prod;
    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matchingItems.find((i) => i.sku === s.sku);
        if (!found) return s;
        return {
          ...s,
          availableStock: s.availableStock + found.quantity,
          reservedStock: Math.max(0, s.reservedStock - found.quantity),
        };
      }),
    };
  });
}

/**
 * Chốt trừ tồn kho Tạm giữ khi Staff bàn giao đơn cho đơn vị vận chuyển.
 */
export function commitShippedStockInProducts(
  products: Product[],
  items: OrderLineItem[]
): Product[] {
  return products.map((prod) => {
    const matching = items.filter((i) => i.productId === prod.id);
    if (matching.length === 0) return prod;
    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matching.find((i) => i.sku === s.sku);
        if (!found) return s;
        return {
          ...s,
          reservedStock: Math.max(0, s.reservedStock - found.quantity),
        };
      }),
    };
  });
}

/**
 * Chuyển 1 sản phẩm lỗi sang Kho hàng lỗi (defectiveStock) và hoàn phần còn lại về Khả dụng (Nhánh S.2.1).
 */
export function markDefectiveStockInProducts(
  products: Product[],
  items: OrderLineItem[]
): Product[] {
  const firstSku = items[0]?.sku;
  return products.map((prod) => {
    const matching = items.filter((i) => i.productId === prod.id);
    if (matching.length === 0) return prod;
    return {
      ...prod,
      skus: prod.skus.map((s) => {
        const found = matching.find((i) => i.sku === s.sku);
        if (!found) return s;
        const defectCount = s.sku === firstSku ? 1 : 0;
        const returnToAvail = Math.max(0, found.quantity - defectCount);
        return {
          ...s,
          availableStock: s.availableStock + returnToAvail,
          reservedStock: Math.max(0, s.reservedStock - found.quantity),
          defectiveStock: s.defectiveStock + defectCount,
        };
      }),
    };
  });
}
