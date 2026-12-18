import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { viennaDay } from "@/lib/analytics/shared";
import Report from "./report";
export default async function Analytics() {
  if (!(await requireAdmin())) redirect("/admin");
  return <Report today={viennaDay()} />;
}
