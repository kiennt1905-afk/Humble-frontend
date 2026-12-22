import { brandConfig } from "@/config/brand";
import {
  AuditLogEntry,
  CategoryId,
  GarmentSilhouette,
  GenderTarget,
  Product,
  SafeStaffUser,
  SizeCode,
  StockAdjustmentType,
  StockLedgerEntry,
} from "@/types/store";

export interface SmCreateProductInput {
  code: string;
  name: string;
  category: CategoryId;
  gender: GenderTarget;
  collectionSlug: string;
  price: number;
  fit: string;
  description: string;
  colorName: string;
  colorCode: string;
  colorHex: string;
  imageUrl?: string;
  sizes: Array<{ size: SizeCode; initialStock: number }>;
  fabric?: string[];
  care?: string[];
}

export interface SmUpdateProductInput {
  productId: string;
  name: string;
  price: number;
  category: CategoryId;
  gender: GenderTarget;
  collectionSlug: string;
  fit: string;
  description: string;
  imageUrl?: string;
  reason?: string;
}

export interface SmAddSkuInput {
  productId: string;
  colorName: string;
  colorCode: string;
  colorHex: string;
  size: SizeCode;
  initialStock: number;
  imageUrl?: string;
}

export interface SmStockVoucherInput {
  sku: string;
  voucherType: StockAdjustmentType;
  /** Ngăn kho áp dụng (cho STOCKTAKE_ADJUST: AVAILABLE | DEFECTIVE) */
  bucket?: "AVAILABLE" | "DEFECTIVE";
  /**
   * - IMPORT_BATCH: số dương (> 0)
   * - DISPOSE_DEFECTIVE: số lượng xuất hủy (> 0, hệ thống tự trừ -qty)
   * - STOCKTAKE_ADJUST: độ lệch có dấu (+ hoặc -, khác 0)
   */
  delta: number;
  reason: string;
}

function slugifyText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function defaultSilhouetteForCategory(category: CategoryId): GarmentSilhouette {
  if (category === "bottoms") return "pants";
  if (category === "outerwear") return "jacket";
  if (category === "accessories") return "bag";
  return "tee";
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/**
 * SM thêm mới Sản phẩm kèm danh sách SKU khởi tạo.
 */
export function executeSmCreateProduct(params: {
  products: Product[];
  input: SmCreateProductInput;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      product: Product;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, input, actor } = params;

  const cleanCode = input.code.trim().toUpperCase().replace(/\s+/g, "-");
  const cleanName = input.name.trim();
  const cleanColorCode = input.colorCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5);
  const cleanColorName = input.colorName.trim() || "Black";

  if (!cleanCode || !cleanName) {
    return { ok: false, message: "Vui lòng nhập mã sản phẩm và tên sản phẩm." };
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return { ok: false, message: "Giá bán phải lớn hơn 0." };
  }
  if (!cleanColorCode) {
    return { ok: false, message: "Vui lòng nhập mã màu hợp lệ (VD: BLK, WHT)." };
  }
  if (input.sizes.length === 0) {
    return { ok: false, message: "Vui lòng chọn ít nhất 1 size cho sản phẩm." };
  }

  if (products.some((p) => p.code.toUpperCase() === cleanCode)) {
    return { ok: false, message: `Mã sản phẩm ${cleanCode} đã tồn tại.` };
  }

  const colMeta =
    brandConfig.collections.find((c) => c.slug === input.collectionSlug) ??
    brandConfig.collections[0];

  const baseSlug = slugifyText(cleanName) || cleanCode.toLowerCase();
  const slug = products.some((p) => p.slug === baseSlug)
    ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`
    : baseSlug;

  const nowIso = new Date().toISOString();
  const voucherRef = `PN-${Math.floor(100000 + Math.random() * 900000)}`;
  const ledgerEntries: StockLedgerEntry[] = [];

  const existingSkus = new Set(
    products.flatMap((p) => p.skus.map((s) => s.sku.toUpperCase()))
  );

  const skus = input.sizes.map(({ size, initialStock }) => {
    const qty = Math.max(0, Math.floor(initialStock || 0));
    const skuCode = `${cleanCode}-${cleanColorCode}-${size}`;
    return { skuCode, size, qty };
  });

  for (const s of skus) {
    if (existingSkus.has(s.skuCode.toUpperCase())) {
      return { ok: false, message: `Mã SKU ${s.skuCode} đã tồn tại trong kho.` };
    }
  }

  const newProduct: Product = {
    id: makeUid("prod"),
    slug,
    code: cleanCode,
    name: cleanName,
    category: input.category,
    gender: input.gender,
    collectionSlug: colMeta.slug,
    collection: colMeta.name,
    price: Math.round(input.price),
    fit: input.fit.trim() || "Regular Fit",
    origin: "Designed & Made in Vietnam",
    modelInfo: "Studio Sample",
    description:
      input.description.trim() ||
      "Thiết kế tối giản đương đại từ HUMBLE NARCISSIST.",
    fabric: input.fabric?.length
      ? input.fabric
      : ["Cotton định lượng cao cấp, đứng phom tự nhiên."],
    care: input.care?.length
      ? input.care
      : ["Giặt máy nước lạnh chế độ nhẹ, lộn trái khi giặt."],
    isNewDrop: true,
    silhouette: defaultSilhouetteForCategory(input.category),
    colors: [
      {
        code: cleanColorCode,
        name: cleanColorName,
        hex: input.colorHex || "#141413",
        images: input.imageUrl?.trim() ? [input.imageUrl.trim()] : [],
      },
    ],
    skus: skus.map((s) => ({
      sku: s.skuCode,
      colorCode: cleanColorCode,
      size: s.size,
      availableStock: s.qty,
      reservedStock: 0,
      defectiveStock: 0,
    })),
    sizeChart: [
      {
        size: "S",
        length: "66 cm",
        width: "50 cm",
        shoulderOrWaist: "44 cm",
        fitNote: "1m58 - 1m68 / 48 - 58kg",
      },
      {
        size: "M",
        length: "68 cm",
        width: "52 cm",
        shoulderOrWaist: "46 cm",
        fitNote: "1m68 - 1m75 / 58 - 68kg",
      },
      {
        size: "L",
        length: "70 cm",
        width: "55 cm",
        shoulderOrWaist: "48 cm",
        fitNote: "1m74 - 1m82 / 68 - 78kg",
      },
      {
        size: "XL",
        length: "72 cm",
        width: "58 cm",
        shoulderOrWaist: "50 cm",
        fitNote: "1m80 - 1m88 / 78 - 88kg",
      },
    ],
  };

  for (const s of skus) {
    if (s.qty > 0) {
      ledgerEntries.push({
        id: makeUid("led"),
        timestamp: nowIso,
        sku: s.skuCode,
        productName: newProduct.name,
        colorName: cleanColorName,
        size: s.size,
        bucket: "AVAILABLE",
        delta: s.qty,
        balanceAfter: s.qty,
        reason: `Phiếu nhập lô khởi tạo sản phẩm mới (${voucherRef})`,
        referenceId: voucherRef,
        voucherType: "IMPORT_BATCH",
        actorName: actor.fullName,
        actorRole: actor.role,
      });
    }
  }

  const totalInitUnits = skus.reduce((acc, s) => acc + s.qty, 0);
  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "SM_PRODUCT_CREATED",
    targetId: newProduct.code,
    summary: `Thêm mới sản phẩm "${newProduct.name}" (${newProduct.code}) với ${skus.length} SKU, tổng tồn khởi tạo ${totalInitUnits} chiếc.`,
  };

  return {
    ok: true,
    product: newProduct,
    nextProducts: [newProduct, ...products],
    ledgerEntries,
    auditEntry,
  };
}

/**
 * SM chỉnh sửa thông tin mô tả, giá bán, danh mục sản phẩm (không sửa đè tồn kho).
 */
export function executeSmUpdateProduct(params: {
  products: Product[];
  input: SmUpdateProductInput;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      nextProducts: Product[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, input, actor } = params;
  const target = products.find((p) => p.id === input.productId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy sản phẩm." };
  }

  const cleanName = input.name.trim();
  if (!cleanName) {
    return { ok: false, message: "Tên sản phẩm không được để trống." };
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return { ok: false, message: "Giá bán phải lớn hơn 0." };
  }

  const colMeta =
    brandConfig.collections.find((c) => c.slug === input.collectionSlug) ??
    brandConfig.collections[0];

  const changes: string[] = [];
  if (target.name !== cleanName) {
    changes.push(`Tên: "${target.name}" → "${cleanName}"`);
  }
  if (target.price !== Math.round(input.price)) {
    changes.push(
      `Giá: ${target.price.toLocaleString("vi-VN")}đ → ${Math.round(input.price).toLocaleString("vi-VN")}đ`
    );
  }
  if (target.category !== input.category) {
    changes.push(`Danh mục: ${target.category} → ${input.category}`);
  }
  if (target.description !== input.description.trim()) {
    changes.push("Cập nhật mô tả sản phẩm");
  }
  if (input.imageUrl?.trim() && input.imageUrl.trim() !== target.colors[0]?.images?.[0]) {
    changes.push("Cập nhật ảnh sản phẩm");
  }

  const nextColors =
    input.imageUrl?.trim() && target.colors.length > 0
      ? target.colors.map((c, idx) =>
          idx === 0
            ? {
                ...c,
                images: [
                  input.imageUrl!.trim(),
                  ...(c.images ?? []).filter((img) => img !== input.imageUrl!.trim()),
                ],
              }
            : c
        )
      : target.colors;

  const updated: Product = {
    ...target,
    name: cleanName,
    price: Math.round(input.price),
    category: input.category,
    gender: input.gender,
    collectionSlug: colMeta.slug,
    collection: colMeta.name,
    fit: input.fit.trim() || target.fit,
    description: input.description.trim() || target.description,
    colors: nextColors,
  };

  const nowIso = new Date().toISOString();
  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "SM_PRODUCT_UPDATED",
    targetId: target.code,
    reason: input.reason?.trim() || undefined,
    summary: `Chỉnh sửa sản phẩm "${updated.name}" (${target.code})${
      changes.length > 0 ? `: ${changes.join("; ")}` : ""
    }.`,
  };

  return {
    ok: true,
    nextProducts: products.map((p) => (p.id === target.id ? updated : p)),
    auditEntry,
  };
}

/**
 * SM Xóa mềm (Ngừng kinh doanh) hoặc Khôi phục sản phẩm — CẤM xóa cứng khỏi database.
 */
export function executeSmToggleProductDiscontinued(params: {
  products: Product[];
  productId: string;
  discontinue: boolean;
  reason: string;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      nextProducts: Product[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, productId, discontinue, reason, actor } = params;
  const target = products.find((p) => p.id === productId);
  if (!target) return { ok: false, message: "Không tìm thấy sản phẩm." };

  const cleanReason = reason.trim();
  if (!cleanReason) {
    return {
      ok: false,
      message: discontinue
        ? "Bắt buộc nhập lý do ngừng kinh doanh (xóa mềm) sản phẩm."
        : "Vui lòng nhập lý do khôi phục kinh doanh sản phẩm.",
    };
  }

  const nowIso = new Date().toISOString();
  const nextProducts = products.map((p) =>
    p.id === productId
      ? {
          ...p,
          isDiscontinued: discontinue,
          discontinuedReason: discontinue ? cleanReason : undefined,
          discontinuedAt: discontinue ? nowIso : undefined,
        }
      : p
  );

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: discontinue ? "SM_PRODUCT_SOFT_DELETED" : "SM_PRODUCT_RESTORED",
    targetId: target.code,
    reason: cleanReason,
    summary: discontinue
      ? `Xóa mềm (Ngừng kinh doanh) sản phẩm "${target.name}" (${target.code}) — Ẩn khỏi trang bán hàng, giữ nguyên dữ liệu kho.`
      : `Khôi phục kinh doanh sản phẩm "${target.name}" (${target.code}).`,
  };

  return { ok: true, nextProducts, auditEntry };
}

/**
 * SM thêm SKU mới cho sản phẩm hiện có.
 */
export function executeSmAddSku(params: {
  products: Product[];
  input: SmAddSkuInput;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      skuCode: string;
      nextProducts: Product[];
      ledgerEntries: StockLedgerEntry[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, input, actor } = params;
  const target = products.find((p) => p.id === input.productId);
  if (!target) return { ok: false, message: "Không tìm thấy sản phẩm." };

  const cleanColorCode = input.colorCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5);
  if (!cleanColorCode) {
    return { ok: false, message: "Mã màu không hợp lệ." };
  }

  const skuCode = `${target.code}-${cleanColorCode}-${input.size}`;
  const duplicate = products.some((p) =>
    p.skus.some((s) => s.sku.toUpperCase() === skuCode.toUpperCase())
  );
  if (duplicate) {
    return { ok: false, message: `SKU ${skuCode} đã tồn tại.` };
  }

  const qty = Math.max(0, Math.floor(input.initialStock || 0));
  const nowIso = new Date().toISOString();
  const hasColor = target.colors.some((c) => c.code === cleanColorCode);
  const colorName =
    target.colors.find((c) => c.code === cleanColorCode)?.name ??
    (input.colorName.trim() || cleanColorCode);

  const nextColors = hasColor
    ? target.colors
    : [
        ...target.colors,
        {
          code: cleanColorCode,
          name: colorName,
          hex: input.colorHex || "#141413",
          images: input.imageUrl?.trim() ? [input.imageUrl.trim()] : [],
        },
      ];

  const nextProducts = products.map((p) =>
    p.id === target.id
      ? {
          ...p,
          colors: nextColors,
          skus: [
            ...p.skus,
            {
              sku: skuCode,
              colorCode: cleanColorCode,
              size: input.size,
              availableStock: qty,
              reservedStock: 0,
              defectiveStock: 0,
            },
          ],
        }
      : p
  );

  const ledgerEntries: StockLedgerEntry[] = [];
  if (qty > 0) {
    const voucherRef = `PN-${Math.floor(100000 + Math.random() * 900000)}`;
    ledgerEntries.push({
      id: makeUid("led"),
      timestamp: nowIso,
      sku: skuCode,
      productName: target.name,
      colorName,
      size: input.size,
      bucket: "AVAILABLE",
      delta: qty,
      balanceAfter: qty,
      reason: `Phiếu nhập lô khởi tạo SKU mới (${voucherRef})`,
      referenceId: voucherRef,
      voucherType: "IMPORT_BATCH",
      actorName: actor.fullName,
      actorRole: actor.role,
    });
  }

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "SM_SKU_ADDED",
    targetId: skuCode,
    summary: `Thêm mới SKU ${skuCode} (${target.name} • ${colorName} • Size ${input.size}), tồn khởi tạo ${qty}.`,
  };

  return { ok: true, skuCode, nextProducts, ledgerEntries, auditEntry };
}

/**
 * SM Xóa mềm / Khôi phục từng SKU (ẩn khỏi trang bán, không xóa khỏi DB).
 */
export function executeSmToggleSkuDiscontinued(params: {
  products: Product[];
  sku: string;
  discontinue: boolean;
  reason: string;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      nextProducts: Product[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, sku, discontinue, reason, actor } = params;
  const cleanReason = reason.trim();
  if (!cleanReason) {
    return { ok: false, message: "Bắt buộc nhập lý do thực hiện thao tác." };
  }

  let matchedProductName = "";
  let found = false;
  const nowIso = new Date().toISOString();

  const nextProducts = products.map((p) => {
    if (!p.skus.some((s) => s.sku === sku)) return p;
    found = true;
    matchedProductName = p.name;
    return {
      ...p,
      skus: p.skus.map((s) =>
        s.sku === sku
          ? {
              ...s,
              isDiscontinued: discontinue,
              discontinuedReason: discontinue ? cleanReason : undefined,
              discontinuedAt: discontinue ? nowIso : undefined,
            }
          : s
      ),
    };
  });

  if (!found) return { ok: false, message: `Không tìm thấy SKU ${sku}.` };

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: discontinue ? "SM_SKU_SOFT_DELETED" : "SM_SKU_RESTORED",
    targetId: sku,
    reason: cleanReason,
    summary: discontinue
      ? `Xóa mềm SKU ${sku} (${matchedProductName}) — Ngừng bán biến thể này.`
      : `Khôi phục kinh doanh SKU ${sku} (${matchedProductName}).`,
  };

  return { ok: true, nextProducts, auditEntry };
}

/**
 * SM tạo Phiếu điều chỉnh tồn kho (Sổ cái kho — KHÔNG sửa đè trực tiếp con số):
 * - IMPORT_BATCH: Phiếu Nhập lô mới (+ vào Tồn khả dụng)
 * - DISPOSE_DEFECTIVE: Phiếu Xuất hủy từ Kho hàng lỗi (- khỏi Kho hàng lỗi)
 * - STOCKTAKE_ADJUST: Phiếu Kiểm kê cân bằng kho (+/- vào Tồn khả dụng hoặc Kho lỗi)
 * Bắt buộc nhập lý do -> lưu vào Sổ cái kho + Audit Log.
 */
export function executeSmAdjustStockVoucher(params: {
  products: Product[];
  input: SmStockVoucherInput;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      voucherCode: string;
      nextProducts: Product[];
      ledgerEntry: StockLedgerEntry;
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { products, input, actor } = params;

  const cleanReason = input.reason.trim();
  if (!cleanReason) {
    return {
      ok: false,
      message: "Bắt buộc nhập lý do cho phiếu điều chỉnh tồn kho.",
    };
  }

  let targetProduct: Product | null = null;
  let targetSkuIndex = -1;
  for (const p of products) {
    const idx = p.skus.findIndex((s) => s.sku === input.sku);
    if (idx >= 0) {
      targetProduct = p;
      targetSkuIndex = idx;
      break;
    }
  }

  if (!targetProduct || targetSkuIndex < 0) {
    return { ok: false, message: `Không tìm thấy SKU ${input.sku}.` };
  }

  const targetSku = targetProduct.skus[targetSkuIndex];
  const color =
    targetProduct.colors.find((c) => c.code === targetSku.colorCode) ??
    targetProduct.colors[0];

  const rawInt = Math.trunc(input.delta);
  if (!Number.isFinite(rawInt) || rawInt === 0) {
    return { ok: false, message: "Số lượng điều chỉnh (Δ) phải khác 0." };
  }

  let bucket: "AVAILABLE" | "DEFECTIVE" = "AVAILABLE";
  let signedDelta = rawInt;
  let voucherPrefix = "PN";
  let voucherLabel = "Phiếu Nhập lô mới";
  let auditAction:
    | "SM_STOCK_IMPORT"
    | "SM_STOCK_DISPOSE_DEFECTIVE"
    | "SM_STOCK_STOCKTAKE" = "SM_STOCK_IMPORT";

  if (input.voucherType === "IMPORT_BATCH") {
    if (rawInt <= 0) {
      return {
        ok: false,
        message: "Phiếu Nhập lô mới yêu cầu số lượng dương (> 0).",
      };
    }
    bucket = "AVAILABLE";
    signedDelta = rawInt;
    voucherPrefix = "PN";
    voucherLabel = "Phiếu Nhập lô mới";
    auditAction = "SM_STOCK_IMPORT";
  } else if (input.voucherType === "DISPOSE_DEFECTIVE") {
    const disposeQty = Math.abs(rawInt);
    if (disposeQty > targetSku.defectiveStock) {
      return {
        ok: false,
        message: `Kho hàng lỗi của ${targetSku.sku} chỉ có ${targetSku.defectiveStock} chiếc, không thể xuất hủy ${disposeQty} chiếc.`,
      };
    }
    bucket = "DEFECTIVE";
    signedDelta = -disposeQty;
    voucherPrefix = "PXH";
    voucherLabel = "Phiếu Xuất hủy Kho lỗi";
    auditAction = "SM_STOCK_DISPOSE_DEFECTIVE";
  } else {
    bucket = input.bucket === "DEFECTIVE" ? "DEFECTIVE" : "AVAILABLE";
    signedDelta = rawInt;
    const currentBucketBalance =
      bucket === "AVAILABLE"
        ? targetSku.availableStock
        : targetSku.defectiveStock;
    if (currentBucketBalance + signedDelta < 0) {
      return {
        ok: false,
        message: `Số dư sau điều chỉnh không thể âm (hiện có ${currentBucketBalance} chiếc).`,
      };
    }
    voucherPrefix = "PKK";
    voucherLabel = "Phiếu Kiểm kê cân bằng kho";
    auditAction = "SM_STOCK_STOCKTAKE";
  }

  const nextAvailable =
    bucket === "AVAILABLE"
      ? targetSku.availableStock + signedDelta
      : targetSku.availableStock;
  const nextDefective =
    bucket === "DEFECTIVE"
      ? targetSku.defectiveStock + signedDelta
      : targetSku.defectiveStock;
  const balanceAfter = bucket === "AVAILABLE" ? nextAvailable : nextDefective;

  const nowIso = new Date().toISOString();
  const voucherCode = `${voucherPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
  const deltaStr = signedDelta > 0 ? `+${signedDelta}` : `${signedDelta}`;
  const bucketLabel = bucket === "AVAILABLE" ? "Tồn khả dụng" : "Kho hàng lỗi";

  const nextProducts = products.map((p) =>
    p.id === targetProduct!.id
      ? {
          ...p,
          skus: p.skus.map((s) =>
            s.sku === targetSku.sku
              ? {
                  ...s,
                  availableStock: nextAvailable,
                  defectiveStock: nextDefective,
                }
              : s
          ),
        }
      : p
  );

  const ledgerEntry: StockLedgerEntry = {
    id: makeUid("led"),
    timestamp: nowIso,
    sku: targetSku.sku,
    productName: targetProduct.name,
    colorName: color?.name ?? targetSku.colorCode,
    size: targetSku.size,
    bucket,
    delta: signedDelta,
    balanceAfter,
    reason: `[${voucherLabel} • ${voucherCode}] ${cleanReason}`,
    referenceId: voucherCode,
    voucherType: input.voucherType,
    actorName: actor.fullName,
    actorRole: actor.role,
  };

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: auditAction,
    targetId: targetSku.sku,
    reason: cleanReason,
    summary: `${voucherLabel} (${voucherCode}): ${targetSku.sku} (${bucketLabel} ${deltaStr} → tồn sau ${balanceAfter}).`,
  };

  return {
    ok: true,
    voucherCode,
    nextProducts,
    ledgerEntry,
    auditEntry,
  };
}
