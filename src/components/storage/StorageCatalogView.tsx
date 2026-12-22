"use client";

import React, { useMemo, useState } from "react";
import {
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  ClipboardPlus,
  Edit3,
  EyeOff,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatVND } from "@/lib/format";
import { CategoryId, Product, SizeCode } from "@/types/store";
import { GarmentVisual } from "@/components/product/GarmentVisual";
import { ProductFormModal } from "./ProductFormModal";
import { StockVoucherModal } from "./StockVoucherModal";

type StatusFilter = "all" | "active" | "discontinued" | "has_defective";

export function StorageCatalogView() {
  const {
    products,
    smAddSku,
    smToggleProductDiscontinued,
    smToggleSkuDiscontinued,
    showToast,
  } = useStore();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [voucherTarget, setVoucherTarget] = useState<{
    sku: string;
    productName: string;
    availableStock: number;
    reservedStock: number;
    defectiveStock: number;
    defaultType?: "IMPORT_BATCH" | "DISPOSE_DEFECTIVE" | "STOCKTAKE_ADJUST";
  } | null>(null);

  const [softDeleteTarget, setSoftDeleteTarget] = useState<{
    kind: "PRODUCT" | "SKU";
    id: string;
    label: string;
    discontinue: boolean;
  } | null>(null);
  const [softDeleteReason, setSoftDeleteReason] = useState("");

  const [addSkuProduct, setAddSkuProduct] = useState<Product | null>(null);
  const [newSkuColorCode, setNewSkuColorCode] = useState("BLK");
  const [newSkuColorName, setNewSkuColorName] = useState("Jet Black");
  const [newSkuColorHex, setNewSkuColorHex] = useState("#141413");
  const [newSkuSize, setNewSkuSize] = useState<SizeCode>("M");
  const [newSkuStock, setNewSkuStock] = useState("5");

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "active" && p.isDiscontinued) return false;
      if (statusFilter === "discontinued" && !p.isDiscontinued) return false;
      if (
        statusFilter === "has_defective" &&
        !p.skus.some((s) => s.defectiveStock > 0)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.skus.some((s) => s.sku.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, products, search, statusFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmSoftDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!softDeleteTarget) return;

    const res =
      softDeleteTarget.kind === "PRODUCT"
        ? smToggleProductDiscontinued(
            softDeleteTarget.id,
            softDeleteTarget.discontinue,
            softDeleteReason
          )
        : smToggleSkuDiscontinued(
            softDeleteTarget.id,
            softDeleteTarget.discontinue,
            softDeleteReason
          );

    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setSoftDeleteTarget(null);
    setSoftDeleteReason("");
  };

  const handleOpenAddSku = (prod: Product) => {
    const primaryColor = prod.colors[0];
    setAddSkuProduct(prod);
    setNewSkuColorCode(primaryColor?.code ?? "BLK");
    setNewSkuColorName(primaryColor?.name ?? "Black");
    setNewSkuColorHex(primaryColor?.hex ?? "#141413");
    setNewSkuSize("XL");
    setNewSkuStock("5");
  };

  const handleSubmitAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSkuProduct) return;
    const res = smAddSku({
      productId: addSkuProduct.id,
      colorCode: newSkuColorCode,
      colorName: newSkuColorName,
      colorHex: newSkuColorHex,
      size: newSkuSize,
      initialStock: Number(newSkuStock) || 0,
    });
    if (!res.ok) {
      if (res.message) showToast(res.message);
      return;
    }
    setAddSkuProduct(null);
    setExpandedIds((prev) => ({ ...prev, [addSkuProduct.id]: true }));
  };

  return (
    <div className="space-y-4">
      {/* Thanh lọc + tìm kiếm + nút Thêm sản phẩm */}
      <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 shadow-[0_1px_2px_rgba(60,64,67,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "active", label: "Đang bán" },
                { id: "discontinued", label: "Đã xóa mềm" },
                { id: "has_defective", label: "Có hàng lỗi" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === st.id
                    ? "bg-[#D3E3FD] font-semibold text-[#041E49]"
                    : "bg-[#F1F3F4] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5F6368]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên SP, mã SP, mã SKU..."
                className="w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-9 pr-8 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80868B] hover:text-[#202124] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm sản phẩm</span>
            </button>
          </div>
        </div>

        {/* Lọc nhanh danh mục */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#ECEEF1] pt-3">
          {(
            [
              { id: "all", label: "Tất cả danh mục" },
              { id: "tops", label: "Áo" },
              { id: "bottoms", label: "Quần & Short" },
              { id: "outerwear", label: "Áo khoác" },
              { id: "accessories", label: "Phụ kiện" },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? "bg-[#202124] text-white font-semibold"
                  : "border border-[#DADCE0] bg-white text-[#3C4043] hover:bg-[#F1F3F4]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách sản phẩm + phân bổ 3 ngăn theo từng SKU */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAED] bg-white py-14 text-center text-xs text-[#5F6368]">
          Không có sản phẩm phù hợp bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((prod) => {
            const totalAvail = prod.skus.reduce(
              (s, k) => s + k.availableStock,
              0
            );
            const totalRes = prod.skus.reduce((s, k) => s + k.reservedStock, 0);
            const totalDef = prod.skus.reduce(
              (s, k) => s + k.defectiveStock,
              0
            );
            const expanded = expandedIds[prod.id] ?? true;

            return (
              <div
                key={prod.id}
                className={`rounded-2xl border bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.04)] ${
                  prod.isDiscontinued
                    ? "border-red-200 bg-red-50/20"
                    : "border-[#E8EAED]"
                }`}
              >
                {/* Header sản phẩm */}
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F1F3F4] border border-[#E8EAED]">
                      <GarmentVisual
                        silhouette={prod.silhouette}
                        colorHex={prod.colors[0]?.hex ?? "#141413"}
                        colorName={prod.colors[0]?.name ?? ""}
                        imageUrl={prod.colors[0]?.images?.[0]}
                        compact
                        className="h-full w-full"
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#5F6368]">
                          {prod.code}
                        </span>
                        <h3 className="text-sm font-semibold text-[#202124] truncate">
                          {prod.name}
                        </h3>
                        {prod.isDiscontinued ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-red-700">
                            Ngừng kinh doanh (Xóa mềm)
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                            Đang bán
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#5F6368]">
                        <span className="font-semibold text-[#202124]">
                          {formatVND(prod.price)}
                        </span>
                        <span>• {prod.skus.length} SKU</span>
                        <span className="font-mono text-[11px]">
                          Khả dụng:{" "}
                          <strong className="text-emerald-700">
                            {totalAvail}
                          </strong>{" "}
                          • Tạm giữ:{" "}
                          <strong className="text-amber-800">{totalRes}</strong>{" "}
                          • Kho lỗi:{" "}
                          <strong
                            className={
                              totalDef > 0 ? "text-red-700" : "text-[#80868B]"
                            }
                          >
                            {totalDef}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Hành động cấp Sản phẩm */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(prod);
                        setFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#3C4043] hover:bg-[#F1F3F4] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Sửa</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenAddSku(prod)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-xs font-medium text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>SKU</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSoftDeleteReason("");
                        setSoftDeleteTarget({
                          kind: "PRODUCT",
                          id: prod.id,
                          label: `${prod.name} (${prod.code})`,
                          discontinue: !prod.isDiscontinued,
                        });
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        prod.isDiscontinued
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-red-200 bg-white text-red-700 hover:bg-red-50"
                      }`}
                    >
                      {prod.isDiscontinued ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          <span>Khôi phục</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Xóa mềm</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(prod.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
                      aria-label="Mở rộng SKU"
                    >
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Bảng SKU 3 ngăn tồn kho */}
                {expanded && (
                  <div className="border-t border-[#ECEEF1] overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-[#F8F9FA] border-b border-[#ECEEF1] text-[10.5px] font-semibold text-[#5F6368] uppercase tracking-wider">
                          <th className="py-2.5 px-4">SKU</th>
                          <th className="py-2.5 px-4">Màu / Size</th>
                          <th className="py-2.5 px-4">Trạng thái</th>
                          <th className="py-2.5 px-4 text-right">Khả dụng</th>
                          <th className="py-2.5 px-4 text-right">Tạm giữ</th>
                          <th className="py-2.5 px-4 text-right">Kho lỗi</th>
                          <th className="py-2.5 px-4 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEEF1]">
                        {prod.skus.map((s) => {
                          const color = prod.colors.find(
                            (c) => c.code === s.colorCode
                          );
                          return (
                            <tr
                              key={s.sku}
                              className={
                                s.isDiscontinued
                                  ? "bg-red-50/30 opacity-75"
                                  : "hover:bg-[#F8F9FA]"
                              }
                            >
                              <td className="py-2.5 px-4 font-mono font-semibold text-[#202124]">
                                {s.sku}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                                    style={{
                                      backgroundColor:
                                        color?.hex ?? "#141413",
                                    }}
                                  />
                                  <span>{color?.name ?? s.colorCode}</span>
                                  <span className="rounded-full bg-[#F1F3F4] px-2 py-0.5 text-[10.5px] font-semibold text-[#3C4043]">
                                    {s.size}
                                  </span>
                                </span>
                              </td>
                              <td className="py-2.5 px-4">
                                {s.isDiscontinued ? (
                                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                    Ngừng bán
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                    Hoạt động
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700">
                                {s.availableStock}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono text-amber-800">
                                {s.reservedStock}
                              </td>
                              <td
                                className={`py-2.5 px-4 text-right font-mono ${
                                  s.defectiveStock > 0
                                    ? "font-bold text-red-700"
                                    : "text-[#9AA0A6]"
                                }`}
                              >
                                {s.defectiveStock}
                              </td>
                              <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setVoucherTarget({
                                        sku: s.sku,
                                        productName: prod.name,
                                        availableStock: s.availableStock,
                                        reservedStock: s.reservedStock,
                                        defectiveStock: s.defectiveStock,
                                        defaultType:
                                          s.defectiveStock > 0
                                            ? "DISPOSE_DEFECTIVE"
                                            : "IMPORT_BATCH",
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-full bg-[#E8F0FE] px-3 py-1 text-[11px] font-semibold text-[#1967D2] hover:bg-[#D3E3FD] cursor-pointer"
                                  >
                                    <ClipboardPlus className="h-3 w-3" />
                                    <span>Lập phiếu kho</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSoftDeleteReason("");
                                      setSoftDeleteTarget({
                                        kind: "SKU",
                                        id: s.sku,
                                        label: `SKU ${s.sku}`,
                                        discontinue: !s.isDiscontinued,
                                      });
                                    }}
                                    className="rounded-full border border-[#DADCE0] px-2.5 py-1 text-[11px] font-medium text-[#5F6368] hover:border-red-300 hover:text-red-700 cursor-pointer"
                                  >
                                    {s.isDiscontinued ? "Khôi phục" : "Xóa mềm"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM / SỬA SẢN PHẨM */}
      {formOpen && (
        <ProductFormModal
          editingProduct={editingProduct}
          onClose={() => {
            setFormOpen(false);
            setEditingProduct(null);
          }}
        />
      )}

      {/* MODAL LẬP PHIẾU ĐIỀU CHỈNH TỒN KHO */}
      {voucherTarget && (
        <StockVoucherModal
          sku={voucherTarget.sku}
          productName={voucherTarget.productName}
          availableStock={voucherTarget.availableStock}
          reservedStock={voucherTarget.reservedStock}
          defectiveStock={voucherTarget.defectiveStock}
          defaultVoucherType={voucherTarget.defaultType}
          onClose={() => setVoucherTarget(null)}
        />
      )}

      {/* MODAL THÊM SKU MỚI */}
      {addSkuProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setAddSkuProduct(null)}
          />
          <form
            onSubmit={handleSubmitAddSku}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                Thêm SKU • {addSkuProduct.code}
              </h3>
              <button
                type="button"
                onClick={() => setAddSkuProduct(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Tên màu
                </label>
                <input
                  type="text"
                  required
                  value={newSkuColorName}
                  onChange={(e) => setNewSkuColorName(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-2.5 py-2 focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Mã màu
                </label>
                <input
                  type="text"
                  required
                  value={newSkuColorCode}
                  onChange={(e) => setNewSkuColorCode(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-2.5 py-2 font-mono uppercase focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Hex
                </label>
                <input
                  type="color"
                  value={newSkuColorHex}
                  onChange={(e) => setNewSkuColorHex(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#DADCE0] p-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Size
                </label>
                <select
                  value={newSkuSize}
                  onChange={(e) => setNewSkuSize(e.target.value as SizeCode)}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 focus:border-[#1A73E8] focus:outline-none"
                >
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#3C4043] mb-1">
                  Tồn khởi tạo
                </label>
                <input
                  type="number"
                  min={0}
                  value={newSkuStock}
                  onChange={(e) => setNewSkuStock(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] px-3 py-2 font-mono focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddSkuProduct(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1A73E8] px-5 py-2 font-semibold text-white hover:bg-[#1557B0] cursor-pointer"
              >
                Thêm SKU
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA MỀM / KHÔI PHỤC */}
      {softDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSoftDeleteTarget(null)}
          />
          <form
            onSubmit={handleConfirmSoftDelete}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF1] pb-3">
              <h3 className="text-base font-semibold text-[#202124]">
                {softDeleteTarget.discontinue
                  ? "Xóa mềm (Ngừng kinh doanh)"
                  : "Khôi phục kinh doanh"}
              </h3>
              <button
                type="button"
                onClick={() => setSoftDeleteTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] border border-[#ECEEF1] p-3.5 space-y-1">
              <p className="font-semibold text-[#202124]">
                {softDeleteTarget.label}
              </p>
              <p className="text-[11px] text-[#5F6368]">
                {softDeleteTarget.discontinue
                  ? "Thao tác này chỉ ẩn khỏi trang bán hàng (không xóa cứng khỏi database) để bảo toàn khóa ngoại lịch sử đơn và sổ cái kho."
                  : "Sản phẩm / SKU sẽ hiển thị trở lại trên trang bán hàng."}
              </p>
            </div>

            <div>
              <label className="block font-medium text-[#3C4043] mb-1">
                Lý do (Bắt buộc — lưu Audit Log) *
              </label>
              <textarea
                required
                rows={2}
                value={softDeleteReason}
                onChange={(e) => setSoftDeleteReason(e.target.value)}
                placeholder="Nhập lý do ngừng kinh doanh / khôi phục..."
                className="w-full rounded-xl border border-[#DADCE0] p-3 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSoftDeleteTarget(null)}
                className="rounded-full border border-[#DADCE0] px-4 py-2 font-medium text-[#3C4043] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!softDeleteReason.trim()}
                className={`rounded-full px-5 py-2 font-semibold text-white disabled:bg-[#DADCE0] disabled:text-[#80868B] cursor-pointer ${
                  softDeleteTarget.discontinue
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#188038] hover:bg-[#137333]"
                }`}
              >
                {softDeleteTarget.discontinue
                  ? "Xác nhận xóa mềm"
                  : "Xác nhận khôi phục"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
