"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { brandConfig } from "@/config/brand";

const BRAND_PILLARS = [
  {
    number: "01",
    title: "MINIMAL FORM",
    desc: "Cấu trúc phom dáng tinh gọn, lược bỏ mọi chi tiết thừa để tập trung vào tỷ lệ cơ thể và đường cắt may chuẩn xác.",
  },
  {
    number: "02",
    title: "SUBSTANTIAL TEXTILES",
    desc: "Ưu tiên sợi cotton dệt mật độ cao (260gsm – 320gsm), linen thoáng nhẹ và vải dệt giữ phom tự nhiên qua nhiều lần giặt.",
  },
  {
    number: "03",
    title: "ARTISAN FINISHING",
    desc: "Từng chi tiết thêu, in lụa và dây rút xâu hạt thủ công được hoàn thiện trực tiếp tại xưởng Studio ở TP. Hồ Chí Minh.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-white text-[#141413]">
      {/* Hero Banner Giới thiệu thương hiệu */}
      <section className="border-b border-[#E6E4DF] bg-[#FAF9F7]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] tracking-[0.26em] text-neutral-500 uppercase">
              ABOUT {brandConfig.name}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[0.04em] uppercase leading-[1.12]">
              MINIMAL FORM,
              <br />
              QUIET CONFIDENCE.
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed max-w-xl">
              Được thành lập tại TP. Hồ Chí Minh, <strong>{brandConfig.name}</strong> theo đuổi ngôn
              ngữ thiết kế tối giản đương đại — nơi những món đồ cơ bản hằng ngày như áo thun gân,
              tank top, quần âu ống suông hay short resort được nâng tầm bằng chất liệu dày dặn và
              tỷ lệ cắt may chỉn chu.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/products"
                className="font-display inline-flex items-center gap-2 bg-[#141413] px-6 py-3 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-neutral-800 transition-colors"
              >
                <span>KHÁM PHÁ BỘ SƯU TẬP</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/faq"
                className="font-display inline-flex items-center gap-2 border border-[#141413] px-6 py-3 text-xs font-medium tracking-[0.16em] text-[#141413] uppercase hover:bg-[#141413] hover:text-white transition-colors"
              >
                <span>CÂU HỎI THƯỜNG GẶP (FAQ)</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="aspect-[3/4] overflow-hidden bg-[#EFECE6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/products/raglan-tee-2.jpg"
                alt="Humble Narcissist Lookbook"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] overflow-hidden bg-[#EFECE6] translate-y-4 sm:translate-y-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/products/ribbed-tank-2.jpg"
                alt="Humble Narcissist Studio"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3 Trụ cột thiết kế */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
            DESIGN PHILOSOPHY
          </p>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase">
            TRIẾT LÝ THIẾT KẾ & CHẤT LIỆU
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {BRAND_PILLARS.map((item) => (
            <div
              key={item.number}
              className="border border-[#E6E4DF] bg-white p-7 space-y-3"
            >
              <span className="font-display text-xs tracking-[0.2em] text-neutral-400">
                {item.number}
              </span>
              <h3 className="font-display text-lg font-medium tracking-[0.06em] uppercase">
                {item.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Studio & Thông tin liên hệ */}
      <section className="border-t border-[#E6E4DF] bg-[#FAF9F7]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 aspect-[4/5] overflow-hidden bg-[#EFECE6]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/products/raglan-tee-1.jpg"
              alt="Humble Narcissist Atelier"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="md:col-span-7 space-y-6">
            <div>
              <p className="text-[10px] tracking-[0.24em] text-neutral-400 uppercase">
                STUDIO & CLIENT CONTACT
              </p>
              <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-medium tracking-[0.05em] uppercase">
                GHÉ THĂM STUDIO & LIÊN HỆ
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Khách hàng có thể trải nghiệm trực tiếp chất liệu, thử size và mua sắm tại Studio
              chính thức của {brandConfig.name}, hoặc liên hệ trực tuyến để được tư vấn số đo phù
              hợp nhất.
            </p>

            <div className="border border-[#E6E4DF] bg-white p-6 space-y-3.5 text-xs sm:text-[13px] text-neutral-700">
              <p className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#141413] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#141413]">Địa chỉ Studio:</strong>{" "}
                  {brandConfig.contact.storeAddress}
                </span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#141413] shrink-0" />
                <span>
                  <strong className="text-[#141413]">Hotline:</strong>{" "}
                  {brandConfig.contact.hotline} ({brandConfig.contact.hours})
                </span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#141413] shrink-0" />
                <span>
                  <strong className="text-[#141413]">Email:</strong>{" "}
                  <a
                    href={`mailto:${brandConfig.contact.email}`}
                    className="underline underline-offset-4 text-[#141413]"
                  >
                    {brandConfig.contact.email}
                  </a>
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
