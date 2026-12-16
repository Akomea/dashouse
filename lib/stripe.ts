import Stripe from "stripe";

let client: Stripe | null = null;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is required");
  client ??= new Stripe(key);
  return client;
}

export function isStripeTaxEnabled() {
  return process.env.STRIPE_AUTOMATIC_TAX === "true";
}
