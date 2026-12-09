export const MENU_PDF_MAX_BYTES = 20 * 1024 * 1024;
export const MENU_PDF_FOLDER = "das-house/menu-pdf";

export function assertMenuPdfSize(fileSize: number): void {
  if (fileSize <= 0) {
    throw new Error("Please choose a PDF file to upload.");
  }
  if (fileSize > MENU_PDF_MAX_BYTES) {
    throw new Error("File too large. Maximum size is 20MB");
  }
}

export type CloudinaryUploadResult = {
  url: string;
  public_id: string;
};

/** Parse Cloudinary (or proxy) upload response; plain text errors stay readable. */
export async function parseUploadResponse(res: Response): Promise<CloudinaryUploadResult> {
  const text = await res.text();
  let body: Record<string, unknown> | null = null;
  try {
    body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    const snippet = text.trim().slice(0, 120) || `HTTP ${res.status}`;
    throw new Error(snippet);
  }

  if (!res.ok) {
    const error =
      typeof body?.error === "object" && body.error !== null && "message" in body.error
        ? String((body.error as { message: unknown }).message)
        : typeof body?.error === "string"
          ? body.error
          : typeof body?.message === "string"
            ? body.message
            : `Upload failed (HTTP ${res.status})`;
    throw new Error(error);
  }

  const url = String(body?.secure_url ?? body?.url ?? "");
  const publicId = String(body?.public_id ?? "");
  if (!url || !publicId) {
    throw new Error("Upload succeeded but no file details were returned.");
  }

  return { url, public_id: publicId };
}
