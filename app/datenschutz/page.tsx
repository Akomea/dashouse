import { getBusinessInfo } from "@/lib/get-business-info";
import { DatenschutzView } from "./datenschutz-view";

export default async function DatenschutzPage() {
  const { email, phone } = await getBusinessInfo();
  return <DatenschutzView contact={{ email, phone }} />;
}
