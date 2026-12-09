import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { getCloudinary } from "@/lib/cloudinary";

const MENU_PDF_FOLDER = "das-house/menu-pdf";

export async function POST() {
  if (!(await requireAdmin())) {
    return fail("Unauthorized", 401);
  }

  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    if (!cloudName || !apiKey) {
      return fail("Cloudinary environment variables are required", 500);
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = {
      folder: MENU_PDF_FOLDER,
      timestamp
    };
    const signature = getCloudinary().utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET as string
    );

    return ok({
      data: {
        cloud_name: cloudName,
        api_key: apiKey,
        timestamp,
        signature,
        folder: MENU_PDF_FOLDER
      }
    });
  } catch (error) {
    return fail(`Sign failed: ${(error as Error).message}`, 500);
  }
}
