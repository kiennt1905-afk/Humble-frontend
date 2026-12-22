/**
 * Đọc file ảnh từ <input type="file"> và nén gọn bằng Canvas (~720px JPEG)
 * để lưu mượt mà vào state & localStorage mà không bị tràn bộ nhớ trình duyệt.
 */
export function readAndCompressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không thể đọc file ảnh."));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Sinh nhanh ảnh chứng từ / ảnh kiểm kiện mẫu bằng Canvas (hỗ trợ kiểm thử nhanh khi demo).
 */
export function generateSampleEvidenceDataUrl(params: {
  title: string;
  orderId: string;
  subtitle: string;
  accentHex?: string;
}): string {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#FAF9F7";
  ctx.fillRect(0, 0, 560, 360);

  ctx.strokeStyle = params.accentHex ?? "#141413";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 532, 332);

  ctx.fillStyle = params.accentHex ?? "#141413";
  ctx.fillRect(14, 14, 532, 54);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("HUMBLE NARCISSIST • STAFF EVIDENCE RECORD", 32, 47);

  ctx.fillStyle = "#141413";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(params.title, 32, 118);

  ctx.fillStyle = "#4A4843";
  ctx.font = "16px monospace";
  ctx.fillText(`Mã đơn: ${params.orderId}`, 32, 160);
  ctx.fillText(params.subtitle, 32, 194);
  ctx.fillText(
    `Thời gian chụp: ${new Date().toLocaleString("vi-VN")}`,
    32,
    228
  );

  ctx.strokeStyle = "#D5D2CA";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 258, 496, 56);
  ctx.fillStyle = "#15803D";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("✓ ĐÃ XÁC THỰC & LƯU VÀO NHẬT KÝ ĐỐI SOÁT HỆ THỐNG", 48, 291);

  return canvas.toDataURL("image/jpeg", 0.85);
}
