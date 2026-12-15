import type { Locale } from "@/lib/i18n/locales";

export type GoogleReview = {
  author: string;
  authorUrl: string;
  authorPhoto: string;
  rating: number;
  text: string;
  relativeTime: string;
  reviewUrl: string;
};

export type GoogleReviews = {
  rating: number;
  total: number;
  mapsUrl: string;
  writeReviewUrl: string;
  reviews: GoogleReview[];
};

type PlacesReview = {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
};

type PlacesResponse = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesReview[];
};

const REVALIDATE_SECONDS = 60 * 60 * 24;

export async function getGoogleReviews(locale: Locale): Promise<GoogleReviews | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!apiKey || !placeId) return null;

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=${locale}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews"
        },
        next: { revalidate: REVALIDATE_SECONDS }
      }
    );
    if (!res.ok) {
      console.error(`Google Places reviews request failed: ${res.status}`);
      return null;
    }
    const place = (await res.json()) as PlacesResponse;
    const reviews = (place.reviews ?? [])
      .map((r) => ({
        author: r.authorAttribution?.displayName ?? "",
        authorUrl: r.authorAttribution?.uri ?? "",
        authorPhoto: r.authorAttribution?.photoUri ?? "",
        rating: r.rating ?? 0,
        text: (r.text?.text || r.originalText?.text || "").trim(),
        relativeTime: r.relativePublishTimeDescription ?? "",
        reviewUrl: r.googleMapsUri ?? ""
      }))
      .filter((r) => r.author && r.text);
    if (!reviews.length) return null;

    return {
      rating: place.rating ?? 0,
      total: place.userRatingCount ?? 0,
      mapsUrl: place.googleMapsUri ?? "",
      writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
      reviews
    };
  } catch (error) {
    console.error("Google Places reviews request failed:", error);
    return null;
  }
}
