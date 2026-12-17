import { getBusinessInfo } from "@/lib/get-business-info";
import { ImpressumView } from "./impressum-view";

export default async function ImpressumPage() {
  const { email, phone } = await getBusinessInfo();
  return <ImpressumView contact={{ email, phone }} />;
}
