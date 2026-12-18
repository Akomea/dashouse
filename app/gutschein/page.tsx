import { VoucherForm } from "./voucher-form";
import { getCachedSettings } from "@/lib/cached-reads";
import { seasonalDesign, viennaDate } from "@/lib/vouchers";
import { voucherMailReady } from "@/lib/mail";
export const dynamic = "force-dynamic";
export default async function GutscheinPage() {
  const settings = await getCachedSettings().catch(() => []);
  const edition = seasonalDesign(settings.find((s) => s.setting_key === "voucher_season")?.setting_value);
  const tomorrow = new Date(viennaDate() + "T12:00:00Z");
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return (
    <VoucherForm
      edition={edition}
      minDate={viennaDate(tomorrow)}
      enabled={Boolean(
        process.env.CRON_SECRET && process.env.VOUCHER_DELIVERY_ENABLED === "true" && voucherMailReady(),
      )}
    />
  );
}
