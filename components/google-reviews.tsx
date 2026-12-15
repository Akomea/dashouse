"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import type { GoogleReviews as GoogleReviewsData } from "@/lib/google-reviews";

function Stars({ rating, size = "1rem" }: { rating: number; size?: string }) {
  const rounded = Math.round(rating);
  return (
    <span className="dh-review-stars" style={{ fontSize: size }} aria-label={`${rating.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" style={{ opacity: n <= rounded ? 1 : 0.25 }}>
          ★
        </span>
      ))}
    </span>
  );
}

export function GoogleReviews() {
  const { locale, t } = useLanguage();
  const [data, setData] = useState<GoogleReviewsData | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?lang=${locale}`)
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled) setData(res?.data ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [locale]);

  if (!data) return null;

  return (
    <div className="section dark-color m-0">
      <div className="container dark">
        <div className="center bottommargin mx-auto" style={{ maxWidth: 700 }}>
          <div className="before-heading font-primary color">{t.testimonials.eyebrow}</div>
          <h2 className="font-secondary display-4 fw-bold">{t.testimonials.heading}</h2>
          {data.rating > 0 && (
            <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
              <span className="h3 mb-0 text-white fw-bold">{data.rating.toFixed(1)}</span>
              <Stars rating={data.rating} size="1.5rem" />
              {data.total > 0 && (
                <span className="text-white-50">{t.testimonials.basedOn.replace("{count}", data.total.toLocaleString(locale))}</span>
              )}
            </div>
          )}
        </div>

        <div className="row g-4 justify-content-center">
          {data.reviews.map((review, i) => (
            <div key={`${review.author}-${i}`} className="col-md-6 col-lg-4">
              <div className="dh-review-card h-100 p-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  {review.authorPhoto && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={review.authorPhoto}
                      alt=""
                      width={44}
                      height={44}
                      className="rounded-circle flex-shrink-0"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="min-w-0">
                    {review.authorUrl ? (
                      <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="d-block text-white fw-semibold text-truncate">
                        {review.author}
                      </a>
                    ) : (
                      <span className="d-block text-white fw-semibold text-truncate">{review.author}</span>
                    )}
                    <div className="d-flex align-items-center gap-2">
                      <Stars rating={review.rating} />
                      <small className="text-white-50">{review.relativeTime}</small>
                    </div>
                  </div>
                </div>
                <p className="dh-review-text mb-0 text-white-50">{review.text}</p>
                {review.reviewUrl && (
                  <a href={review.reviewUrl} target="_blank" rel="noopener noreferrer" className="d-inline-block mt-2 small color">
                    {t.testimonials.readMore}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-2 mt-5">
          {data.mapsUrl && (
            <a
              href={data.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-large button-rounded px-4 button-border button-light button-white fw-semibold m-0"
            >
              {t.testimonials.readAll}
            </a>
          )}
          <a
            href={data.writeReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button button-large button-rounded px-4 fw-semibold m-0"
            style={{ backgroundColor: "#f70000", color: "#fff" }}
          >
            {t.testimonials.writeReview}
          </a>
        </div>
        <p className="center small text-white-50 mt-3 mb-0">{t.testimonials.poweredBy}</p>
      </div>
    </div>
  );
}
