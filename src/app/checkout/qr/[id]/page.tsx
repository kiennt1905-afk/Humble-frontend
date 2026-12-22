"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
  TimerOff,
  Webhook,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { brandConfig } from "@/config/brand";
import { formatVND } from "@/lib/format";

/**
 * Tạo ma trận mã QR minh họa trực quan cố định theo mã đơn hàng
 */
function SimulatedQrMatrix({ seed }: { seed: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number, top: number, left: number) => {
      const dr = r - top;
      const dc = c - left;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    };

    const grid: boolean[][] = [];
    for (let r = 0; r < size; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c++) {
        const f1 = isFinder(r, c, 0, 0);
        const f2 = isFinder(r, c, 0, size - 7);
        const f3 = isFinder(r, c, size - 7, 0);
        if (f1 !== null) {
          row.push(f1);
        } else if (f2 !== null) {
          row.push(f2);
        } else if (f3 !== null) {
          row.push(f3);
        } else if (
          (r === 7 && (c <= 7 || c >= size - 8)) ||
          (c === 7 && (r <= 7 || r >= size - 8)) ||
          (r === size - 8 && c <= 7)
        ) {
          row.push(false);
        } else {
          hash ^= r * 31 + c * 17;
          hash = Math.imul(hash, 16777619);
          row.push((hash & 1) === 1);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox={`0 0 ${size + 4} ${size + 4}`}
      className="h-52 w-52 border border-neutral-900 bg-white p-2"
      aria-label={`Mã QR đơn hàng ${seed}`}
    >
      <rect width={size + 4} height={size + 4} fill="#FFFFFF" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + 2}
              y={r + 2}
              width={1}
              height={1}
              fill="#111111"
            />
          ) : null
        )
      )}
    </svg>
  );
}

function QrPaymentContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    hydrated,
    orders,
    confirmQrPaymentWebhook,
    expireQrOrder,
    cancelOrderByCustomer,
    reorderFromOrder,
    showToast,
  } = useStore();

  const order = orders.find((o) => o.id === params.id);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(15 * 60);

  useEffect(() => {
    if (!order || order.status !== "CHO_THANH_TOAN" || !order.qrExpiresAt) return;

    const updateTimer = () => {
      const diffMs = new Date(order.qrExpiresAt!).getTime() - Date.now();
      const secs = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0) {
        expireQrOrder(order.id);
      }
    };

    updateTimer();
    const t = setInterval(updateTimer, 500);
    return () => clearInterval(t);
  }, [order, expireQrOrder]);

  if (!hydrated) {
    return (
      <div className="py-20 text-center font-mono text-xs text-neutral-400 uppercase">
        ĐANG TẢI CỔNG THANH TOÁN QR...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs text-neutral-400 uppercase">
          404 • ORDER NOT FOUND
        </p>
        <h1 className="mt-2 text-xl font-bold uppercase">
          Không tìm thấy thông tin đơn hàng
        </h1>
        <Link
          href="/account"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase"
        >
          VỀ TRANG ĐƠN HÀNG CỦA TÔI
        </Link>
      </div>
    );
  }

  const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const seconds = String(remainingSeconds % 60).padStart(2, "0");
  const transferContent = `HUMBLE NARCISSIST ${order.id}`;

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    showToast(`Đã sao chép ${label}: ${text}`);
  };

  const handleSimulateWebhookSuccess = () => {
    const res = confirmQrPaymentWebhook(order.id);
    if (res.ok) {
      router.push(`/orders/${order.id}`);
    } else if (res.message) {
      showToast(res.message);
    }
  };

  const handleReorder = () => {
    const res = reorderFromOrder(order.id);
    if (res.ok) {
      router.push("/checkout");
    } else if (res.message) {
      showToast(res.message);
      router.push("/products");
    }
  };

  // TRẠNG THÁI 1: ĐƠN ĐÃ HẾT HẠN 15 PHÚT HOẶC ĐÃ ĐÓNG MÃ QR (NHÁNH PHỤ C.2)
  if (order.status === "DA_HUY_HET_HAN" || order.status === "DA_HUY_KHACH_HUY") {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="border border-red-300 bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-red-50 border border-red-200 text-red-700">
            <TimerOff className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <span className="inline-block border border-red-300 bg-red-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-red-700 uppercase">
              ĐÃ HỦY (HẾT HẠN) • NHÁNH PHỤ C.2
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-[0.08em] uppercase">
              PHIÊN THANH TOÁN QR ĐÃ ĐÓNG
            </h1>
            <p className="text-xs text-neutral-600 leading-relaxed max-w-md mx-auto">
              Đơn hàng <strong className="font-mono">{order.id}</strong> đã quá thời hạn{" "}
              <strong>15 phút</strong> thanh toán (hoặc đã được bạn hủy). Hệ thống đã tự động
              đóng mã QR và{" "}
              <strong>nhả toàn bộ số lượng Tạm giữ (Reserve) về lại Tồn kho khả dụng</strong>.
            </p>
          </div>

          <div className="border-t border-neutral-200 pt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReorder}
              className="flex w-full sm:w-auto items-center justify-center gap-2 bg-neutral-950 px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>ĐẶT LẠI ĐƠN MỚI</span>
            </button>

            <Link
              href={`/orders/${order.id}`}
              className="w-full sm:w-auto border border-neutral-300 px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase hover:border-black"
            >
              XEM CHI TIẾT ĐƠN ĐÃ HỦY
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // TRẠNG THÁI 2: ĐƠN ĐÃ NHẬN WEBHOOK THANH TOÁN THÀNH CÔNG
  if (order.status !== "CHO_THANH_TOAN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="border border-neutral-900 bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-emerald-50 border border-emerald-200 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-[0.1em] uppercase">
            ĐƠN {order.id} ĐÃ GHI NHẬN THANH TOÁN
          </h1>
          <p className="text-xs text-neutral-600">
            Đơn hàng đã chuyển sang trạng thái{" "}
            <strong>ĐÃ THANH TOÁN - CHỜ XỬ LÝ</strong> và đẩy sang hàng đợi của nhân viên.
          </p>
          <Link
            href={`/orders/${order.id}`}
            className="inline-flex items-center gap-2 bg-neutral-950 px-7 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase"
          >
            <span>XEM CHI TIẾT ĐƠN HÀNG</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // TRẠNG THÁI 3: ĐANG CHỜ THANH TOÁN QR (ĐẾM NGƯỢC 15 PHÚT)
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Thanh đồng hồ đếm ngược 15 phút */}
      <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-3 border border-neutral-950 bg-neutral-950 px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-amber-300" />
          <div>
            <p className="text-xs font-bold tracking-[0.14em] uppercase">
              ĐANG TẠM GIỮ TỒN KHO SKU (RESERVE)
            </p>
            <p className="text-[11px] text-neutral-300">
              Vui lòng hoàn tất chuyển khoản trước khi đồng hồ về 00:00
            </p>
          </div>
        </div>

        <div className="border border-white/30 bg-white/10 px-4 py-2 font-mono text-2xl font-bold tracking-widest text-amber-300">
          {minutes}:{seconds}
        </div>
      </div>

      {/* Khung thông tin Mã QR & Chuyển khoản */}
      <div className="border border-neutral-300 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 items-center">
          {/* Cột Mã QR */}
          <div className="md:col-span-5 flex flex-col items-center text-center">
            <SimulatedQrMatrix seed={`${order.id}-${order.totalAmount}`} />
            <p className="mt-3 font-mono text-[11px] text-neutral-500 uppercase">
              QUÉT MÃ VIETQR / APP NGÂN HÀNG
            </p>
          </div>

          {/* Cột Chi tiết đơn & Số tài khoản */}
          <div className="md:col-span-7 space-y-4">
            <div className="border-b border-neutral-200 pb-3">
              <span className="inline-block border border-blue-300 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-800 uppercase">
                TRẠNG THÁI: CHỜ THANH TOÁN
              </span>
              <h1 className="mt-1.5 text-lg font-bold tracking-[0.1em] uppercase">
                MÃ ĐƠN HÀNG: <span className="font-mono">{order.id}</span>
              </h1>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-neutral-100">
                <span className="text-neutral-500">Ngân hàng thụ hưởng</span>
                <span className="font-semibold">{brandConfig.paymentQr.bankName}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-neutral-100">
                <span className="text-neutral-500">Chủ tài khoản</span>
                <span className="font-semibold">
                  {brandConfig.paymentQr.accountHolder}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-neutral-100">
                <span className="text-neutral-500">Số tài khoản</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold">
                    {brandConfig.paymentQr.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(brandConfig.paymentQr.accountNumber, "Số tài khoản")
                    }
                    className="text-neutral-400 hover:text-black cursor-pointer"
                    title="Sao chép"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-neutral-100">
                <span className="text-neutral-500">Nội dung chuyển khoản</span>
                <div className="flex items-center gap-2">
                  <span className="bg-neutral-100 border border-neutral-300 px-2 py-0.5 font-mono font-bold">
                    {transferContent}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(transferContent, "Nội dung CK")}
                    className="text-neutral-400 hover:text-black cursor-pointer"
                    title="Sao chép"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-sm">
                <span className="font-semibold uppercase">SỐ TIỀN THANH TOÁN</span>
                <span className="text-xl font-bold text-neutral-950">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  cancelOrderByCustomer(
                    order.id,
                    "Khách chủ động hủy trên màn hình thanh toán QR."
                  )
                }
                className="inline-flex items-center gap-1.5 border border-neutral-300 px-4 py-2.5 text-xs font-medium text-neutral-700 hover:border-red-600 hover:text-red-700 transition-colors cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                Hủy thanh toán
              </button>

              <Link
                href={`/orders/${order.id}`}
                className="text-xs text-neutral-500 underline underline-offset-4 hover:text-black"
              >
                Xem chi tiết đơn hàng →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* BẢNG MÔ PHỎNG WEBHOOK & HẾT HẠN (Để bạn test ngay không cần chờ đủ 15 phút) */}
      <div className="mt-6 border border-dashed border-neutral-400 bg-neutral-50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-neutral-800 uppercase">
          <Webhook className="h-4 w-4" />
          <span>BẢNG MÔ PHỎNG CỔNG THANH TOÁN (DÀNH CHO KIỂM THỬ LUỒNG)</span>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          Trong thực tế hệ thống nhận <strong>Webhook tự động</strong> từ cổng thanh toán
          hoặc tự đóng khi đồng hồ về <code className="font-mono">00:00</code>. Bạn có thể
          bấm 1 trong 2 nút dưới đây để kiểm tra ngay cả 2 nhánh rẽ:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleSimulateWebhookSuccess}
            className="flex items-center justify-center gap-2 bg-emerald-800 px-4 py-3 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Giả lập Webhook: Đã chuyển khoản</span>
          </button>

          <button
            type="button"
            onClick={() => expireQrOrder(order.id)}
            className="flex items-center justify-center gap-2 border border-red-300 bg-white px-4 py-3 text-xs font-semibold tracking-[0.12em] text-red-700 uppercase hover:bg-red-50 transition-colors cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Giả lập quá hạn 15 phút (Nhánh C.2)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function QrPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center font-mono text-xs text-neutral-400 uppercase">
          ĐANG KHỞI TẠO MÃ QR...
        </div>
      }
    >
      <QrPaymentContent />
    </Suspense>
  );
}
