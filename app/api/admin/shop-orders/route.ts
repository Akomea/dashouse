import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { getOrder, listOrders, submitOrderToPrintful } from "@/lib/shop-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  try {
    return ok({ data: await listOrders() });
  } catch (error) {
    return fail(`Failed to load orders: ${(error as Error).message}`, 500);
  }
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const body = await req.json().catch(() => null);
  if (body?.action !== "retry" || !Number(body?.id)) return fail("id and action=retry are required");
  try {
    const order = await getOrder(Number(body.id));
    if (!order) return fail("Order not found", 404);
    if (order.status !== "failed" && order.status !== "paid") return fail(`Cannot retry an order with status ${order.status}`);
    const updated = await submitOrderToPrintful(order);
    return updated.status === "submitted" ? ok({ data: updated }) : fail(updated.error ?? "Retry failed", 502, { data: updated });
  } catch (error) {
    return fail(`Retry failed: ${(error as Error).message}`, 500);
  }
}
