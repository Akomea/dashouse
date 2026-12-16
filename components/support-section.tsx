"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/language-context";
import { kofiPanelSrc } from "@/lib/support-links";

export function SupportSection({
  supportUrl,
  supportMonthlyUrl = ""
}: {
  supportUrl: string;
  supportMonthlyUrl?: string;
}) {
  const t = useT();
  const panelSrc = kofiPanelSrc(supportUrl);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    if (!panelSrc || engaged) return;
    const onBlur = () => {
      if (document.activeElement === iframeRef.current) setEngaged(true);
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [panelSrc, engaged]);

  return (
    <div id="support" className="page-section support-section">
      <div className="section dark-color m-0">
        <div className="container dark">
          <div className="row align-items-center col-mb-50">
            <div className="col-lg-6 order-2 order-lg-1">
              {panelSrc ? (
                <div className={`kofi-panel${engaged ? " is-engaged" : ""}`}>
                  <iframe ref={iframeRef} src={panelSrc} title={t.support.panelTitle} height={712} loading="lazy" />
                </div>
              ) : (
                <div className="text-center">
                  <a
                    href={supportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button button-large button-rounded px-4 fw-semibold m-0"
                    style={{ backgroundColor: "#f70000", color: "#fff" }}
                  >
                    <i className="icon-heart" aria-hidden="true" /> {t.support.cta}
                  </a>
                </div>
              )}
            </div>
            <div className="col-lg-6 order-1 order-lg-2">
              <div className="before-heading font-primary color">{t.support.eyebrow}</div>
              <h2 className="font-secondary display-4 fw-bold">{t.support.heading}</h2>
              <p className="lead">{t.support.body1}</p>
              <p>{t.support.body2}</p>
              {supportMonthlyUrl && (
                <p className="mb-0">
                  <a href={supportMonthlyUrl} target="_blank" rel="noopener noreferrer" className="color text-decoration-underline">
                    {t.support.monthlyCta}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
