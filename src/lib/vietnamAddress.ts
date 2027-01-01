export interface VnWard {
  code: number;
  name: string;
}

export interface VnDistrict {
  code: number;
  name: string;
  wards?: VnWard[];
}

export interface VnProvince {
  code: number;
  name: string;
  districts?: VnDistrict[];
}

const FALLBACK_PROVINCES: VnProvince[] = [
  {
    code: 79,
    name: "Thành phố Hồ Chí Minh",
    districts: [
      {
        code: 760,
        name: "Quận 1",
        wards: [
          { code: 26734, name: "Phường Tân Định" },
          { code: 26737, name: "Phường Đa Kao" },
          { code: 26740, name: "Phường Bến Nghé" },
          { code: 26743, name: "Phường Bến Thành" },
          { code: 26746, name: "Phường Nguyễn Thái Bình" },
          { code: 26749, name: "Phường Phạm Ngũ Lão" },
          { code: 26752, name: "Phường Cầu Ông Lãnh" },
          { code: 26755, name: "Phường Cô Giang" },
          { code: 26758, name: "Phường Nguyễn Cư Trinh" },
          { code: 26761, name: "Phường Cầu Kho" },
        ],
      },
      {
        code: 769,
        name: "Thành phố Thủ Đức",
        wards: [
          { code: 26830, name: "Phường Thảo Điền" },
          { code: 26833, name: "Phường An Phú" },
          { code: 26836, name: "Phường An Khánh" },
          { code: 26839, name: "Phường Bình Trưng Đông" },
          { code: 26842, name: "Phường Bình Trưng Tây" },
          { code: 26845, name: "Phường Cát Lái" },
          { code: 26848, name: "Phường Thạnh Mỹ Lợi" },
          { code: 26851, name: "Phường Thủ Thiêm" },
          { code: 26854, name: "Phường Linh Trung" },
          { code: 26857, name: "Phường Hiệp Bình Chánh" },
          { code: 26860, name: "Phường Hiệp Bình Phước" },
          { code: 26863, name: "Phường Bình Thọ" },
        ],
      },
      {
        code: 770,
        name: "Quận 3",
        wards: [
          { code: 27124, name: "Phường Võ Thị Sáu" },
          { code: 27127, name: "Phường 01" },
          { code: 27130, name: "Phường 02" },
          { code: 27133, name: "Phường 03" },
          { code: 27136, name: "Phường 04" },
          { code: 27139, name: "Phường 05" },
          { code: 27142, name: "Phường 09" },
          { code: 27145, name: "Phường 10" },
          { code: 27148, name: "Phường 11" },
          { code: 27151, name: "Phường 12" },
        ],
      },
      {
        code: 774,
        name: "Quận 5",
        wards: [
          { code: 27259, name: "Phường 01" },
          { code: 27262, name: "Phường 02" },
          { code: 27265, name: "Phường 03" },
          { code: 27268, name: "Phường 04" },
          { code: 27271, name: "Phường 05" },
          { code: 27274, name: "Phường 06" },
          { code: 27277, name: "Phường 07" },
          { code: 27280, name: "Phường 08" },
        ],
      },
      {
        code: 778,
        name: "Quận 7",
        wards: [
          { code: 27466, name: "Phường Tân Thuận Đông" },
          { code: 27469, name: "Phường Tân Thuận Tây" },
          { code: 27472, name: "Phường Tân Kiểng" },
          { code: 27475, name: "Phường Tân Hưng" },
          { code: 27478, name: "Phường Bình Thuận" },
          { code: 27481, name: "Phường Tân Quy" },
          { code: 27484, name: "Phường Phú Thuận" },
          { code: 27487, name: "Phường Tân Phú" },
          { code: 27490, name: "Phường Tân Phong" },
          { code: 27493, name: "Phường Phú Mỹ" },
        ],
      },
      {
        code: 765,
        name: "Quận Bình Thạnh",
        wards: [
          { code: 26908, name: "Phường 01" },
          { code: 26911, name: "Phường 02" },
          { code: 26914, name: "Phường 03" },
          { code: 26920, name: "Phường 11" },
          { code: 26923, name: "Phường 12" },
          { code: 26926, name: "Phường 13" },
          { code: 26929, name: "Phường 14" },
          { code: 26932, name: "Phường 15" },
          { code: 26935, name: "Phường 17" },
          { code: 26938, name: "Phường 19" },
          { code: 26941, name: "Phường 21" },
          { code: 26944, name: "Phường 22" },
          { code: 26947, name: "Phường 24" },
          { code: 26950, name: "Phường 25" },
          { code: 26953, name: "Phường 26" },
          { code: 26956, name: "Phường 27" },
          { code: 26959, name: "Phường 28" },
        ],
      },
      {
        code: 766,
        name: "Quận Tân Bình",
        wards: [
          { code: 26962, name: "Phường 01" },
          { code: 26965, name: "Phường 02" },
          { code: 26968, name: "Phường 03" },
          { code: 26971, name: "Phường 04" },
          { code: 26974, name: "Phường 05" },
          { code: 26977, name: "Phường 06" },
          { code: 26980, name: "Phường 07" },
          { code: 26983, name: "Phường 08" },
          { code: 26986, name: "Phường 09" },
          { code: 26989, name: "Phường 10" },
          { code: 26992, name: "Phường 11" },
          { code: 26995, name: "Phường 12" },
          { code: 26998, name: "Phường 13" },
          { code: 27001, name: "Phường 14" },
          { code: 27004, name: "Phường 15" },
        ],
      },
      {
        code: 768,
        name: "Quận Phú Nhuận",
        wards: [
          { code: 27043, name: "Phường 01" },
          { code: 27046, name: "Phường 02" },
          { code: 27049, name: "Phường 03" },
          { code: 27052, name: "Phường 04" },
          { code: 27055, name: "Phường 05" },
          { code: 27058, name: "Phường 07" },
          { code: 27061, name: "Phường 08" },
          { code: 27064, name: "Phường 09" },
          { code: 27067, name: "Phường 10" },
          { code: 27070, name: "Phường 11" },
          { code: 27073, name: "Phường 13" },
          { code: 27076, name: "Phường 15" },
          { code: 27079, name: "Phường 17" },
        ],
      },
      {
        code: 764,
        name: "Quận Gò Vấp",
        wards: [
          { code: 26869, name: "Phường 01" },
          { code: 26872, name: "Phường 03" },
          { code: 26875, name: "Phường 04" },
          { code: 26878, name: "Phường 05" },
          { code: 26881, name: "Phường 06" },
          { code: 26884, name: "Phường 07" },
          { code: 26887, name: "Phường 08" },
          { code: 26890, name: "Phường 09" },
          { code: 26893, name: "Phường 10" },
          { code: 26896, name: "Phường 11" },
          { code: 26899, name: "Phường 12" },
          { code: 26902, name: "Phường 14" },
          { code: 26905, name: "Phường 15" },
          { code: 26906, name: "Phường 16" },
          { code: 26907, name: "Phường 17" },
        ],
      },
    ],
  },
  {
    code: 1,
    name: "Thành phố Hà Nội",
    districts: [
      {
        code: 1,
        name: "Quận Ba Đình",
        wards: [
          { code: 1, name: "Phường Phúc Xá" },
          { code: 4, name: "Phường Trúc Bạch" },
          { code: 6, name: "Phường Vĩnh Phúc" },
          { code: 7, name: "Phường Cống Vị" },
          { code: 8, name: "Phường Liễu Giai" },
          { code: 10, name: "Phường Nguyễn Trung Trực" },
          { code: 13, name: "Phường Quán Thánh" },
          { code: 16, name: "Phường Ngọc Hà" },
          { code: 19, name: "Phường Điện Biên" },
          { code: 22, name: "Phường Đội Cấn" },
          { code: 25, name: "Phường Ngọc Khánh" },
          { code: 28, name: "Phường Kim Mã" },
          { code: 31, name: "Phường Giảng Võ" },
          { code: 34, name: "Phường Thành Công" },
        ],
      },
      {
        code: 2,
        name: "Quận Hoàn Kiếm",
        wards: [
          { code: 37, name: "Phường Phúc Tân" },
          { code: 40, name: "Phường Đồng Xuân" },
          { code: 43, name: "Phường Hàng Mã" },
          { code: 46, name: "Phường Hàng Buồm" },
          { code: 49, name: "Phường Hàng Đào" },
          { code: 52, name: "Phường Hàng Bồ" },
          { code: 55, name: "Phường Cửa Đông" },
          { code: 58, name: "Phường Lý Thái Tổ" },
          { code: 61, name: "Phường Hàng Bạc" },
          { code: 64, name: "Phường Hàng Gai" },
          { code: 70, name: "Phường Hàng Trống" },
          { code: 73, name: "Phường Cửa Nam" },
          { code: 76, name: "Phường Hàng Bông" },
          { code: 79, name: "Phường Tràng Tiền" },
          { code: 82, name: "Phường Trần Hưng Đạo" },
        ],
      },
      {
        code: 5,
        name: "Quận Cầu Giấy",
        wards: [
          { code: 157, name: "Phường Nghĩa Đô" },
          { code: 160, name: "Phường Nghĩa Tân" },
          { code: 163, name: "Phường Mai Dịch" },
          { code: 166, name: "Phường Dịch Vọng" },
          { code: 167, name: "Phường Dịch Vọng Hậu" },
          { code: 169, name: "Phường Quan Hoa" },
          { code: 172, name: "Phường Yên Hoà" },
          { code: 175, name: "Phường Trung Hoà" },
        ],
      },
      {
        code: 6,
        name: "Quận Đống Đa",
        wards: [
          { code: 178, name: "Phường Cát Linh" },
          { code: 181, name: "Phường Văn Miếu" },
          { code: 184, name: "Phường Quốc Tử Giám" },
          { code: 187, name: "Phường Láng Thượng" },
          { code: 190, name: "Phường Ô Chợ Dừa" },
          { code: 196, name: "Phường Hàng Bột" },
          { code: 199, name: "Phường Láng Hạ" },
          { code: 202, name: "Phường Khâm Thiên" },
          { code: 223, name: "Phường Trung Liệt" },
          { code: 226, name: "Phường Phương Mai" },
          { code: 235, name: "Phường Ngã Tư Sở" },
        ],
      },
    ],
  },
  {
    code: 48,
    name: "Thành phố Đà Nẵng",
    districts: [
      {
        code: 492,
        name: "Quận Hải Châu",
        wards: [
          { code: 20227, name: "Phường Thanh Bình" },
          { code: 20230, name: "Phường Thuận Phước" },
          { code: 20233, name: "Phường Thạch Thang" },
          { code: 20236, name: "Phường Hải Châu I" },
          { code: 20239, name: "Phường Hải Châu II" },
          { code: 20242, name: "Phường Phước Ninh" },
          { code: 20245, name: "Phường Hòa Thuận Tây" },
          { code: 20248, name: "Phường Hòa Thuận Đông" },
          { code: 20251, name: "Phường Nam Dương" },
          { code: 20254, name: "Phường Bình Hiên" },
        ],
      },
      {
        code: 493,
        name: "Quận Sơn Trà",
        wards: [
          { code: 20263, name: "Phường Thọ Quang" },
          { code: 20266, name: "Phường Nại Hiên Đông" },
          { code: 20269, name: "Phường Mân Thái" },
          { code: 20272, name: "Phường An Hải Bắc" },
          { code: 20275, name: "Phường Phước Mỹ" },
          { code: 20278, name: "Phường An Hải Tây" },
          { code: 20281, name: "Phường An Hải Đông" },
        ],
      },
    ],
  },
  {
    code: 74,
    name: "Tỉnh Bình Dương",
    districts: [
      {
        code: 718,
        name: "Thành phố Thủ Dầu Một",
        wards: [
          { code: 25741, name: "Phường Hiệp Thành" },
          { code: 25744, name: "Phường Phú Lợi" },
          { code: 25747, name: "Phường Phú Cường" },
          { code: 25750, name: "Phường Phú Hòa" },
          { code: 25753, name: "Phường Phú Thọ" },
          { code: 25756, name: "Phường Chánh Nghĩa" },
        ],
      },
      {
        code: 724,
        name: "Thành phố Dĩ An",
        wards: [
          { code: 25942, name: "Phường Dĩ An" },
          { code: 25945, name: "Phường Tân Bình" },
          { code: 25948, name: "Phường Tân Đông Hiệp" },
          { code: 25951, name: "Phường Bình An" },
          { code: 25954, name: "Phường Bình Thắng" },
          { code: 25957, name: "Phường Đông Hòa" },
          { code: 25960, name: "Phường An Bình" },
        ],
      },
    ],
  },
  {
    code: 75,
    name: "Tỉnh Đồng Nai",
    districts: [
      {
        code: 731,
        name: "Thành phố Biên Hòa",
        wards: [
          { code: 26002, name: "Phường Trảng Dài" },
          { code: 26005, name: "Phường Tân Phong" },
          { code: 26008, name: "Phường Tân Biên" },
          { code: 26011, name: "Phường Hố Nai" },
          { code: 26014, name: "Phường Tân Hòa" },
          { code: 26017, name: "Phường Tân Hiệp" },
          { code: 26020, name: "Phường Bửu Long" },
          { code: 26023, name: "Phường Tân Tiến" },
          { code: 26026, name: "Phường Tam Hiệp" },
        ],
      },
    ],
  },
  {
    code: 92,
    name: "Thành phố Cần Thơ",
    districts: [
      {
        code: 916,
        name: "Quận Ninh Kiều",
        wards: [
          { code: 31117, name: "Phường Cái Khế" },
          { code: 31120, name: "Phường An Hòa" },
          { code: 31123, name: "Phường Thới Bình" },
          { code: 31126, name: "Phường An Nghiệp" },
          { code: 31129, name: "Phường An Cư" },
          { code: 31135, name: "Phường Tân An" },
          { code: 31144, name: "Phường Xuân Khánh" },
          { code: 31147, name: "Phường Hưng Lợi" },
          { code: 31149, name: "Phường An Khánh" },
        ],
      },
    ],
  },
  {
    code: 31,
    name: "Thành phố Hải Phòng",
    districts: [
      {
        code: 303,
        name: "Quận Hồng Bàng",
        wards: [
          { code: 11296, name: "Phường Quán Toan" },
          { code: 11299, name: "Phường Hùng Vương" },
          { code: 11302, name: "Phường Sở Dầu" },
          { code: 11305, name: "Phường Thượng Lý" },
          { code: 11308, name: "Phường Hạ Lý" },
          { code: 11311, name: "Phường Minh Khai" },
          { code: 11314, name: "Phường Trại Chuối" },
          { code: 11317, name: "Phường Hoàng Văn Thụ" },
        ],
      },
    ],
  },
];

let cachedProvinces: VnProvince[] | null = null;
const cachedDistrictsByProvince = new Map<number, VnDistrict[]>();
const cachedWardsByDistrict = new Map<number, VnWard[]>();

export function normalizeVnAdminName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(
      /\b(thanh pho|tp\.?|tinh|quan|q\.?|huyen|thi xa|phuong|p\.?|xa|thi tran)\b/g,
      " "
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function matchAdminName<T extends { name: string }>(
  list: T[],
  input: string
): T | undefined {
  const raw = input.trim();
  if (!raw) return undefined;
  const exact = list.find((item) => item.name.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;
  const norm = normalizeVnAdminName(raw);
  if (!norm) return undefined;
  return list.find((item) => {
    const itemNorm = normalizeVnAdminName(item.name);
    return itemNorm === norm || itemNorm.includes(norm) || norm.includes(itemNorm);
  });
}

export async function fetchVietnamProvinces(
  signal?: AbortSignal
): Promise<VnProvince[]> {
  if (cachedProvinces) return cachedProvinces;
  try {
    const res = await fetch("https://provinces.open-api.vn/api/p/", {
      method: "GET",
      signal,
    });
    if (!res.ok) throw new Error("Failed");
    const data = (await res.json()) as VnProvince[];
    if (Array.isArray(data) && data.length > 0) {
      cachedProvinces = data;
      return data;
    }
  } catch {
    // Fallback offline list
  }
  return FALLBACK_PROVINCES;
}

export async function fetchVietnamDistricts(
  provinceCode: number,
  signal?: AbortSignal
): Promise<VnDistrict[]> {
  const cached = cachedDistrictsByProvince.get(provinceCode);
  if (cached) return cached;

  const fallback = FALLBACK_PROVINCES.find((p) => p.code === provinceCode)?.districts;
  try {
    const res = await fetch(
      `https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`,
      { method: "GET", signal }
    );
    if (!res.ok) throw new Error("Failed");
    const data = (await res.json()) as VnProvince;
    if (Array.isArray(data.districts) && data.districts.length > 0) {
      cachedDistrictsByProvince.set(provinceCode, data.districts);
      return data.districts;
    }
  } catch {
    // Fallback offline list
  }
  return fallback ?? [];
}

export async function fetchVietnamWards(
  districtCode: number,
  signal?: AbortSignal
): Promise<VnWard[]> {
  const cached = cachedWardsByDistrict.get(districtCode);
  if (cached) return cached;

  let fallback: VnWard[] | undefined;
  for (const p of FALLBACK_PROVINCES) {
    const d = p.districts?.find((dist) => dist.code === districtCode);
    if (d?.wards) {
      fallback = d.wards;
      break;
    }
  }

  try {
    const res = await fetch(
      `https://provinces.open-api.vn/api/d/${districtCode}?depth=2`,
      { method: "GET", signal }
    );
    if (!res.ok) throw new Error("Failed");
    const data = (await res.json()) as VnDistrict;
    if (Array.isArray(data.wards) && data.wards.length > 0) {
      cachedWardsByDistrict.set(districtCode, data.wards);
      return data.wards;
    }
  } catch {
    // Fallback offline list
  }
  return fallback ?? [];
}

export function getFallbackProvinces(): VnProvince[] {
  return FALLBACK_PROVINCES;
}

/**
 * Tách địa chỉ đã lưu (kể cả chuỗi nối bằng dấu ",") thành các thành phần.
 */
export function parseAddressParts(saved?: {
  streetAddress?: string;
  ward?: string;
  district?: string;
  city?: string;
}): {
  streetAddress: string;
  ward: string;
  district: string;
  city: string;
} {
  if (!saved) {
    return { streetAddress: "", ward: "", district: "", city: "" };
  }
  const hasStructured = Boolean(
    saved.city?.trim() || saved.district?.trim() || saved.ward?.trim()
  );
  if (hasStructured) {
    return {
      streetAddress: saved.streetAddress?.trim() ?? "",
      ward: saved.ward?.trim() ?? "",
      district: saved.district?.trim() ?? "",
      city: saved.city?.trim() ?? "",
    };
  }

  const raw = saved.streetAddress?.trim() ?? "";
  if (!raw) return { streetAddress: "", ward: "", district: "", city: "" };
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length >= 4) {
    return {
      streetAddress: parts.slice(0, parts.length - 3).join(", "),
      ward: parts[parts.length - 3],
      district: parts[parts.length - 2],
      city: parts[parts.length - 1],
    };
  }
  if (parts.length === 3) {
    return {
      streetAddress: parts[0],
      ward: "",
      district: parts[1],
      city: parts[2],
    };
  }
  if (parts.length === 2) {
    return {
      streetAddress: parts[0],
      ward: "",
      district: "",
      city: parts[1],
    };
  }
  return { streetAddress: raw, ward: "", district: "", city: "" };
}

/**
 * Nối địa chỉ thành chuỗi hoàn chỉnh cách nhau bằng dấu phẩy.
 */
export function formatCommaAddress(parts: {
  streetAddress?: string;
  ward?: string;
  district?: string;
  city?: string;
}): string {
  return [parts.streetAddress, parts.ward, parts.district, parts.city]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(", ");
}
