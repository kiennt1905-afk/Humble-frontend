"use client";

import React from "react";
import { CheckCircle2, Printer, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Order } from "@/types/store";
import { formatDateTime, formatVND } from "@/lib/format";

interface PosReceiptModalProps {
  order: Order;
  onClose: () => void;
}

export function PosReceiptModal({ order, onClose }: PosReceiptModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-4">
          <div className="flex items-center gap-2.5 text-emerald-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#202124]">
                Thanh toán thành công
              </p>
              <p className="text-[11px] text-[#5F6368]">
                Hóa đơn bán lẻ tại quầy • {order.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
            aria-label="Đóng hóa đơn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-5 font-mono text-xs text-[#202124] space-y-4">
          <div className="text-center space-y-1 border-b border-dashed border-[#DADCE0] pb-3">
            <p className="font-sans text-sm font-bold tracking-[0.12em] uppercase">
              {brandConfig.name}
            </p>
            <p className="text-[11px] text-[#5F6368]">
              {brandConfig.contact.storeAddress}
            </p>
            <p className="text-[11px] text-[#5F6368]">
              Hotline: {brandConfig.contact.hotline}
            </p>
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#5F6368]">Mã hóa đơn:</span>
              <span className="font-bold">{order.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6368]">Thời gian:</span>
              <span>{formatDateTime(order.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6368]">Thu ngân:</span>
              <span>{order.handledByStaffName ?? "Staff"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6368]">Khách hàng:</span>
              <span>
                {order.posCustomer?.fullName ?? order.address.fullName}
                {order.posCustomer?.phone ? ` (${order.posCustomer.phone})` : ""}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6368]">Thanh toán:</span>
              <span className="font-semibold">
                {order.paymentMethod === "CASH"
                  ? "Tiền mặt"
                  : "Chuyển khoản QR"}
              </span>
            </div>
          </div>

          <div className="border-t border-b border-dashed border-[#DADCE0] py-3 space-y-2.5">
            {order.items.map((item) => (
              <div key={item.sku} className="space-y-0.5">
                <p className="font-sans font-semibold text-xs text-[#202124]">
                  {item.productName}
                </p>
                <div className="flex justify-between text-[11px] text-[#5F6368]">
                  <span>
                    {item.sku} ({item.size}) × {item.quantity}
                  </span>
                  <span className="font-medium text-[#202124]">
                    {formatVND(item.unitPrice * item.quantity)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between font-bold text-sm">
              <span>Tổng thanh toán</span>
              <span>{formatVND(order.totalAmount)}</span>
            </div>
            {order.paymentMethod === "CASH" &&
              order.cashReceived !== undefined && (
                <>
                  <div className="flex justify-between text-[11px] text-[#5F6368]">
                    <span>Tiền khách đưa</span>
                    <span>{formatVND(order.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-emerald-700">
                    <span>Tiền thừa trả khách</span>
                    <span>{formatVND(order.cashChange ?? 0)}</span>
                  </div>
                </>
              )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1A73E8] py-2.5 px-4 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>In hóa đơn</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DADCE0] px-5 py-2.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
