"use client";

import { LegalDocument } from "@/components/legal-document";
import { legalEntity as e, type LegalContact, type LegalDoc } from "@/lib/legal";

function rows(pairs: [string, string][]): [string, string][] {
  return pairs.filter(([, value]) => value.trim() !== "");
}

function buildDocs({ email, phone }: LegalContact): Record<"de" | "en", LegalDoc> {
  const address = `${e.street}, ${e.postalCity}, ${e.country}`;

  return {
    de: {
      title: "Impressum",
      intro: "Informationspflicht laut § 5 E-Commerce-Gesetz, § 14 Unternehmensgesetzbuch, § 63 Gewerbeordnung und Offenlegungspflicht laut § 25 Mediengesetz.",
      sections: [
        {
          title: "Medieninhaber und Diensteanbieter",
          blocks: [
            {
              rows: rows([
                ["Unternehmen", e.name],
                ["Inhaber:in", e.owner],
                ["Rechtsform", e.legalForm],
                ["Anschrift", address],
                ["E-Mail", email],
                ["Telefon", phone],
                ["UID-Nummer", e.vatId],
                ["Firmenbuchnummer", e.companyRegisterNumber],
                ["Firmenbuchgericht", e.companyRegisterCourt],
              ]),
            },
          ],
        },
        {
          title: "Gewerbe und Aufsicht",
          blocks: [
            {
              rows: rows([
                ["Unternehmensgegenstand", "Café, Bar und Katzencafé; Online-Verkauf von Geschenkgutscheinen und Merchandise"],
                ["Gewerbe", e.trade],
                ["Gewerbebehörde", e.tradeAuthority],
                ["Kammerzugehörigkeit", e.chamber],
                ["Berufsrecht", "Gewerbeordnung (GewO), abrufbar unter https://www.ris.bka.gv.at"],
              ]),
            },
          ],
        },
        {
          title: "Grundlegende Richtung des Mediums",
          blocks: ["Information über das Café Das House, unsere Speisen und Getränke, Veranstaltungen, Katzenadoptionen sowie Verkauf von Gutscheinen und Merchandise."],
        },
        {
          title: "Verbraucherstreitbeilegung",
          blocks: [
            "Wir sind nicht verpflichtet und nicht bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen. Bei Fragen oder Beschwerden wende dich bitte direkt an " + email + ".",
          ],
        },
        {
          title: "Haftung für Inhalte und Links",
          blocks: [
            "Die Inhalte dieser Website wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.",
            "Unsere Website enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Für diese fremden Inhalte ist stets der jeweilige Anbieter oder Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend entfernen.",
          ],
        },
        {
          title: "Urheberrecht",
          blocks: [
            "Die Inhalte dieser Website, insbesondere Texte, Fotos und Grafiken, unterliegen dem Urheberrecht. Eine Verwendung außerhalb der Grenzen des Urheberrechts bedarf unserer vorherigen schriftlichen Zustimmung.",
          ],
        },
      ],
    },
    en: {
      title: "Legal notice",
      intro: "Information pursuant to § 5 of the Austrian E-Commerce Act (ECG), § 14 of the Austrian Commercial Code (UGB), § 63 of the Austrian Trade Regulation Act (GewO) and disclosure pursuant to § 25 of the Austrian Media Act (MedienG).",
      sections: [
        {
          title: "Media owner and service provider",
          blocks: [
            {
              rows: rows([
                ["Company", e.name],
                ["Owner", e.owner],
                ["Legal form", e.legalForm],
                ["Address", address],
                ["Email", email],
                ["Phone", phone],
                ["VAT ID", e.vatId],
                ["Company register number", e.companyRegisterNumber],
                ["Company register court", e.companyRegisterCourt],
              ]),
            },
          ],
        },
        {
          title: "Trade and supervision",
          blocks: [
            {
              rows: rows([
                ["Business purpose", "Café, bar and cat café; online sale of gift vouchers and merchandise"],
                ["Trade", e.trade],
                ["Trade authority", e.tradeAuthority],
                ["Chamber membership", e.chamber],
                ["Professional regulations", "Austrian Trade Regulation Act (GewO), available at https://www.ris.bka.gv.at"],
              ]),
            },
          ],
        },
        {
          title: "Purpose of this website",
          blocks: ["Information about Das House café, our food and drinks, events, cat adoptions, and the sale of gift vouchers and merchandise."],
        },
        {
          title: "Consumer dispute resolution",
          blocks: [
            "We are neither obliged nor willing to take part in dispute resolution proceedings before a consumer arbitration board. If you have questions or complaints, please contact us directly at " + email + ".",
          ],
        },
        {
          title: "Liability for content and links",
          blocks: [
            "The content of this website has been created with great care. However, we cannot guarantee that it is accurate, complete or up to date.",
            "Our website contains links to third-party websites whose content we do not control. The respective provider or operator is always responsible for that content. If we become aware of any legal violations, we will remove such links immediately.",
          ],
        },
        {
          title: "Copyright",
          blocks: [
            "The content of this website, in particular texts, photos and graphics, is protected by copyright. Any use beyond the limits of copyright law requires our prior written consent.",
          ],
        },
      ],
    },
  };
}

export function ImpressumView({ contact }: { contact: LegalContact }) {
  return <LegalDocument docs={buildDocs(contact)} />;
}
