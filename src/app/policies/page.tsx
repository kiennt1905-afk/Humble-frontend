"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, RefreshCw, Ruler, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useStore } from "@/context/StoreContext";

export default function PoliciesAndGuidesPage() {
  const { products } = useStore();

  return (
    <div className="bg-white">
      {/* Header trang Chính sách & Hướng dẫn */}
      <section className="border-b border-[#E6E4DF] bg-[#F7F6F3]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 text-center">
          <p className="text-[11px] tracking-[0.26em] text-neutral-500 uppercase">
            CLIENT SERVICES & CARE
          </p>
          <h1 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[0.06em] uppercase text-[#141413]">
            BẢNG SIZE, BẢO QUẢN & CHÍNH SÁCH ĐỔI TRẢ
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-600 leading-relaxed">
            Mọi sản phẩm từ {brandConfig.name} đều được thiết kế theo thông số đo riêng cho từng size
            và đi kèm quy trình hỗ trợ đổi size, bảo hành minh bạch.
          </p>

          {/* Thanh neo nhanh */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            {[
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
        {/* 1. BẢNG SIZE & CÁCH LẤY SỐ ĐO */}
        <section id="size-guide" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <Ruler className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <div>
              <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                SIZE & MEASUREMENTS
              </p>
              <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
                1. BẢNG SIZE & HƯỚNG DẪN ĐO CHI TIẾT
              </h2>
            </div>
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

          {/* Tổng hợp bảng size thực tế theo từng dòng sản phẩm */}
          <div className="space-y-8 pt-2">
            {products.slice(0, 5).map((prod) => {
              const cols = prod.sizeColumns ?? {
                lengthLabel: "Chiều dài",
                widthLabel: "Độ rộng",
                secondaryLabel: "Vai / Vòng eo",
              };
              return (
                <div key={prod.id} className="border border-[#E6E4DF] bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] bg-[#FAF9F7] px-5 py-3.5">
                    <div>
                      <Link
                        href={`/products/${prod.slug}`}
                        className="font-display text-base font-medium tracking-[0.05em] uppercase hover:underline"
                      >
                        {prod.name}
                      </Link>
                      <p className="text-xs text-neutral-500">
                        Size: {prod.sizeChart.map((r) => r.size).join(" / ")} • {prod.modelInfo}
                      </p>
                    </div>
                    <Link
                      href={`/products/${prod.slug}`}
                      className="text-[11px] font-medium tracking-[0.14em] uppercase underline underline-offset-4 text-neutral-700 hover:text-black"
                    >
                      Xem sản phẩm →
                    </Link>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-[13px]">
                      <thead>
                        <tr className="border-b border-[#E6E4DF] text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                          <th className="py-3 px-5">Size</th>
                          <th className="py-3 px-5">{cols.lengthLabel}</th>
                          <th className="py-3 px-5">{cols.widthLabel}</th>
                          <th className="py-3 px-5">{cols.secondaryLabel}</th>
                          <th className="py-3 px-5">Gợi ý chiều cao & cân nặng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EEE9]">
                        {prod.sizeChart.map((row) => (
                          <tr key={row.size} className="hover:bg-[#FAF9F7]">
                            <td className="py-3 px-5 font-semibold text-[#141413]">
                              {row.size}
                            </td>
                            <td className="py-3 px-5 text-neutral-700">{row.length}</td>
                            <td className="py-3 px-5 text-neutral-700">{row.width}</td>
                            <td className="py-3 px-5 text-neutral-700">
                              {row.shoulderOrWaist}
                            </td>
                            <td className="py-3 px-5 text-neutral-500">{row.fitNote}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ */}
        <section id="return-policy" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <RefreshCw className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <div>
              <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                WARRANTY & EXCHANGE POLICY
              </p>
              <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
                2. CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ
              </h2>
            </div>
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
            <div>
              <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                GARMENT CARE INSTRUCTIONS
              </p>
              <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
                3. HƯỚNG DẪN BẢO QUẢN SẢN PHẨM
              </h2>
            </div>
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

        {/* 4. VẬN CHUYỂN, THANH TOÁN & THÔNG TIN LIÊN LẠC */}
        <section id="shipping-contact" className="scroll-mt-28 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E6E4DF] pb-4">
            <Truck className="h-5 w-5 text-[#141413] stroke-[1.5]" />
            <div>
              <p className="text-[10px] tracking-[0.22em] text-neutral-400 uppercase">
                SHIPPING, PAYMENT & CONTACT
              </p>
              <h2 className="font-display text-2xl font-medium tracking-[0.05em] uppercase">
                4. VẬN CHUYỂN, THANH TOÁN & LIÊN HỆ
              </h2>
            </div>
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

              <div className="pt-2 flex items-center gap-4">
                <a
                  href={brandConfig.socials.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title={`Instagram (${brandConfig.socials.instagram.handle})`}
                  className="text-[#141413] hover:opacity-55 transition-opacity"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
                <a
                  href={brandConfig.socials.facebook.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title={`Facebook (${brandConfig.socials.facebook.handle})`}
                  className="text-[#141413] hover:opacity-55 transition-opacity"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
