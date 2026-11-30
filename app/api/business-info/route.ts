import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { dbQuery } from "@/lib/db";
import { publicCacheTags } from "@/lib/cached-reads";
import { defaultBusinessInfo } from "@/lib/business-info";
import { getBusinessInfo } from "@/lib/get-business-info";

export const dynamic = "force-dynamic";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  const data = await getBusinessInfo();
  return ok({ data }, noStore);
}

export async function POST(req: NextRequest) {
  return upsertBusinessInfo(req);
}

export async function PUT(req: NextRequest) {
  return upsertBusinessInfo(req);
}

export async function PATCH(req: NextRequest) {
  return upsertBusinessInfo(req);
}

async function upsertBusinessInfo(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.business_name) {
      return fail("Business name is required");
    }

    await dbQuery`INSERT INTO business_info (id, business_name, email, phone, address, description, website, social_media,
      monday_open, monday_close, tuesday_open, tuesday_close, wednesday_open, wednesday_close,
      thursday_open, thursday_close, friday_open, friday_close, saturday_open, saturday_close, sunday_open, sunday_close, updated_at)
      VALUES
      (1, ${body.business_name}, ${body.email ?? null}, ${body.phone ?? null}, ${body.address ?? null}, ${body.description ?? null}, ${body.website ?? null}, ${body.social_media ?? null},
      ${body.monday_open ?? null}, ${body.monday_close ?? null}, ${body.tuesday_open ?? null}, ${body.tuesday_close ?? null}, ${body.wednesday_open ?? null}, ${body.wednesday_close ?? null},
      ${body.thursday_open ?? null}, ${body.thursday_close ?? null}, ${body.friday_open ?? null}, ${body.friday_close ?? null}, ${body.saturday_open ?? null}, ${body.saturday_close ?? null}, ${body.sunday_open ?? null}, ${body.sunday_close ?? null}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        business_name = EXCLUDED.business_name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        address = EXCLUDED.address,
        description = EXCLUDED.description,
        website = EXCLUDED.website,
        social_media = EXCLUDED.social_media,
        monday_open = EXCLUDED.monday_open,
        monday_close = EXCLUDED.monday_close,
        tuesday_open = EXCLUDED.tuesday_open,
        tuesday_close = EXCLUDED.tuesday_close,
        wednesday_open = EXCLUDED.wednesday_open,
        wednesday_close = EXCLUDED.wednesday_close,
        thursday_open = EXCLUDED.thursday_open,
        thursday_close = EXCLUDED.thursday_close,
        friday_open = EXCLUDED.friday_open,
        friday_close = EXCLUDED.friday_close,
        saturday_open = EXCLUDED.saturday_open,
        saturday_close = EXCLUDED.saturday_close,
        sunday_open = EXCLUDED.sunday_open,
        sunday_close = EXCLUDED.sunday_close,
        updated_at = NOW()`;

    await syncContactSettings(body);
    revalidateTag(publicCacheTags.businessInfo);
    revalidateTag(publicCacheTags.settings);

    return ok({ message: "Business information updated successfully" }, noStore);
  } catch (error) {
    return fail(`Failed to update business information: ${(error as Error).message}`, 500);
  }
}

async function syncContactSettings(body: Record<string, unknown>) {
  const pairs = [
    ["restaurant_phone", body.phone, "Restaurant phone number"],
    ["restaurant_email", body.email, "Restaurant email"],
    ["restaurant_address", body.address, "Restaurant address"],
    ["restaurant_name", body.business_name ?? defaultBusinessInfo.business_name, "Restaurant name"]
  ] as const;

  try {
    for (const [key, value, description] of pairs) {
      await dbQuery`INSERT INTO settings (setting_key, setting_value, setting_type, description, updated_at)
        VALUES (${key}, ${value ?? ""}, 'text', ${description}, NOW())
        ON CONFLICT (setting_key) DO UPDATE SET
          setting_value = EXCLUDED.setting_value,
          updated_at = NOW()`;
    }
  } catch (err) {
    console.error("business-info settings sync:", err);
  }
}
