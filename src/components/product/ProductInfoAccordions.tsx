"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Product } from "@/types/store";

type AccordionSection = "info" | "size" | "care" | "warranty";

export function ProductInfoAccordions({ product }: { product: Product }) {
  const [openSection, setOpenSection] = useState<AccordionSection | null>(
    "info"
  );

  const sizeColumns = product.sizeColumns ?? {
    lengthLabel: "Chiều dài",
    widthLabel: "Độ rộng",
    secondaryLabel: "Vai / Vòng eo",
  };

  return (
    <div className="divide-y divide-[#E6E4DF] border-t border-b border-[#E6E4DF] pt-1">
      {/* Mục 1: Thông tin sản phẩm */}
      <div>
        <button
          type="button"
          onClick={() =>
            setOpenSection(openSection === "info" ? null : "info")
          }
          className="flex w-full items-center justify-between py-4 font-display text-xs font-medium tracking-[0.15em] uppercase text-[#141413] cursor-pointer"
        >
          <span>THÔNG TIN SẢN PHẨM</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              openSection === "info" ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSection === "info" && (
          <div className="pb-5 space-y-3 text-xs text-neutral-600">
            {product.specs && product.specs.length > 0 && (
              <dl className="divide-y divide-[#F0EEE9] border border-[#E6E4DF] bg-[#FAF9F7]">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-12 px-3.5 py-2 gap-2"
                  >
                    <dt className="col-span-5 font-medium text-[#141413]">
                      {spec.label}
                    </dt>
                    <dd className="col-span-7 text-neutral-600">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
              {product.fabric.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Mục 2: Bảng size & Số đo */}
      <div>
        <button
          type="button"
          onClick={() =>
            setOpenSection(openSection === "size" ? null : "size")
          }
          className="flex w-full items-center justify-between py-4 font-display text-xs font-medium tracking-[0.15em] uppercase text-[#141413] cursor-pointer"
        >
          <span>BẢNG SIZE & SỐ ĐO</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              openSection === "size" ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSection === "size" && (
          <div className="pb-5 space-y-3">
            <div className="overflow-x-auto border border-[#E6E4DF]">
              <table className="w-full text-left text-[11px] sm:text-xs">
                <thead>
                  <tr className="border-b border-[#E6E4DF] bg-[#FAF9F7] font-medium text-[#141413]">
                    <th className="py-2 px-2.5">Size</th>
                    <th className="py-2 px-2.5">{sizeColumns.lengthLabel}</th>
                    <th className="py-2 px-2.5">{sizeColumns.widthLabel}</th>
                    <th className="py-2 px-2.5">{sizeColumns.secondaryLabel}</th>
                    <th className="py-2 px-2.5">Gợi ý cơ thể</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEE9] text-neutral-600">
                  {product.sizeChart.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2 px-2.5 font-semibold text-[#141413]">
                        {row.size}
                      </td>
                      <td className="py-2 px-2.5">{row.length}</td>
                      <td className="py-2 px-2.5">{row.width}</td>
                      <td className="py-2 px-2.5">{row.shoulderOrWaist}</td>
                      <td className="py-2 px-2.5">{row.fitNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              * Số đo trải phẳng, sai số cho phép ±1 – 1.5cm. Cần tư vấn size riêng? Nhắn ngay cho chúng tôi qua{" "}
              <a
                href={brandConfig.socials.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#141413]"
              >
                Instagram
              </a>{" "}
              hoặc{" "}
              <a
                href={brandConfig.socials.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#141413]"
              >
                Facebook
              </a>
              .
            </p>
          </div>
        )}
      </div>

      {/* Mục 3: Hướng dẫn bảo quản */}
      <div>
        <button
          type="button"
          onClick={() =>
            setOpenSection(openSection === "care" ? null : "care")
          }
          className="flex w-full items-center justify-between py-4 font-display text-xs font-medium tracking-[0.15em] uppercase text-[#141413] cursor-pointer"
        >
          <span>HƯỚNG DẪN BẢO QUẢN</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              openSection === "care" ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSection === "care" && (
          <ul className="pb-5 space-y-1.5 text-xs text-neutral-600 list-disc pl-4 leading-relaxed">
            {product.care.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Mục 4: Chính sách bảo hành & Đổi trả */}
      <div>
        <button
          type="button"
          onClick={() =>
            setOpenSection(openSection === "warranty" ? null : "warranty")
          }
          className="flex w-full items-center justify-between py-4 font-display text-xs font-medium tracking-[0.15em] uppercase text-[#141413] cursor-pointer"
        >
          <span>CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              openSection === "warranty" ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSection === "warranty" && (
          <div className="pb-5 space-y-2 text-xs text-neutral-600 leading-relaxed">
            <p>
              • <strong className="text-[#141413]">Đổi size / sản phẩm:</strong> Hỗ trợ đổi 01 lần trong vòng{" "}
              <strong>07 ngày</strong> kể từ ngày nhận hàng (sản phẩm nguyên tag, chưa qua sử dụng/giặt ủi, kèm video mở hộp liền mạch).
            </p>
            <p>
              • <strong className="text-[#141413]">Bảo hành lỗi sản xuất:</strong> Miễn phí 100% chi phí vận chuyển 2 chiều nếu sản phẩm có lỗi đường may, hình in, phụ liệu hoặc giao sai mẫu.
            </p>
            <p>
              • <strong className="text-[#141413]">Quy tắc giữ kho & hủy đơn:</strong> Đơn VietQR được giữ tồn kho tự động trong <strong>15 phút</strong>. Khách hàng được hủy đơn trực tuyến trước khi nhân viên bấm nhận chuẩn bị hàng.
            </p>
            <Link
              href="/policies#return-policy"
              className="inline-block pt-1 font-medium text-[#141413] underline underline-offset-4"
            >
              Xem toàn văn chính sách đổi trả & bảo hành →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
