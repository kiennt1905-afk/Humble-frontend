/**
 * Cấu hình Bộ sưu tập (Collections), Danh mục lọc (Categories/Genders),
 * Ảnh Hero đầu trang chủ và sản phẩm nổi bật trên Mega-Menu SHOP.
 */
export const collectionsConfig = {
  collections: [
    {
      slug: "signature-ribbed",
      number: "COLLECTION 01",
      season: "SPRING / SUMMER 2026",
      name: "SIGNATURE RIBBED SERIES",
      shortName: "Signature Ribbed",
      description:
        "Tập trung vào chất liệu thun gân Cotton Spandex dệt mật độ cao ôm gọn hình thể tự nhiên. Sự tương phản giữa thân áo trắng ngà và tay raglan đen tạo nên ngôn ngữ thẩm mỹ tối giản nhưng đầy bản sắc của Humble Narcissist.",
      coverImage: "/images/hero/hero-rooftop.jpg",
      portraitImage: "/images/products/raglan-tee-5.jpg",
      accentNote: "Cotton Rib 260gsm • Fitted Raglan & Intimate Silhouettes",
    },
    {
      slug: "coastal-archive",
      number: "COLLECTION 02",
      season: "RESORT CAPSULE 2026",
      name: "COASTAL & BEADED ARCHIVE",
      shortName: "Coastal Archive",
      description:
        "Lấy cảm hứng từ những kỳ nghỉ ven biển đầy nắng — kết hợp nỉ French Terry 420gsm thoáng mát cùng chi tiết dây rút xâu hạt đá tự nhiên thủ công và phụ kiện canvas xử lý wash mềm.",
      coverImage: "/images/hero/hero-ocean.jpg",
      portraitImage: "/images/hero/editorial-lifeguard.jpg",
      accentNote: "Hand-Strung Natural Beads • Loopback French Terry 420gsm",
    },
    {
      slug: "tailoring-essentials",
      number: "COLLECTION 03",
      season: "CORE STUDIO ARCHIVE",
      name: "TAILORING & STUDIO ESSENTIALS",
      shortName: "Tailoring & Essentials",
      description:
        "Sự cân bằng giữa cấu trúc may đo quần âu xếp ly đôi ống rộng có độ rủ tự nhiên và những thiết kế nền tảng (Essentials) dễ dàng phối lớp trong tủ đồ đương đại.",
      coverImage: "/images/hero/hero-resort-pool.jpg",
      portraitImage: "/images/products/pleated-trousers-1.jpg",
      accentNote: "Double-Pleated Wide Drape • Everyday Studio Essentials",
    },
  ],
  heroSplit: {
    leftImage: "/images/hero/hero-main-left.jpg",
    leftAlt: "Humble Narcissist Raglan Editorial Portrait",
    rightImage: "/images/hero/hero-main-right.jpg",
    rightAlt: "Narcissist Ribbed Raglan Water Ripple",
  },
  megaMenuSpotlight: {
    hotItem: {
      label: "HOT ITEM",
      title: "NARCISSIST RIBBED RAGLAN TEE",
      image: "/images/products/raglan-tee-2.jpg",
      href: "/products/narcissist-ribbed-raglan-tee",
    },
    essentials: {
      label: "ESSENTIALS",
      title: "ESSENTIAL RIBBED TANK TOP",
      image: "/images/products/ribbed-tank-2.jpg",
      href: "/products?essential=true",
    },
  },
  categories: [
    { id: "all", label: "Tất cả", enLabel: "ALL ITEMS" },
    { id: "tops", label: "Áo", enLabel: "TOPS" },
    { id: "bottoms", label: "Quần", enLabel: "BOTTOMS" },
    { id: "outerwear", label: "Áo khoác", enLabel: "OUTERWEAR" },
    { id: "accessories", label: "Phụ kiện", enLabel: "ACCESSORIES" },
  ],
  genders: [
    { id: "all", label: "Tất cả", enLabel: "ALL" },
    { id: "men", label: "Nam", enLabel: "MEN" },
    { id: "women", label: "Nữ", enLabel: "WOMEN" },
    { id: "unisex", label: "Unisex", enLabel: "UNISEX" },
  ],
} as const;
