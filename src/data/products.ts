/**
 * Điểm tập hợp toàn bộ sản phẩm của cửa hàng từ các Collection riêng biệt.
 * Khi cần thêm/sửa sản phẩm của Collection nào, chỉ cần mở file tương ứng trong ./collections/
 */
import { Product } from "@/types/store";
import { SIGNATURE_RIBBED_PRODUCTS } from "./collections/signatureRibbed";
import { COASTAL_ARCHIVE_PRODUCTS } from "./collections/coastalArchive";
import { TAILORING_ESSENTIALS_PRODUCTS } from "./collections/tailoringEssentials";

export const INITIAL_PRODUCTS: Product[] = [
  ...SIGNATURE_RIBBED_PRODUCTS,
  ...COASTAL_ARCHIVE_PRODUCTS,
  ...TAILORING_ESSENTIALS_PRODUCTS,
];
