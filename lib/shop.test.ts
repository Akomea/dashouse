import assert from "node:assert/strict";
import test from "node:test";
import {
  CartError,
  parseProductId,
  priceCart,
  productImages,
  productSlug,
  quoteSchema,
  toCents,
  toPrintfulRecipient,
  variantOptions,
  type ShopVariantRow,
} from "./shop.ts";

const variant = (overrides: Partial<ShopVariantRow> = {}): ShopVariantRow => ({
  id: 1,
  item_id: 10,
  item_name: "Das House Tee",
  item_active: true,
  printful_sync_variant_id: 555,
  printful_variant_id: 4012,
  name: "Das House Tee / Black / M",
  retail_price_cents: 2900,
  currency: "EUR",
  image_url: "https://example.com/tee.png",
  available: true,
  ...overrides,
});

test("prices the cart from DB rows and merges duplicate variants", () => {
  const { lines, subtotalCents } = priceCart(
    [
      { variantId: 1, quantity: 1 },
      { variantId: 1, quantity: 2 },
      { variantId: 2, quantity: 1 },
    ],
    [variant(), variant({ id: 2, printful_sync_variant_id: 556, retail_price_cents: 1500 })]
  );
  assert.equal(lines.length, 2);
  assert.equal(lines[0].quantity, 3);
  assert.equal(lines[0].syncVariantId, 555);
  assert.equal(subtotalCents, 3 * 2900 + 1500);
});

test("rejects unknown, unavailable, inactive and non-EUR variants", () => {
  assert.throws(() => priceCart([{ variantId: 99, quantity: 1 }], [variant()]), CartError);
  assert.throws(() => priceCart([{ variantId: 1, quantity: 1 }], [variant({ available: false })]), /not available/);
  assert.throws(() => priceCart([{ variantId: 1, quantity: 1 }], [variant({ item_active: false })]), /not available/);
  assert.throws(() => priceCart([{ variantId: 1, quantity: 1 }], [variant({ currency: "USD" })]), /EUR/);
});

test("rejects merged quantities above the limit", () => {
  assert.throws(
    () => priceCart([{ variantId: 1, quantity: 15 }, { variantId: 1, quantity: 10 }], [variant()]),
    /exceeds/
  );
});

test("quote schema only accepts EU countries and bounded quantities", () => {
  assert.equal(quoteSchema.safeParse({ country: "AT", items: [{ variantId: 1, quantity: 1 }] }).success, true);
  assert.equal(quoteSchema.safeParse({ country: "US", items: [{ variantId: 1, quantity: 1 }] }).success, false);
  assert.equal(quoteSchema.safeParse({ country: "DE", items: [{ variantId: 1, quantity: 0 }] }).success, false);
  assert.equal(quoteSchema.safeParse({ country: "DE", items: [{ variantId: 1, quantity: 21 }] }).success, false);
  assert.equal(quoteSchema.safeParse({ country: "DE", items: [] }).success, false);
});

test("converts Printful amounts to cents", () => {
  assert.equal(toCents("29.00"), 2900);
  assert.equal(toCents("4.99"), 499);
  assert.equal(toCents(undefined), 0);
});

test("maps Stripe shipping details to a Printful recipient", () => {
  assert.deepEqual(
    toPrintfulRecipient({
      name: "Anna Muster",
      email: "anna@example.com",
      phone: "+43 660 000",
      address: { line1: "Gumpendorfer Straße 51", line2: null, city: "Wien", postal_code: "1060", country: "at", state: null },
    }),
    {
      name: "Anna Muster",
      address1: "Gumpendorfer Straße 51",
      city: "Wien",
      country_code: "AT",
      zip: "1060",
      email: "anna@example.com",
      phone: "+43 660 000",
    }
  );
  assert.throws(() => toPrintfulRecipient({ name: "Anna", address: { line1: "x", country: "AT" } }), /Incomplete/);
});

test("builds readable product slugs and parses the id back", () => {
  assert.equal(productSlug({ id: 12, name: "Das House Tote Bag" }), "12-das-house-tote-bag");
  assert.equal(productSlug({ id: 3, name: "Größe Tasse – Kätzchen!" }), "3-groesse-tasse-kaetzchen");
  assert.equal(productSlug({ id: 4, name: "Café Crème" }), "4-cafe-creme");
  assert.equal(productSlug({ id: 5, name: "***" }), "5");
  assert.equal(parseProductId(productSlug({ id: 12, name: "Das House Tote Bag" })), 12);
  assert.equal(parseProductId("5"), 5);
  assert.equal(parseProductId("abc"), null);
  assert.equal(parseProductId("12abc"), null);
  assert.equal(parseProductId("0-foo"), null);
});

test("collects unique colours and sizes in order", () => {
  assert.deepEqual(
    variantOptions([
      { color: "Black", size: "M" },
      { color: "Black", size: "L" },
      { color: "White", size: "M" },
      { color: null, size: null },
    ]),
    { colors: ["Black", "White"], sizes: ["M", "L"] }
  );
});

test("dedupes product images and drops empty urls", () => {
  const variant = { id: 1, name: "", size: null, color: null, price_cents: 1 };
  assert.deepEqual(
    productImages({
      image_url: "a.png",
      variants: [
        { ...variant, image_url: "a.png" },
        { ...variant, image_url: "" },
        { ...variant, image_url: "b.png" },
      ],
    }),
    ["a.png", "b.png"]
  );
});
