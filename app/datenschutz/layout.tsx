import "../legal.css";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/datenschutz",
    ["Datenschutzerklärung | Das House Wien", "Informationen zur Verarbeitung personenbezogener Daten auf dashouse.at gemäß DSGVO."],
    ["Privacy policy | Das House Vienna", "How Das House handles your personal information and your data protection rights."],
  );
}

export default function DatenschutzLayout({ children }: { children: React.ReactNode }) {
  return children;
}
