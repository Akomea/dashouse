import type { Metadata } from "next";
import "../legal.css";

const TITLE = "Impressum | Das House Katzenkaffee Wien 1060";
const DESCRIPTION = "Impressum und Offenlegung gemäß § 5 ECG, § 14 UGB und § 25 MedienG für Das House, Gumpendorfer Straße 51, 1060 Wien.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/impressum" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/impressum", locale: "de_AT", type: "website" },
};

export default function ImpressumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
