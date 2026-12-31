export interface CompressImageOptions {
  /** Chiều rộng hoặc chiều cao tối đa (px) */
  maxDimension?: number;
  /** Chất lượng nén JPEG/WebP (0.1 -> 1.0) */
  quality?: number;
  /** Định dạng ảnh đầu ra */
  mimeType?: "image/jpeg" | "image/webp";
}

export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export interface CloudinaryUploadResult {
  /** URL đã tối ưu tự động f_auto/q_auto để lưu vào DB */
  url: string;
  /** URL gốc secure_url từ Cloudinary */
  rawUrl: string;
  publicId: string;
  originalBytes: number;
  compressedBytes: number;
}

const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.84;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Không thể đọc file ảnh "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

/**
 * Nén và resize ảnh trực tiếp trên trình duyệt trước khi upload lên Cloudinary.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`File "${file.name}" không phải định dạng hình ảnh.`);
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const mimeType = options.mimeType ?? "image/jpeg";

  const img = await loadImageFromFile(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight, 1));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không hỗ trợ nén ảnh Canvas.");
  }

  // Nền trắng cho ảnh PNG trong suốt khi chuyển sang JPEG
  if (mimeType === "image/jpeg") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error("Nén ảnh thất bại."));
          return;
        }
        resolve(result);
      },
      mimeType,
      quality
    );
  });

  // Nếu ảnh gốc đã nhỏ hơn ảnh sau khi nén và không cần resize, giữ lại file gốc
  if (blob.size >= file.size && scale === 1) {
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
      width: targetWidth,
      height: targetHeight,
    };
  }

  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  const baseName = file.name.replace(/\.[^.]+$/, "") || "product-image";
  const compressedFile = new File([blob], `${baseName}.${ext}`, {
    type: mimeType,
    lastModified: Date.now(),
  });

  return {
    file: compressedFile,
    originalBytes: file.size,
    compressedBytes: compressedFile.size,
    width: targetWidth,
    height: targetHeight,
  };
}

/**
 * Chèn `/f_auto/q_auto/` vào URL Cloudinary để tự động tối ưu định dạng và chất lượng khi hiển thị.
 */
export function optimizeCloudinaryUrl(url: string): string {
  if (!url.includes("/image/upload/")) return url;
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace("/image/upload/", "/image/upload/f_auto/q_auto/");
}

/**
 * Nén ảnh ở Frontend rồi upload Unsigned lên Cloudinary, trả về URL ảnh sẵn sàng gửi xuống Backend.
 */
export async function uploadCompressedImageToCloudinary(
  file: File,
  options: CompressImageOptions = {},
  signal?: AbortSignal
): Promise<CloudinaryUploadResult> {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "dkylzuqgl";
  const uploadPreset =
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() ||
    "humble_products";

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Chưa cấu hình NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME hoặc NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET trong .env.local."
    );
  }

  const compressed = await compressImageFile(file, options);

  const formData = new FormData();
  formData.append("file", compressed.file);
  formData.append("upload_preset", uploadPreset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
      signal,
    }
  );

  if (!res.ok) {
    let errMessage = `Upload ảnh lên Cloudinary thất bại (HTTP ${res.status})`;
    try {
      const errJson = (await res.json()) as {
        error?: { message?: string };
      };
      if (errJson.error?.message) {
        errMessage = `Cloudinary: ${errJson.error.message}`;
      }
    } catch {
      // ignore non-json
    }
    throw new Error(errMessage);
  }

  const data = (await res.json()) as {
    secure_url?: string;
    url?: string;
    public_id?: string;
  };
  const rawUrl = data.secure_url || data.url;
  if (!rawUrl) {
    throw new Error("Cloudinary không trả về đường dẫn ảnh.");
  }

  return {
    url: optimizeCloudinaryUrl(rawUrl),
    rawUrl,
    publicId: data.public_id ?? "",
    originalBytes: compressed.originalBytes,
    compressedBytes: compressed.compressedBytes,
  };
}

export async function uploadMultipleImagesToCloudinary(
  files: File[],
  options: CompressImageOptions = {},
  signal?: AbortSignal
): Promise<CloudinaryUploadResult[]> {
  return Promise.all(
    files.map((file) => uploadCompressedImageToCloudinary(file, options, signal))
  );
}
