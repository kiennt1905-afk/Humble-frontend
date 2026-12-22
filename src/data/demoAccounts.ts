import { CustomerUser } from "@/types/store";

export interface RegisteredAccount extends CustomerUser {
  password: string;
}

export const DEMO_ACCOUNTS: RegisteredAccount[] = [
  {
    id: "cust-demo-01",
    fullName: "Nguyễn Minh Khôi",
    email: "khachhang@humble.vn",
    phone: "0908123456",
    password: "123",
    savedAddress: {
      fullName: "Nguyễn Minh Khôi",
      phone: "0908123456",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Phường Bến Nghé",
      streetAddress: "42 Nguyễn Huệ",
      note: "Giao giờ hành chính giúp mình",
    },
  },
];
