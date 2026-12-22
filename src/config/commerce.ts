/**
 * Cấu hình Thanh toán VietQR, Phí vận chuyển, Thông tin liên hệ & Mạng xã hội.
 */
export const commerceConfig = {
  paymentQr: {
    bankName: "Vietcombank",
    bankBin: "970436",
    accountNumber: "1029384756",
    accountHolder: "HUMBLE NARCISSIST STUDIO",
    timeoutMinutes: 15,
  },
  shippingFee: {
    standard: 30000,
    freeThreshold: 800000,
  },
  contact: {
    companyName: "HUMBLE NARCISSIST GARMENTS STUDIO",
    storeAddress: "Studio & Showroom: Quận 1, TP. Hồ Chí Minh",
    hotline: "0908 123 456",
    email: "contact@humblenarcissist.vn",
    hours: "10:00 – 21:30 (Thứ 2 – Chủ nhật)",
  },
  socials: {
    instagram: {
      label: "Instagram",
      handle: "@humblenarcissist",
      url: "https://www.instagram.com/",
    },
    facebook: {
      label: "Facebook",
      handle: "Humble Narcissist",
      url: "https://www.facebook.com/",
    },
  },
} as const;
