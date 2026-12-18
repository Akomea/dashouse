import "../legal.css";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/impressum",
    ["Impressum | Das House Wien", "Impressum und Offenlegung für Das House, Gumpendorfer Straße 51, 1060 Wien."],
    ["Legal notice | Das House Vienna", "Business and contact details for Das House in Vienna, Austria."],
  );
}

export default function ImpressumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
