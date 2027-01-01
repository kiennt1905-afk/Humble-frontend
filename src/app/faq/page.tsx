"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { brandConfig } from "@/config/brand";

const TOPS_SIZE_CHART = [
  {
    size: "S",
    length: "66 cm",
    width: "50 cm",
    shoulder: "44 cm",
    fitNote: "1m58 – 1m68 / 48 – 58kg",
  },
  {
    size: "M",
    length: "68 cm",
    width: "52 cm",
    shoulder: "46 cm",
    fitNote: "1m68 – 1m75 / 58 – 68kg",
  },
  {
    size: "L",
    length: "70 cm",
    width: "55 cm",
    shoulder: "48 cm",
    fitNote: "1m74 – 1m82 / 68 – 78kg",
  },
  {
    size: "XL",
    length: "72 cm",
    width: "58 cm",
    shoulder: "50 cm",
    fitNote: "1m80 – 1m88 / 78 – 88kg",
  },
];

const BOTTOMS_SIZE_CHART = [
  {
    size: "S",
    waist: "72 – 76 cm",
    hip: "98 cm",
    length: "98 cm (Short: 46 cm)",
    fitNote: "1m58 – 1m68 / 48 – 58kg",
  },
  {
    size: "M",
    waist: "77 – 81 cm",
    hip: "102 cm",
    length: "100 cm (Short: 48 cm)",
    fitNote: "1m68 – 1m75 / 58 – 68kg",
  },
  {
    size: "L",
    waist: "82 – 86 cm",
    hip: "106 cm",
    length: "102 cm (Short: 50 cm)",
    fitNote: "1m74 – 1m82 / 68 – 78kg",
  },
  {
    size: "XL",
    waist: "87 – 92 cm",
    hip: "110 cm",
    length: "104 cm (Short: 52 cm)",
    fitNote: "1m80 – 1m88 / 78 – 88kg",
  },
];

const FAQ_ITEMS = [
  {
    q: "Tôi có thể hủy đơn hàng sau khi đã đặt không?",
    a: "Đối với đơn COD hoặc đơn vừa thanh toán VietQR, bạn có thể bấm Hủy đơn trực tuyến ngay trong trang Chi tiết đơn hàng khi đơn chưa được nhân viên bấm Nhận chuẩn bị hàng. Khi đơn đã chuyển sang Đang chuẩn bị hàng, quyền hủy trực tuyến sẽ được khóa để đảm bảo quy trình đóng gói.",
  },
  {
    q: "Thanh toán chuyển khoản VietQR giữ tồn kho trong bao lâu?",
    a: "Ngay khi bạn khởi tạo đơn hàng thanh toán QR, hệ thống tự động tạm giữ đúng số lượng SKU cho bạn trong 15 phút. Nếu quá 15 phút chưa nhận được chuyển khoản, phiên QR sẽ tự động đóng và hoàn trả tồn kho về hệ thống.",
  },
  {
    q: "Thời gian giao hàng mất bao lâu và phí vận chuyển tính thế nào?",
    a: "Nội thành TP. Hồ Chí Minh giao từ 1 – 2 ngày làm việc; các tỉnh thành khác từ 2 – 4 ngày làm việc. Miễn phí vận chuyển cho đơn hàng từ 800.000₫; các đơn dưới 800.000₫ áp dụng phí đồng giá 30.000₫.",
  },
  {
    q: "Tôi mặc không vừa size thì có được đổi không?",
    a: "Có. Humble Narcissist hỗ trợ đổi size, đổi màu hoặc đổi mẫu (giá trị bằng hoặc cao hơn) 01 lần trong vòng 07 ngày kể từ khi nhận hàng, với điều kiện sản phẩm còn nguyên tem/nhãn dệt, chưa giặt ủi và có video mở hộp liền mạch.",
  },
  {
    q: "Nếu sản phẩm bị lỗi từ nhà sản xuất thì xử lý ra sao?",
    a: "Với mọi lỗi kỹ thuật từ nhà sản xuất (bung chỉ, lỗi in/thêu, lỗi phụ liệu hoặc giao sai mẫu/size), Humble Narcissist chịu 100% chi phí vận chuyển 2 chiều để đổi mới hoặc bảo hành sản phẩm cho bạn.",
  },
  {
    q: "Tôi chọn size như thế nào nếu phân vân giữa 2 size?",
    a: "Bạn có thể xem thông số đo trải phẳng chi tiết ở Bảng Size bên dưới hoặc ngay trong từng trang sản phẩm. Nếu số đo nằm giữa 2 size, hãy ưu tiên size lớn hơn để giữ phom thoải mái hoặc nhắn trực tiếp qua Instagram / Facebook để đội ngũ tư vấn.",
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="bg-white">
      {/* Header trang FAQ */}
      <section className="border-b border-[#E6E4DF] bg-[#F7F6F3]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[0.06em] uppercase text-[#141413]">
            CÂU HỎI THƯỜNG GẶP &amp; CHÍNH SÁCH
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-600 leading-relaxed">
            Giải đáp nhanh về đặt hàng, thanh toán VietQR, bảng size, bảo quản sản phẩm và quy
            trình đổi trả tại {brandConfig.name}.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            {[
              { href: "#faq-list", label: "CÂU HỎI THƯỜNG GẶP" },
              { href: "#size-guide", label: "BẢNG SIZE & SỐ ĐO" },
              { href: "#return-policy", label: "BẢO HÀNH & ĐỔI TRẢ" },
              { href: "#care-guide", label: "HƯỚNG DẪN BẢO QUẢN" },
              { href: "#shipping-contact", label: "VẬN CHUYỂN & LIÊN HỆ" },
            ].map((nav) => (
              <a
                key={nav.href}
                href={nav.href}
                className="border border-[#D5D2CA] bg-white px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase text-neutral-800 hover:border-[#141413] hover:text-[#141413] transition-colors"
              >
                {nav.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-16">
        {/* 0. CÂU HỎI THƯỜNG GẶP (ACCORDION) */}
        <section id="faq-list" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <HelpCircle className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
              CÂU HỎI THƯỜNG GẶP
            </h2>
          </div>

          <div className="divide-y divide-[#E6E4DF] border border-[#E6E4DF] bg-white">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#141413]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#141413]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#F0EEE9] bg-[#FAF9F7] px-5 py-4 text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 1. BẢNG SIZE & CÁCH LẤY SỐ ĐO */}
        <section id="size-guide" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <Ruler className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
              1. BẢNG SIZE &amp; HƯỚNG DẪN ĐO CHI TIẾT
            </h2>
          </div>

          <div className="bg-[#F7F6F3] p-6 space-y-3 text-xs sm:text-sm text-neutral-700 leading-relaxed">
            <p className="font-semibold text-[#141413] uppercase tracking-[0.1em] text-xs">
              Quy ước đo sản phẩm trải phẳng:
            </p>
            <ul className="space-y-2 list-disc pl-5">
              {brandConfig.policies.measurementGuide.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-8 pt-2">
            {/* Bảng size Áo */}
            <div className="border border-[#E6E4DF] bg-white">
              <div className="border-b border-[#E6E4DF] bg-[#FAF9F7] px-5 py-3.5">
                <h3 className="font-display text-base font-medium tracking-[0.05em] uppercase text-[#141413]">
                  BẢNG SIZE ÁO (TOPS — ÁO THUN / TANK TOP / POLO / ÁO KHOÁC)
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Thông số đo trải phẳng tham khảo chung cho các dòng áo
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                      <th className="py-3 px-5">Size</th>
                      <th className="py-3 px-5">Chiều dài</th>
                      <th className="py-3 px-5">Rộng ngực</th>
                      <th className="py-3 px-5">Ngang vai</th>
                      <th className="py-3 px-5">Gợi ý chiều cao &amp; cân nặng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EEE9]">
                    {TOPS_SIZE_CHART.map((row) => (
                      <tr key={row.size} className="hover:bg-[#FAF9F7]">
                        <td className="py-3 px-5 font-semibold text-[#141413]">
                          {row.size}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.length}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.width}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.shoulder}
                        </td>
                        <td className="py-3 px-5 text-neutral-500">
                          {row.fitNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bảng size Quần */}
            <div className="border border-[#E6E4DF] bg-white">
              <div className="border-b border-[#E6E4DF] bg-[#FAF9F7] px-5 py-3.5">
                <h3 className="font-display text-base font-medium tracking-[0.05em] uppercase text-[#141413]">
                  BẢNG SIZE QUẦN (BOTTOMS — QUẦN DÀI / QUẦN SHORT)
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Thông số vòng eo, vòng mông và chiều dài tiêu chuẩn
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                      <th className="py-3 px-5">Size</th>
                      <th className="py-3 px-5">Vòng eo</th>
                      <th className="py-3 px-5">Vòng mông</th>
                      <th className="py-3 px-5">Chiều dài</th>
                      <th className="py-3 px-5">Gợi ý chiều cao &amp; cân nặng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EEE9]">
                    {BOTTOMS_SIZE_CHART.map((row) => (
                      <tr key={row.size} className="hover:bg-[#FAF9F7]">
                        <td className="py-3 px-5 font-semibold text-[#141413]">
                          {row.size}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.waist}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.hip}
                        </td>
                        <td className="py-3 px-5 text-neutral-700">
                          {row.length}
                        </td>
                        <td className="py-3 px-5 text-neutral-500">
                          {row.fitNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ */}
        <section id="return-policy" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <RefreshCw className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
              2. CHÍNH SÁCH BẢO HÀNH &amp; ĐỔI TRẢ
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {brandConfig.policies.warrantyAndReturn.map((item, idx) => (
              <div
                key={idx}
                className="border border-[#E6E4DF] bg-white p-6 space-y-2"
              >
                <h3 className="font-display text-base font-medium tracking-[0.05em] uppercase text-[#141413]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. HƯỚNG DẪN BẢO QUẢN TRANG PHỤC */}
        <section id="care-guide" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <Sparkles className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
              3. HƯỚNG DẪN BẢO QUẢN SẢN PHẨM
            </h2>
          </div>

          <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 sm:p-8">
            <ul className="space-y-3 text-xs sm:text-[13px] text-neutral-700 leading-relaxed">
              {brandConfig.policies.generalCare.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-display text-sm font-medium text-[#141413] shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. VẬN CHUYỂN, THANH TOÁN & LIÊN HỆ */}
        <section id="shipping-contact" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <Truck className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
              4. VẬN CHUYỂN, THANH TOÁN &amp; LIÊN HỆ
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="border border-[#E6E4DF] p-6 space-y-3 text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
              <div className="flex items-center gap-2 text-[#141413]">
                <ShieldCheck className="h-4 w-4" />
                <h3 className="font-display text-base font-medium tracking-[0.05em] uppercase">
                  Giao hàng & Giữ tồn kho
                </h3>
              </div>
              <p>
                • Miễn phí vận chuyển tiêu chuẩn cho mọi đơn hàng từ{" "}
                <strong className="text-[#141413]">800.000₫</strong> (đơn dưới 800.000₫ phí đồng giá 30.000₫).
              </p>
              <p>
                • Thời gian giao hàng dự kiến: Nội thành TP.HCM từ 1 – 2 ngày làm việc; các tỉnh thành khác từ 2 – 4 ngày làm việc.
              </p>
              <p>
                • Hỗ trợ thanh toán khi nhận hàng (COD) hoặc chuyển khoản VietQR tự động giữ hàng trong 15 phút.
              </p>
            </div>

            <div className="border border-[#E6E4DF] p-6 space-y-3.5 text-xs sm:text-[13px] text-neutral-600">
              <h3 className="font-display text-base font-medium tracking-[0.05em] uppercase text-[#141413]">
                Kết nối trực tiếp với {brandConfig.name}
              </h3>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#141413] shrink-0" />
                <span>
                  Email:{" "}
                  <a
                    href={`mailto:${brandConfig.contact.email}`}
                    className="font-medium text-[#141413] underline underline-offset-4"
                  >
                    {brandConfig.contact.email}
                  </a>
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#141413] shrink-0" />
                <span>
                  Hotline: <strong className="text-[#141413]">{brandConfig.contact.hotline}</strong> ({brandConfig.contact.hours})
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#141413] shrink-0" />
                <span>{brandConfig.contact.storeAddress}</span>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
