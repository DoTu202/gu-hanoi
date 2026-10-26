import { apiClient } from "../client";

export type UploadPurpose = "avatar" | "shop-cover" | "shop-gallery" | "menu-item" | "review-photo" | "proof";

interface UploadSignature {
  uploadUrl: string;
  /** Các trường đã ký (folder, public_id, timestamp…) + api_key + signature. */
  fields: Record<string, string | number>;
  expiresAt: string;
}

export interface LocalImage {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export const uploadsApi = {
  async getSignature(purpose: UploadPurpose): Promise<UploadSignature> {
    const res = await apiClient.post<UploadSignature>("/uploads/signature", { purpose });
    return res.data;
  },

  /**
   * Tải ảnh thẳng lên Cloudinary bằng chữ ký do backend cấp, trả về `secure_url`.
   * Dùng `fetch` thay vì `apiClient`: khác host và không được gửi kèm JWT của app.
   */
  async uploadImage(image: LocalImage, purpose: UploadPurpose): Promise<string> {
    const signature = await uploadsApi.getSignature(purpose);

    const form = new FormData();
    Object.entries(signature.fields).forEach(([key, value]) => form.append(key, String(value)));
    const mimeType = image.mimeType || "image/jpeg";
    // React Native nhận object { uri, name, type } như một file trong FormData.
    form.append("file", {
      uri: image.uri,
      name: image.fileName || `photo.${mimeType.split("/")[1] || "jpg"}`,
      type: mimeType,
    } as unknown as Blob);

    const res = await fetch(signature.uploadUrl, { method: "POST", body: form });
    const body = (await res.json()) as { secure_url?: string; error?: { message?: string } };
    if (!res.ok || !body.secure_url) {
      throw new Error(body.error?.message || "Không tải được ảnh lên. Vui lòng thử lại.");
    }
    return body.secure_url;
  },
};
