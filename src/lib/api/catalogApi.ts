import { CategoryId, GarmentSilhouette, Product, SizeCode } from "@/types/store";
import { fetchWithAuthRefresh } from "./authApi";

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  mainCategory?: string | null;
}

export interface ApiCategoriesResponse {
  categories: ApiCategory[];
}

export interface ApiProductListItem {
  name: string;
  basePrice: string;
  slug: string;
  colorId: string;
  colorCode: string;
  imageUrl: string;
  productId: string;
}

export interface ApiProductsListResponse {
  products: ApiProductListItem[];
}

export interface ApiProductInfo {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  discountPercent: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  saleStartAt: string | null;
  saleEndAt: string | null;
  deletedAt: string | null;
}

export interface ApiProductSkuSize {
  id: string;
  code: string;
  sortOrder: number;
}

export interface ApiProductSkuColor {
  id: string;
  name: string;
  code: string;
  hexCode: string | null;
}

export interface ApiProductSku {
  id: string;
  productId: string;
  colorId: string;
  sizeId: string;
  skuCode: string;
  imageUrl: string;
  availableQty: number;
  reservedQty: number;
  defectiveQty: number;
  createdAt: string;
  updatedAt: string;
  size: ApiProductSkuSize;
  color: ApiProductSkuColor;
  deletedAt: string | null;
}

export interface ApiProductDetailResponse {
  product: ApiProductInfo;
  skus: ApiProductSku[];
}

const COLOR_CODE_FALLBACK_HEX: Record<string, string> = {
  WHB: "#2B2B2A",
  WHT: "#F5F4F0",
  BLK: "#141413",
  YEL: "#E4C45A",
  GRY: "#8E8E8A",
  BEI: "#DDD6C7",
  NVY: "#1D2A44",
  RED: "#8B2635",
  BRN: "#5C4033",
  GRN: "#2F5233",
  BLU: "#2B59C3",
};

export function resolveColorHex(
  code?: string | null,
  hexCode?: string | null
): string {
  if (hexCode && hexCode.trim()) return hexCode.trim();
  const normalized = (code ?? "").trim().toUpperCase();
  return COLOR_CODE_FALLBACK_HEX[normalized] ?? "#141413";
}

export interface GroupedApiProduct {
  productId: string;
  name: string;
  basePrice: string;
  slug: string;
  variants: Array<{
    colorId: string;
    colorCode: string;
    imageUrl: string;
  }>;
}

/**
 * Gộp các item cùng productId nhưng khác màu từ GET /api/v1/products thành 1 sản phẩm duy nhất.
 */
export function groupApiProductsById(
  items: ApiProductListItem[]
): GroupedApiProduct[] {
  const map = new Map<string, GroupedApiProduct>();
  for (const item of items) {
    const existing = map.get(item.productId);
    if (!existing) {
      map.set(item.productId, {
        productId: item.productId,
        name: item.name,
        basePrice: item.basePrice,
        slug: item.slug,
        variants: [
          {
            colorId: item.colorId,
            colorCode: item.colorCode,
            imageUrl: item.imageUrl,
          },
        ],
      });
    } else if (
      !existing.variants.some((v) => v.colorId === item.colorId)
    ) {
      existing.variants.push({
        colorId: item.colorId,
        colorCode: item.colorCode,
        imageUrl: item.imageUrl,
      });
    }
  }
  return Array.from(map.values());
}

/**
 * Phân nhóm category từ API vào 3 nhóm hiển thị trên Mega Menu: TOP / BOTTOM / ACCESSORIES.
 */
export function classifyCategoryGroup(
  cat: ApiCategory
): "top" | "bottom" | "accessories" {
  const main = (cat.mainCategory ?? "").trim().toLowerCase();
  if (main === "top" || main === "tops") return "top";
  if (main === "bottom" || main === "bottoms") return "bottom";
  if (main === "accessories" || main === "accessory") return "accessories";

  const key = `${cat.slug} ${cat.name}`.toLowerCase();
  if (
    key.includes("jeans") ||
    key.includes("denim") ||
    key.includes("trouser") ||
    key.includes("pant") ||
    key.includes("short") ||
    key.includes("skirt") ||
    key.includes("bottom")
  ) {
    return "bottom";
  }
  if (
    key.includes("shirt") ||
    key.includes("polo") ||
    key.includes("tank") ||
    key.includes("hoodie") ||
    key.includes("sweater") ||
    key.includes("jacket") ||
    key.includes("vest") ||
    key.includes("tee") ||
    key.includes("top")
  ) {
    return "top";
  }
  return "accessories";
}

let cachedCategories: ApiCategory[] | null = null;
let inflightCategoriesPromise: Promise<ApiCategory[]> | null = null;

export function getCachedCategories(): ApiCategory[] {
  return cachedCategories ?? [];
}

export function prefetchCategories(): void {
  if (cachedCategories || inflightCategoriesPromise) return;
  void fetchCategories().catch(() => undefined);
}

/**
 * GET /api/v1/products/categories (proxy -> http://localhost:3000/api/v1/products/categories)
 * Cache trong bộ nhớ client để dropdown SHOP & sidebar hiện danh mục ngay lập tức.
 */
export async function fetchCategories(
  signal?: AbortSignal,
  options?: { force?: boolean }
): Promise<ApiCategory[]> {
  if (cachedCategories && !options?.force) {
    return cachedCategories;
  }

  if (!inflightCategoriesPromise || options?.force) {
    inflightCategoriesPromise = fetch("/api/v1/products/categories", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Không thể tải danh mục (HTTP ${res.status})`);
        }
        const data = (await res.json()) as ApiCategoriesResponse;
        const list = Array.isArray(data.categories) ? data.categories : [];
        cachedCategories = list;
        return list;
      })
      .finally(() => {
        inflightCategoriesPromise = null;
      });
  }

  const pending = inflightCategoriesPromise;
  if (!signal) return pending;

  return new Promise<ApiCategory[]>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    pending.then(
      (list) => {
        signal.removeEventListener("abort", onAbort);
        resolve(list);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
}

export interface ApiSizesResponse {
  sizes: ApiProductSkuSize[];
}

export interface ApiColorsResponse {
  colors: ApiProductSkuColor[];
}

/**
 * GET /api/v1/products/sizes
 * Lấy danh sách size từ backend (yêu cầu role STAFF / STORAGE_MANAGER / ADMIN).
 */
export async function fetchSizes(
  signal?: AbortSignal
): Promise<ApiProductSkuSize[]> {
  const res = await fetchWithAuthRefresh("/api/v1/products/sizes", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new Error(await parseCatalogError(res, "Không thể tải danh sách size"));
  }
  const data = (await res.json()) as Partial<ApiSizesResponse>;
  const list = Array.isArray(data.sizes) ? data.sizes : [];
  return [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/**
 * GET /api/v1/products/colors
 * Lấy danh sách màu sắc từ backend (yêu cầu role STAFF / STORAGE_MANAGER / ADMIN).
 */
export async function fetchColors(
  signal?: AbortSignal
): Promise<ApiProductSkuColor[]> {
  const res = await fetchWithAuthRefresh("/api/v1/products/colors", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new Error(await parseCatalogError(res, "Không thể tải danh sách màu"));
  }
  const data = (await res.json()) as Partial<ApiColorsResponse>;
  return Array.isArray(data.colors) ? data.colors : [];
}

/**
 * GET /api/v1/products/get-all-products?page=1&limit=10
 * Chỉ truyền page & limit; chỉ thêm &categories=... khi user bấm chọn category.
 */
export async function fetchProducts(
  params: {
    page?: number;
    limit?: number;
    categories?: string | null;
  } = {},
  signal?: AbortSignal
): Promise<ApiProductListItem[]> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  const qs = new URLSearchParams();
  qs.set("page", String(page));
  qs.set("limit", String(limit));
  if (params.categories && params.categories.trim() !== "") {
    qs.set("categories", params.categories.trim());
  }

  const res = await fetch(`/api/v1/products/get-all-products?${qs.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new Error(`Không thể tải danh sách sản phẩm (HTTP ${res.status})`);
  }
  const data = (await res.json()) as ApiProductsListResponse;
  return Array.isArray(data.products) ? data.products : [];
}

/**
 * GET /api/v1/products/products-detail
 * Chỉ truyền `slug` hoặc `productId`; chỉ truyền `productId` khi không có `slug`.
 */
export async function fetchProductDetail(
  query: string | { slug?: string | null; productId?: string | null },
  signal?: AbortSignal
): Promise<ApiProductDetailResponse> {
  const qs = new URLSearchParams();
  if (typeof query === "string") {
    qs.set("productId", query);
  } else {
    const cleanSlug = query.slug?.trim();
    const cleanId = query.productId?.trim();
    if (cleanSlug) {
      qs.set("slug", cleanSlug);
    } else if (cleanId) {
      qs.set("productId", cleanId);
    } else {
      throw new Error("Thiếu slug hoặc productId để tải chi tiết sản phẩm.");
    }
  }

  const res = await fetch(`/api/v1/products/products-detail?${qs.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new Error(`Không thể tải chi tiết sản phẩm (HTTP ${res.status})`);
  }
  return (await res.json()) as ApiProductDetailResponse;
}

export interface CreateProductRequestBody {
  category_id: string;
  name: string;
  slug: string;
  description?: string;
  base_price: string;
}

export interface CreateProductResponse {
  id?: string;
  productId?: string;
  product?: ApiProductInfo;
  [key: string]: unknown;
}

export interface CreateProductSkuRequestBody {
  productId: string;
  colorId: string;
  sizeId: string;
  imageUrls: string[];
  available_qty: number;
}

export interface CreateProductSkuResponse {
  id?: string;
  sku?: ApiProductSku;
  [key: string]: unknown;
}

async function parseCatalogError(
  res: Response,
  fallback: string
): Promise<string> {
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

/**
 * POST /api/v1/products/create-product
 * Tạo sản phẩm mới (yêu cầu role STORAGE_MANAGER hoặc ADMIN).
 */
export async function createProductApi(
  payload: CreateProductRequestBody,
  signal?: AbortSignal
): Promise<CreateProductResponse> {
  const res = await fetchWithAuthRefresh("/api/v1/products/create-product", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      category_id: String(payload.category_id).trim(),
      name: payload.name.trim(),
      slug: payload.slug.trim(),
      ...(payload.description?.trim()
        ? { description: payload.description.trim() }
        : { description: "" }),
      base_price: String(payload.base_price).trim(),
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseCatalogError(res, "Tạo sản phẩm thất bại"));
  }

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as CreateProductResponse;
  } catch {
    return {};
  }
}

/**
 * POST /api/v1/products/create-products-skus
 * Tạo SKU cho sản phẩm kèm mảng `imageUrls` (đã nén & upload lên Cloudinary) và `available_qty`.
 */
export async function createProductSkuApi(
  payload: CreateProductSkuRequestBody,
  signal?: AbortSignal
): Promise<CreateProductSkuResponse> {
  const res = await fetchWithAuthRefresh(
    "/api/v1/products/create-products-skus",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        productId: String(payload.productId).trim(),
        colorId: String(payload.colorId).trim(),
        sizeId: String(payload.sizeId).trim(),
        imageUrls: payload.imageUrls
          .map((u) => u.trim())
          .filter(Boolean),
        available_qty: Math.max(0, Math.floor(Number(payload.available_qty) || 0)),
      }),
      signal,
    }
  );

  if (!res.ok) {
    throw new Error(await parseCatalogError(res, "Tạo SKU sản phẩm thất bại"));
  }

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as CreateProductSkuResponse;
  } catch {
    return {};
  }
}

function mapCategoryIdToLocal(categoryId: string): {
  category: CategoryId;
  silhouette: GarmentSilhouette;
} {
  if (["6", "7", "8", "9"].includes(categoryId)) {
    return {
      category: "bottoms",
      silhouette: categoryId === "9" ? "shorts" : "pants",
    };
  }
  if (categoryId === "5") {
    return { category: "outerwear", silhouette: "hoodie" };
  }
  if (categoryId === "4") {
    return { category: "tops", silhouette: "tank" };
  }
  if (categoryId === "3") {
    return { category: "tops", silhouette: "polo" };
  }
  if (categoryId === "2") {
    return { category: "tops", silhouette: "shirt" };
  }
  return { category: "tops", silhouette: "tee" };
}

function normalizeSizeCode(raw: string): SizeCode {
  const up = raw.trim().toUpperCase();
  if (up === "S" || up === "M" || up === "L" || up === "XL") return up;
  return "M";
}

/**
 * Chuyển đổi dữ liệu API Product Detail sang Product của StoreContext
 * để các tính năng Giỏ hàng / Yêu thích / Đã xem gần đây hoạt động đồng bộ.
 */
export function mapApiDetailToStoreProduct(
  detail: ApiProductDetailResponse,
  categoryName?: string
): Product {
  const { product, skus } = detail;
  const basePriceNum = Number(product.basePrice) || 0;
  const finalPrice =
    product.discountPercent > 0
      ? Math.round(basePriceNum * (1 - product.discountPercent / 100))
      : basePriceNum;

  const { category, silhouette } = mapCategoryIdToLocal(product.categoryId);

  const colorMap = new Map<
    string,
    { code: string; name: string; hex: string; images: string[] }
  >();

  for (const s of skus) {
    const cCode = s.color?.code || s.colorId;
    const existing = colorMap.get(cCode);
    if (!existing) {
      colorMap.set(cCode, {
        code: cCode,
        name: s.color?.name || cCode,
        hex: resolveColorHex(cCode, s.color?.hexCode),
        images: s.imageUrl ? [s.imageUrl] : [],
      });
    } else if (s.imageUrl && !existing.images.includes(s.imageUrl)) {
      existing.images.push(s.imageUrl);
    }
  }

  const sortedSkus = [...skus].sort(
    (a, b) => (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0)
  );

  const distinctSizes = Array.from(
    new Set(sortedSkus.map((s) => normalizeSizeCode(s.size?.code ?? "M")))
  );

  return {
    id: `api-${product.id}`,
    slug: product.slug,
    code: sortedSkus[0]?.skuCode?.split("-").slice(0, 2).join("-") || `SP-${product.id}`,
    name: product.name,
    category,
    gender: "unisex",
    collectionSlug: "signature-ribbed-series",
    collection: categoryName ? categoryName.toUpperCase() : `CATEGORY #${product.categoryId}`,
    price: finalPrice,
    fit: "Regular Fit",
    origin: "HUMBLE NARCISSIST Official",
    modelInfo: "Thông số chuẩn theo bảng size bên dưới",
    description: product.description || "",
    fabric: ["Chất liệu cao cấp, thông thoáng và giữ phom ổn định."],
    care: [
      "Giặt nhẹ với nước lạnh dưới 30°C, lộn trái khi giặt và phơi nơi thoáng mát.",
    ],
    silhouette,
    colors: Array.from(colorMap.values()),
    skus: sortedSkus.map((s) => ({
      apiSkuId: s.id,
      sku: s.skuCode,
      colorCode: s.color?.code || s.colorId,
      size: normalizeSizeCode(s.size?.code ?? "M"),
      availableStock: s.availableQty,
      reservedStock: s.reservedQty,
      defectiveStock: s.defectiveQty,
      isDiscontinued: Boolean(s.deletedAt),
    })),
    sizeChart: (distinctSizes.length > 0
      ? distinctSizes
      : (["S", "M", "L", "XL"] as SizeCode[])
    ).map((sz) => ({
      size: sz,
      length: sz === "S" ? "66 cm" : sz === "M" ? "68 cm" : sz === "L" ? "70 cm" : "72 cm",
      width: sz === "S" ? "50 cm" : sz === "M" ? "52 cm" : sz === "L" ? "55 cm" : "58 cm",
      shoulderOrWaist: sz === "S" ? "44 cm" : sz === "M" ? "46 cm" : sz === "L" ? "48 cm" : "50 cm",
      fitNote:
        sz === "S"
          ? "1m58 - 1m68 / 48 - 58kg"
          : sz === "M"
            ? "1m68 - 1m75 / 58 - 68kg"
            : sz === "L"
              ? "1m74 - 1m82 / 68 - 78kg"
              : "1m80 - 1m88 / 78 - 88kg",
    })),
    isDiscontinued: !product.isActive || Boolean(product.deletedAt),
  };
}
