"use client";

import { useLanguage } from "@/lib/i18n/language-context";
import type { Locale } from "@/lib/i18n/locales";
import { LEGAL_LAST_UPDATED, type LegalBlock, type LegalDoc } from "@/lib/legal";

const LINK_PATTERN = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.-]+)/g;

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(LINK_PATTERN).map((part, i) => {
        if (i % 2 === 0) return part;
        const isMail = !part.startsWith("http");
        return (
          <a
            key={i}
            href={isMail ? `mailto:${part}` : part}
            {...(isMail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {part}
          </a>
        );
      })}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <Linkified text={block} />
      </p>
    );
  }
  if ("list" in block) {
    return (
      <ul>
        {block.list.map((item) => (
          <li key={item}>
            <Linkified text={item} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <dl className="legal-rows">
      {block.rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <Linkified text={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function LegalDocument({ docs }: { docs: Record<Locale, LegalDoc> }) {
  const { locale, t } = useLanguage();
  const doc = docs[locale];
  const updated = new Date(LEGAL_LAST_UPDATED).toLocaleDateString(locale === "de" ? "de-AT" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="legal-page">
      <section id="content">
        <div className="content-wrap">
          <div className="legal-header">
            <div className="container">
              <h1>{doc.title}</h1>
            </div>
          </div>
          <div className="container legal-body">
            {locale !== "de" && <p className="legal-note">{t.legal.bindingNote}</p>}
            {doc.intro && <p className="legal-intro">{doc.intro}</p>}
            {doc.sections.map((section) => (
              <section key={section.title} className="legal-section">
                <h2>{section.title}</h2>
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </section>
            ))}
            <p className="legal-updated">
              {t.legal.lastUpdated}: {updated}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
