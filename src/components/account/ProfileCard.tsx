"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  MapPin,
  Pencil,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { CustomerUser, ShippingAddress } from "@/types/store";
import {
  sendOtpApi,
  updateUserProfileApi,
  verifyOtpApi,
} from "@/lib/api/authApi";

interface ProfileCardProps {
  currentUser: CustomerUser;
  onUpdateProfile: (payload: {
    fullName: string;
    email: string;
    phone: string;
    savedAddress?: ShippingAddress;
  }) => { ok: boolean; message?: string };
}

export function ProfileCard({
  currentUser,
  onUpdateProfile,
}: ProfileCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editInfo, setEditInfo] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [note, setNote] = useState("");

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  const handleOpenEdit = () => {
    setEditError(null);
    setEditInfo(null);
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setFullName(currentUser.fullName);
    setEmail(currentUser.email);
    setPhone(currentUser.phone);
    setCity(currentUser.savedAddress?.city ?? "");
    setDistrict(currentUser.savedAddress?.district ?? "");
    setWard(currentUser.savedAddress?.ward ?? "");
    setStreetAddress(currentUser.savedAddress?.streetAddress ?? "");
    setNote(currentUser.savedAddress?.note ?? "");
    setIsEditing(true);
  };

  const handleSendOtp = async () => {
    setEditError(null);
    setEditInfo(null);
    if (!email.trim()) {
      setEditError("Vui lòng nhập email tài khoản để nhận mã OTP.");
      return;
    }
    setSendingOtp(true);
    try {
      await sendOtpApi({ email: email.trim() });
      setOtpSent(true);
      setOtpVerified(false);
      setOtpCooldown(60);
      setEditInfo(
        `Đã gửi mã OTP 6 số tới ${email.trim()}. Vui lòng kiểm tra hộp thư (hoặc Thư rác).`
      );
    } catch (err: unknown) {
      setEditError(
        err instanceof Error ? err.message : "Gửi mã OTP thất bại."
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setEditError(null);
    setEditInfo(null);
    if (!email.trim() || !otp.trim()) {
      setEditError("Vui lòng nhập Email và mã OTP 6 số.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await verifyOtpApi({ email: email.trim(), otp: otp.trim() });
      setOtpVerified(true);
      setEditInfo("Đã xác thực OTP. Bạn có thể bấm Lưu thay đổi.");
    } catch (err: unknown) {
      setEditError(
        err instanceof Error ? err.message : "Mã OTP không đúng hoặc đã hết hạn."
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    setEditInfo(null);

    const addressParts = [
      streetAddress.trim(),
      ward.trim(),
      district.trim(),
      city.trim(),
    ].filter(Boolean);
    const combinedAddress = addressParts.join(", ");

    if (!phone.trim() && !combinedAddress) {
      setEditError("Vui lòng nhập ít nhất Số điện thoại hoặc Địa chỉ nhận hàng.");
      return;
    }

    if (!otpVerified) {
      setEditError(
        "Vui lòng gửi và xác thực mã OTP qua email trước khi lưu SĐT & Địa chỉ."
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await updateUserProfileApi({
        phone: phone.trim() || undefined,
        address: combinedAddress || undefined,
      });

      const resolvedName = updated.fullName?.trim() || fullName.trim();
      const resolvedEmail = updated.email?.trim() || email.trim();
      const resolvedPhone = updated.phone?.trim() || phone.trim();

      const res = onUpdateProfile({
        fullName: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        savedAddress: combinedAddress
          ? {
              fullName: resolvedName,
              phone: resolvedPhone,
              city: city.trim(),
              district: district.trim(),
              ward: ward.trim(),
              streetAddress: streetAddress.trim() || updated.address?.trim() || "",
              note: note.trim() || undefined,
            }
          : undefined,
      });

      if (!res.ok) {
        setEditError(res.message ?? "Không thể lưu thông tin.");
        return;
      }
      setIsEditing(false);
    } catch (err: unknown) {
      setEditError(
        err instanceof Error
          ? err.message
          : "Cập nhật thông tin lên hệ thống thất bại."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-[#E6E4DF] bg-[#FAF9F7] p-6 sm:p-7 space-y-5">
      <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3.5">
        <div className="flex items-center gap-2.5">
          <User className="h-4 w-4 text-[#141413] stroke-[1.6]" />
          <h2 className="font-display text-base font-medium tracking-[0.08em] uppercase text-[#141413]">
            THÔNG TIN CÁ NHÂN
          </h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] underline underline-offset-4 hover:opacity-70 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Chỉnh sửa</span>
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="space-y-5 text-xs sm:text-[13px]">
          <dl className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[#EFECE6] pb-2.5">
              <dt className="text-neutral-500">Họ và tên</dt>
              <dd className="font-medium text-[#141413]">
                {currentUser.fullName}
              </dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[#EFECE6] pb-2.5">
              <dt className="text-neutral-500">Email</dt>
              <dd className="font-medium text-[#141413]">{currentUser.email}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[#EFECE6] pb-2.5">
              <dt className="text-neutral-500">Số điện thoại</dt>
              <dd className="font-medium text-[#141413]">{currentUser.phone}</dd>
            </div>
          </dl>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
              <MapPin className="h-3.5 w-3.5 text-[#141413]" />
              <span>ĐỊA CHỈ NHẬN HÀNG</span>
            </div>

            {currentUser.savedAddress ? (
              (() => {
                const addr = currentUser.savedAddress;
                const fullAddress = [
                  addr.streetAddress,
                  addr.ward,
                  addr.district,
                  addr.city,
                ]
                  .map((part) => part?.trim())
                  .filter(Boolean)
                  .join(", ");

                return (
                  <div className="border border-[#E6E4DF] bg-white p-4 space-y-2 text-xs">
                    <p className="text-[12.5px] font-medium text-[#141413] leading-relaxed">
                      {fullAddress}
                    </p>

                    {addr.note && (
                      <p className="border-t border-dashed border-[#EFECE6] pt-2 text-[11px] italic text-neutral-500">
                        Ghi chú: {addr.note}
                      </p>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="border border-dashed border-[#D5D2CA] bg-white p-4 text-xs text-neutral-500">
                Chưa cập nhật địa chỉ nhận hàng. Nhấn{" "}
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  className="font-medium text-[#141413] underline cursor-pointer"
                >
                  Chỉnh sửa
                </button>{" "}
                để lưu sẵn địa chỉ cho lần đặt hàng kế tiếp.
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          {editError && (
            <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-700">
              {editError}
            </div>
          )}

          {editInfo && (
            <div className="border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{editInfo}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
              HỌ VÀ TÊN *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div className="space-y-2 border-b border-[#E6E4DF] pb-3.5">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-medium tracking-[0.12em] uppercase text-neutral-700">
                EMAIL &amp; XÁC THỰC OTP *
              </label>
              {otpVerified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Đã xác thực
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpVerified(false);
                }}
                placeholder="Email tài khoản"
                className="flex-1 border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingOtp || otpCooldown > 0}
                onClick={handleSendOtp}
                className="font-display shrink-0 border border-[#141413] bg-white px-3 py-2 text-[11px] font-medium tracking-[0.1em] uppercase text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {sendingOtp
                  ? "GỬI..."
                  : otpCooldown > 0
                    ? `${otpCooldown}S`
                    : otpSent
                      ? "GỬI LẠI"
                      : "GỬI OTP"}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Nhập mã OTP 6 số trong email"
                className="flex-1 border border-[#D5D2CA] bg-white px-3 py-2 text-xs tracking-[0.16em] text-[#141413] focus:border-[#141413] focus:outline-none"
              />
              <button
                type="button"
                disabled={verifyingOtp || otp.length < 6 || otpVerified}
                onClick={handleVerifyOtp}
                className="font-display shrink-0 bg-[#141413] px-3 py-2 text-[11px] font-medium tracking-[0.1em] uppercase text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {verifyingOtp
                  ? "KIỂM TRA..."
                  : otpVerified
                    ? "ĐÃ XÁC THỰC"
                    : "XÁC THỰC"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
              SỐ ĐIỆN THOẠI *
            </label>
            <input
              type="tel"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="VD: 0901234567"
              className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div className="border-t border-[#E6E4DF] pt-3.5 space-y-3">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#141413]">
              ĐỊA CHỈ NHẬN HÀNG
            </p>

            <div>
              <label className="block text-[11px] text-neutral-600 mb-1">
                Số nhà, tên đường
              </label>
              <input
                type="text"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="VD: 42 Nguyễn Huệ"
                className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-neutral-600 mb-1">
                  Phường / Xã
                </label>
                <input
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="P. Bến Nghé"
                  className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-600 mb-1">
                  Quận / Huyện
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Quận 1"
                  className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-600 mb-1">
                  Tỉnh / Thành
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="TP. Hồ Chí Minh"
                  className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-neutral-600 mb-1">
                Ghi chú giao hàng (Tùy chọn)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Giao giờ hành chính..."
                className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving || !otpVerified}
              className="font-display inline-flex flex-1 items-center justify-center gap-1.5 bg-[#141413] py-3 px-4 text-xs tracking-[0.16em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{saving ? "ĐANG LƯU..." : "LƯU THAY ĐỔI"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setEditError(null);
                setEditInfo(null);
              }}
              className="font-display inline-flex items-center justify-center gap-1 border border-[#D5D2CA] bg-white py-3 px-4 text-xs tracking-[0.14em] text-neutral-700 uppercase hover:border-[#141413] cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>HỦY</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
