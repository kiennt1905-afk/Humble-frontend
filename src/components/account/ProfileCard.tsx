"use client";

import React, { useState } from "react";
import { Check, MapPin, Pencil, User, X } from "lucide-react";
import { CustomerUser, ShippingAddress } from "@/types/store";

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
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [note, setNote] = useState("");

  const handleOpenEdit = () => {
    setEditError(null);
    setFullName(currentUser.fullName);
    setEmail(currentUser.email);
    setPhone(currentUser.phone);
    setCity(currentUser.savedAddress?.city ?? "TP. Hồ Chí Minh");
    setDistrict(currentUser.savedAddress?.district ?? "");
    setWard(currentUser.savedAddress?.ward ?? "");
    setStreetAddress(currentUser.savedAddress?.streetAddress ?? "");
    setNote(currentUser.savedAddress?.note ?? "");
    setIsEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    const hasAnyAddressField =
      streetAddress.trim() || ward.trim() || district.trim() || city.trim();

    if (
      hasAnyAddressField &&
      (!streetAddress.trim() || !ward.trim() || !district.trim() || !city.trim())
    ) {
      setEditError(
        "Vui lòng điền đầy đủ Số nhà/Đường, Phường/Xã, Quận/Huyện và Tỉnh/Thành phố cho địa chỉ giao hàng."
      );
      return;
    }

    const res = onUpdateProfile({
      fullName,
      email,
      phone,
      savedAddress: hasAnyAddressField
        ? {
            fullName: fullName.trim(),
            phone: phone.trim(),
            city: city.trim(),
            district: district.trim(),
            ward: ward.trim(),
            streetAddress: streetAddress.trim(),
            note: note.trim() || undefined,
          }
        : undefined,
    });

    if (!res.ok) {
      setEditError(res.message ?? "Không thể lưu thông tin.");
      return;
    }
    setIsEditing(false);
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

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
              <MapPin className="h-3.5 w-3.5 text-[#141413]" />
              <span>ĐỊA CHỈ NHẬN HÀNG MẶC ĐỊNH</span>
            </div>

            {currentUser.savedAddress ? (
              <div className="border border-[#E6E4DF] bg-white p-4 space-y-1 text-xs text-neutral-700 leading-relaxed">
                <p className="font-medium text-[#141413]">
                  {currentUser.savedAddress.fullName} •{" "}
                  {currentUser.savedAddress.phone}
                </p>
                <p>
                  {currentUser.savedAddress.streetAddress},{" "}
                  {currentUser.savedAddress.ward},{" "}
                  {currentUser.savedAddress.district},{" "}
                  {currentUser.savedAddress.city}
                </p>
                {currentUser.savedAddress.note && (
                  <p className="text-[11px] text-neutral-500 pt-1">
                    Ghi chú: {currentUser.savedAddress.note}
                  </p>
                )}
              </div>
            ) : (
              <div className="border border-dashed border-[#D5D2CA] bg-white p-4 text-xs text-neutral-500">
                Chưa cập nhật địa chỉ mặc định. Nhấn{" "}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
                EMAIL *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium tracking-[0.12em] uppercase mb-1 text-neutral-700">
                SỐ ĐIỆN THOẠI *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-[#D5D2CA] bg-white px-3 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#E6E4DF] pt-3.5 space-y-3">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#141413]">
              ĐỊA CHỈ GIAO HÀNG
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
              className="font-display inline-flex flex-1 items-center justify-center gap-1.5 bg-[#141413] py-3 px-4 text-xs tracking-[0.16em] text-white uppercase hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>LƯU THAY ĐỔI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setEditError(null);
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
