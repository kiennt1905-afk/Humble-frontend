"use client";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import {
  SmCreateProductInput,
  SmUpdateProductInput,
  useStore,
} from "@/context/StoreContext";
import { CategoryId, GenderTarget, Product, SizeCode } from "@/types/store";
import { readAndCompressImageFile } from "@/components/staff/imageUploadHelper";

const ALL_SIZES: SizeCode[] = ["S", "M", "L", "XL"];

const PRESET_IMAGES = [
  { label: "Raglan Tee", url: "/images/products/raglan-tee-1.jpg" },
  { label: "Ribbed Tank", url: "/images/products/ribbed-tank-1.jpg" },
  { label: "Beaded Shorts", url: "/images/products/beaded-shorts-blk-1.jpg" },
  { label: "Pleated Trousers", url: "/images/products/pleated-trousers-1.jpg" },
  { label: "Baby Raglan", url: "/images/products/baby-raglan-1.jpg" },
];

interface ProductFormModalProps {
  editingProduct: Product | null;
  onClose: () => void;
}

export function ProductFormModal({
  editingProduct,
  onClose,
}: ProductFormModalProps) {
  const { smCreateProduct, smUpdateProduct, showToast } = useStore();
  const isEdit = Boolean(editingProduct);

  const [code, setCode] = useState(editingProduct?.code ?? "HN-NEW01");
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [category, setCategory] = useState<CategoryId>(
    editingProduct?.category ?? "tops"
  );
  const [gender, setGender] = useState<GenderTarget>(
    editingProduct?.gender ?? "unisex"
  );
  const [collectionSlug, setCollectionSlug] = useState(
    editingProduct?.collectionSlug ?? brandConfig.collections[0].slug
  );
  const [price, setPrice] = useState(String(editingProduct?.price ?? 450000));
  const [fit, setFit] = useState(editingProduct?.fit ?? "Regular Fit");
  const [description, setDescription] = useState(
    editingProduct?.description ?? ""
  );
  const [imageUrl, setImageUrl] = useState(
    editingProduct?.colors[0]?.images?.[0] ?? ""
  );
  const [editReason, setEditReason] = useState("");

  // Cho chế độ thêm mới sản phẩm
  const [colorName, setColorName] = useState("Jet Black");
  const [colorCode, setColorCode] = useState("BLK");
  const [colorHex, setColorHex] = useState("#141413");
  const [selectedSizes, setSelectedSizes] = useState<
    Record<SizeCode, { enabled: boolean; stock: number }>
  >({
    S: { enabled: true, stock: 5 },
    M: { enabled: true, stock: 8 },
    L: { enabled: true, stock: 6 },
    XL: { enabled: false, stock: 4 },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(price.replace(/\D/g, ""));

    if (isEdit && editingProduct) {
      const payload: SmUpdateProductInput = {
        productId: editingProduct.id,
        name,
        price: parsedPrice,
        category,
        gender,
        collectionSlug,
        fit,
        description,
        imageUrl: imageUrl || undefined,
        reason: editReason || undefined,
      };
      const res = smUpdateProduct(payload);
      if (!res.ok) {
        if (res.message) showToast(res.message);
        return;
      }
      onClose();
      return;
    }

    const sizes = ALL_SIZES.filter((sz) => selectedSizes[sz].enabled).map(
      (sz) => ({
        size: sz,
        initialStock: selectedSizes[sz].stock,
      })
    );

    const payload: SmCreateProductInput = {
      code,
      name,
      category,
      gender,
      collectionSlug,
      price: parsedPrice,
      fit,
      description,
      colorName,
      colorCode,
      colorHex,
      imageUrl: imageUrl || undefined,
      sizes,
    };

    const res = smCreateProduct(payload);
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3.5">
          <h3 className="text-base font-semibold text-[#202124]">
            {isEdit
              ? `Chỉnh sửa sản phẩm • ${editingProduct?.code}`
              : "Thêm mới Sản phẩm & SKU"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {!isEdit && (
            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Mã sản phẩm *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: HN-TS05"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono uppercase focus:border-[#1A73E8] focus:outline-none"
              />
            </div>
          )}

          <div className={isEdit ? "sm:col-span-2" : ""}>
            <label className="block font-medium text-[#3C4043] mb-1">
              Tên sản phẩm *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Studio Heavyweight Boxy Tee"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Giá bán (₫) *
            </label>
            <input
              type="number"
              required
              min={1000}
              step={1000}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Danh mục
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            >
              <option value="tops">Áo (Tops)</option>
              <option value="bottoms">Quần & Short (Bottoms)</option>
              <option value="outerwear">Áo khoác (Outerwear)</option>
              <option value="accessories">Phụ kiện (Accessories)</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Giới tính
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderTarget)}
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            >
              <option value="unisex">Unisex</option>
              <option value="men">Nam</option>
              <option value="women">Nữ</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#3C4043] mb-1">
              Bộ sưu tập
            </label>
            <select
              value={collectionSlug}
              onChange={(e) => setCollectionSlug(e.target.value)}
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            >
              {brandConfig.collections.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#3C4043] mb-1">
              Phom dáng
            </label>
            <input
              type="text"
              value={fit}
              onChange={(e) => setFit(e.target.value)}
              placeholder="VD: Relaxed Boxy Fit / Fitted Rib"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#3C4043] mb-1">
              Mô tả sản phẩm
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chất liệu, thiết kế..."
              className="w-full rounded-xl border border-[#DADCE0] p-3 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>
        </div>

        {/* Ảnh sản phẩm */}
        <div className="space-y-2 border-t border-[#ECEEF1] pt-3">
          <label className="block font-medium text-[#3C4043]">
            Ảnh sản phẩm
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 font-medium text-[#202124] hover:bg-[#F1F3F4] cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>Tải ảnh lên</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const compressed = await readAndCompressImageFile(f);
                  setImageUrl(compressed);
                }}
              />
            </label>
            {PRESET_IMAGES.map((img) => (
              <button
                key={img.url}
                type="button"
                onClick={() => setImageUrl(img.url)}
                className={`rounded-full px-3 py-1 text-[11px] cursor-pointer ${
                  imageUrl === img.url
                    ? "bg-[#202124] text-white font-semibold"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {img.label}
              </button>
            ))}
          </div>
          {imageUrl && (
            <div className="pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Preview"
                className="h-24 w-20 rounded-xl object-cover border border-[#E8EAED]"
              />
            </div>
          )}
        </div>

        {/* Nếu thêm mới: cấu hình Màu & SKU khởi tạo */}
        {!isEdit ? (
          <div className="space-y-3 border-t border-[#ECEEF1] pt-3">
            <p className="font-semibold text-[#202124]">
              Màu & Phân bổ SKU khởi tạo
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#5F6368] mb-1">
                  Tên màu
                </label>
                <input
                  type="text"
                  required
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5F6368] mb-1">
                  Mã màu (SKU)
                </label>
                <input
                  type="text"
                  required
                  value={colorCode}
                  onChange={(e) => setColorCode(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono uppercase focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5F6368] mb-1">
                  Mã Hex
                </label>
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#DADCE0] p-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_SIZES.map((sz) => {
                const cfg = selectedSizes[sz];
                return (
                  <div
                    key={sz}
                    className={`rounded-2xl border p-2.5 space-y-2 ${
                      cfg.enabled
                        ? "border-[#1A73E8] bg-[#F4F8FE]"
                        : "border-[#E8EAED] bg-[#F8F9FA] opacity-65"
                    }`}
                  >
                    <label className="flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.enabled}
                        onChange={(e) =>
                          setSelectedSizes((prev) => ({
                            ...prev,
                            [sz]: { ...prev[sz], enabled: e.target.checked },
                          }))
                        }
                        className="accent-[#1A73E8]"
                      />
                      <span>Size {sz}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!cfg.enabled}
                      value={cfg.stock}
                      onChange={(e) =>
                        setSelectedSizes((prev) => ({
                          ...prev,
                          [sz]: {
                            ...prev[sz],
                            stock: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-[#DADCE0] bg-white px-2 py-1 font-mono text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="border-t border-[#ECEEF1] pt-3 space-y-2">
            <label className="block font-medium text-[#3C4043]">
              Ghi chú lý do chỉnh sửa (Lưu Audit Log)
            </label>
            <input
              type="text"
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="VD: Điều chỉnh giá bán đợt mới / cập nhật mô tả..."
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
            />
            <p className="text-[11px] text-[#5F6368]">
              * Lưu ý: Không sửa đè tồn kho tại đây — mọi thay đổi tồn kho phải lập Phiếu điều chỉnh kho.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[#ECEEF1] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DADCE0] px-5 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#1A73E8] px-6 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
          >
            {isEdit ? "Lưu thay đổi" : "Tạo sản phẩm"}
          </button>
        </div>
      </form>
    </div>
  );
}
