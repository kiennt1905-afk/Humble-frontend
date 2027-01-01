"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  PackagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ApiCategory,
  ApiProductSkuColor,
  ApiProductSkuSize,
  createProductApi,
  createProductSkuApi,
  fetchCategories,
  fetchColors,
  fetchSizes,
  resolveColorHex,
} from "@/lib/api/catalogApi";
import { uploadMultipleImagesToCloudinary } from "@/lib/api/cloudinaryUpload";

function toVietnameseSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface CreatedProductInfo {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  slug: string;
  description: string;
  basePrice: string;
}

export function ApiCreateProductModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (created: CreatedProductInfo) => void;
}) {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [categoryId, setCategoryId] = useState("1");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [basePrice, setBasePrice] = useState("250000");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((list) => {
        setCategories(list);
        if (list.length > 0) {
          setCategoryId(list[0].id);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(toVietnameseSlug(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!categoryId.trim() || !name.trim() || !slug.trim() || !basePrice.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ Danh mục, Tên, Slug và Giá cơ bản.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanBasePrice = basePrice.replace(/\D/g, "") || "0";
      const res = await createProductApi({
        category_id: categoryId,
        name,
        slug,
        description,
        base_price: cleanBasePrice,
      });
      const createdId =
        res.product?.id ?? res.productId ?? res.id ?? `tmp-${Date.now()}`;
      const catName = categories.find((c) => c.id === categoryId)?.name;
      onCreated({
        id: String(createdId),
        categoryId: categoryId.trim(),
        categoryName: catName,
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        basePrice: cleanBasePrice,
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Tạo sản phẩm thất bại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
          <div className="flex items-center gap-2">
            <PackagePlus className="h-4 w-4 text-[#1A73E8]" />
            <h3 className="text-sm font-bold text-[#202124]">
              Tạo sản phẩm mới (API)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Danh mục (category_id) *
            </label>
            {categories.length > 0 ? (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] bg-white px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    #{cat.id} — {cat.name.toUpperCase()}
                    {cat.mainCategory ? ` (${cat.mainCategory.toUpperCase()})` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                placeholder="VD: 1"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Tên sản phẩm (name) *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="VD: Humble Tank Top"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="humble-tank-top"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
                Giá cơ bản (base_price - VNĐ) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="250000"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Mô tả sản phẩm (description)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chất liệu, form dáng..."
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#ECEEF1] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? "Đang tạo..." : "Tạo sản phẩm"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function ApiCreateSkuModal({
  defaultProductId = "",
  productName,
  onClose,
  onCreated,
}: {
  defaultProductId?: string;
  productName?: string;
  onClose: () => void;
  onCreated: (productId: string) => void;
}) {
  const [productId, setProductId] = useState(defaultProductId);
  const [colors, setColors] = useState<ApiProductSkuColor[]>([]);
  const [sizes, setSizes] = useState<ApiProductSkuSize[]>([]);
  const [colorId, setColorId] = useState("1");
  const [sizeId, setSizeId] = useState("1");
  const [availableQty, setAvailableQty] = useState("10");

  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [manualUrl, setManualUrl] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      fetchColors(controller.signal),
      fetchSizes(controller.signal),
    ]).then(([colorsRes, sizesRes]) => {
      if (controller.signal.aborted) return;
      if (colorsRes.status === "fulfilled" && colorsRes.value.length > 0) {
        setColors(colorsRes.value);
        setColorId(colorsRes.value[0].id);
      }
      if (sizesRes.status === "fulfilled" && sizesRes.value.length > 0) {
        setSizes(sizesRes.value);
        setSizeId(sizesRes.value[0].id);
      }
    });
    return () => controller.abort();
  }, []);

  const selectedColorObj = colors.find((c) => c.id === colorId);

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = "";
    setErrorMsg(null);
    setCompressionNote(null);
    setUploadingImages(true);

    try {
      const results = await uploadMultipleImagesToCloudinary(files);
      setImageUrls((prev) => [
        ...prev,
        ...results.map((r) => r.url).filter((u) => !prev.includes(u)),
      ]);
      const totalOrig = results.reduce((s, r) => s + r.originalBytes, 0);
      const totalComp = results.reduce((s, r) => s + r.compressedBytes, 0);
      setCompressionNote(
        `Đã nén & tải lên ${results.length} ảnh (${formatKb(totalOrig)} → ${formatKb(totalComp)}).`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Upload ảnh lên Cloudinary thất bại."
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddManualUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setErrorMsg("URL ảnh phải bắt đầu bằng http:// hoặc https://");
      return;
    }
    setErrorMsg(null);
    setImageUrls((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setManualUrl("");
  };

  const handleRemoveUrl = (url: string) => {
    setImageUrls((prev) => prev.filter((u) => u !== url));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!productId.trim() || !colorId.trim() || !sizeId.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ Product ID, Color ID và Size ID.");
      return;
    }
    if (imageUrls.length === 0) {
      setErrorMsg("Vui lòng tải lên ít nhất 1 ảnh sản phẩm (hoặc dán URL ảnh).");
      return;
    }

    setSubmitting(true);
    try {
      await createProductSkuApi({
        productId,
        colorId,
        sizeId,
        imageUrls,
        available_qty: Number(availableQty) || 0,
      });
      onCreated(productId.trim());
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Tạo SKU sản phẩm thất bại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF1] pb-3">
          <div className="flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-[#1A73E8]" />
            <div>
              <h3 className="text-sm font-bold text-[#202124]">
                Tạo Product SKU & Upload Ảnh Cloudinary
              </h3>
              {productName && (
                <p className="text-[11px] text-[#5F6368] mt-0.5">
                  Sản phẩm: <strong className="text-[#202124]">{productName}</strong>
                  {defaultProductId ? ` (ID #${defaultProductId})` : ""}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Product ID (số) *
            </label>
            <input
              type="number"
              min={1}
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="VD: 1"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Màu sắc *
            </label>
            {colors.length > 0 ? (
              <div className="flex items-center gap-1.5">
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-[#DADCE0]"
                  style={{
                    backgroundColor: resolveColorHex(
                      selectedColorObj?.code,
                      selectedColorObj?.hexCode
                    ),
                  }}
                />
                <select
                  value={colorId}
                  onChange={(e) => setColorId(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
                >
                  {colors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <input
                type="text"
                required
                value={colorId}
                onChange={(e) => setColorId(e.target.value)}
                placeholder="VD: 2"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Size *
            </label>
            {sizes.length > 0 ? (
              <select
                value={sizeId}
                onChange={(e) => setSizeId(e.target.value)}
                className="w-full rounded-xl border border-[#DADCE0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              >
                {sizes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={sizeId}
                onChange={(e) => setSizeId(e.target.value)}
                placeholder="VD: 3"
                className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#5F6368] mb-1">
              Số lượng kho *
            </label>
            <input
              type="number"
              min={0}
              required
              value={availableQty}
              onChange={(e) => setAvailableQty(e.target.value)}
              placeholder="10"
              className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
            />
          </div>
        </div>

        {/* Khu vực nén & upload ảnh lên Cloudinary */}
        <div className="space-y-3 rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase text-[#202124]">
              Ảnh sản phẩm (imageUrls) *
            </span>
            <label className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer">
              {uploadingImages ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>
                {uploadingImages
                  ? "Đang nén & tải lên..."
                  : "Chọn ảnh (Tự nén + Cloudinary)"}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingImages}
                onChange={handleSelectFiles}
                className="hidden"
              />
            </label>
          </div>

          {compressionNote && (
            <p className="text-[11px] font-medium text-emerald-700">
              {compressionNote}
            </p>
          )}

          {/* Nhập tay URL nếu muốn */}
          <div className="flex gap-2">
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Hoặc dán trực tiếp link ảnh https://..."
              className="flex-1 rounded-xl border border-[#DADCE0] bg-white px-3 py-1.5 text-xs text-[#202124] focus:border-[#1A73E8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddManualUrl}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm link</span>
            </button>
          </div>

          {/* Danh sách ảnh đã upload / thêm */}
          {imageUrls.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {imageUrls.map((url) => (
                <div
                  key={url}
                  className="group relative overflow-hidden rounded-xl border border-[#DADCE0] bg-white"
                >
                  <div className="aspect-[3/4] w-full bg-[#F1F3F4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt="Preview SKU"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveUrl(url)}
                    className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-red-600 cursor-pointer"
                    aria-label="Xóa ảnh"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#ECEEF1] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingImages}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? "Đang tạo SKU..." : "Tạo SKU"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
