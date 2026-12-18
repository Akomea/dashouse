"use client";

import Link from "@/components/local-link";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { useT } from "@/lib/i18n/language-context";

export function SiteFooter({ supportUrl = "", analytics }: { supportUrl?: string; analytics: boolean }) {
  const t = useT();

  return (
    <footer
      id="footer"
      className="dark noborder pt-3"
      style={{
        backgroundImage: "url('/demos/burger/images/others/footer.jpg')",
      }}
      data-top-bottom="background-position:100% -300px"
      data-bottom-top="background-position: 100% 300px"
    >
      <div id="copyrights">
        <div className="container">
          <div className="footer-top">
            <div className="footer-newsletter">
              <div className="font-secondary color h5 mb-3">{t.newsletter.footerHeading}</div>
              <NewsletterSignup source="footer" compact />
            </div>
            <div className="footer-social">
              <div className="d-flex justify-content-center justify-content-md-end">
                {supportUrl && (
                  <Link
                    href="/#support"
                    className="social-icon si-small si-colored nobottommargin si-kofi"
                    aria-label={t.support.cta}
                    title={t.support.cta}
                  >
                    <i className="icon-coffee" />
                    <i className="icon-coffee" />
                  </Link>
                )}
                <a
                  href="https://www.instagram.com/dashousevienna"
                  className="social-icon si-small si-colored nobottommargin si-instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <i className="icon-instagram" />
                  <i className="icon-instagram" />
                </a>
                <a
                  href="https://www.tiktok.com/@dashousevienna"
                  className="social-icon si-small si-colored nobottommargin si-tiktok"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                >
                  <i className="icon-tiktok" />
                  <i className="icon-tiktok" />
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>{t.footer.copyright}</span>
            <nav className="footer-legal" aria-label={`${t.footer.imprint} / ${t.footer.privacy}`}>
              <Link href="/impressum">{t.footer.imprint}</Link>
              <Link href="/datenschutz">{t.footer.privacy}</Link>
              {analytics && <button type="button" onClick={() => window.dispatchEvent(new Event("dh-preferences"))}
                style={{color:"inherit",background:"none",border:0,textDecoration:"underline"}}>
                {t.footer.privacy.includes("Datenschutz") ? "Analyse-Einstellungen" : "Analytics preferences"}
              </button>}
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
