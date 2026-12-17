import type { Metadata } from "next";
import "../legal.css";

const TITLE = "Datenschutzerklärung | Das House Katzenkaffee Wien 1060";
const DESCRIPTION = "Informationen zur Verarbeitung personenbezogener Daten auf dashouse.at gemäß DSGVO.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/datenschutz" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/datenschutz", locale: "de_AT", type: "website" },
};

export default function DatenschutzLayout({ children }: { children: React.ReactNode }) {
  return children;
}
