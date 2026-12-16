import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { CartError, quoteSchema } from "@/lib/shop";
import { quoteCart } from "@/lib/shop-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const parsed = quoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid cart", 400, { code: "INVALID" });
  try {
    const quote = await quoteCart(parsed.data);
    return ok({ data: quote });
  } catch (error) {
    if (error instanceof CartError) return fail(error.message, 400, { code: error.code });
    console.error("shipping quote:", error);
    return fail("Could not calculate shipping", 502, { code: "SHIPPING_FAILED" });
  }
}
