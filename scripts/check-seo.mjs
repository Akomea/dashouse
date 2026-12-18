// Run against a local Next production build or a published origin.
import assert from "node:assert/strict";
const base = process.argv[2] || "http://127.0.0.1:3216";
const site = "https://dashouse.at";
async function read(path, cookie) {
  const res = await fetch(base + path, { redirect: "manual", headers: {
    "user-agent": "DasHouseSEOCheck/1.0", cookie: "dh_locale=" + cookie
  } });
  assert.equal(res.status, 200, path);
  return res.text();
}
const guide = await read("/llms.txt","de");
assert.ok(guide.startsWith("# Das House"));
const xml = await read("/sitemap.xml", "de");
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
assert.equal(new Set(paths).size, paths.length);
const robots = await read("/robots.txt", "en");
assert.ok(robots.includes("Allow: /") && robots.includes(site + "/sitemap.xml"));
for (const path of ["/", "/en", "/adopt", "/en/adopt", "/gutschein", "/en/gift-vouchers", "/gift-shop", "/en/gift-shop"]) {
  assert.ok(paths.includes(path), path);
}
const alternate = new Map();
const menus = [];
for (const path of paths) {
  assert.doesNotMatch(path, /\/(?:cart|success|api|admin)(\/|$)/);
  const lang = path.startsWith("/en") ? "en" : "de";
  const html = await read(path, lang === "en" ? "de" : "en");
  assert.ok(html.includes('<html lang="' + lang + '"'), path);
  for (const [,url] of guide.matchAll(/\]\((https:\/\/dashouse\.at[^)]+)\)/g)) {
    const link=new URL(url);
    assert.ok(paths.includes(link.pathname),url);
    if (link.pathname===path && link.hash) assert.ok(html.includes('id="'+link.hash.slice(1)+'"'),url);
  }
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+"/);
  const links = [...html.matchAll(/<link rel="(canonical|alternate)"(?: hrefLang="([^"]+)")? href="([^"]+)"/gi)];
  const urls = Object.fromEntries(links.map(([,rel,key,url]) => [key || rel, new URL(url).href]));
  assert.equal(urls.canonical, site + path, path);
  assert.equal(urls["de-AT"], urls["x-default"]);
  assert.equal(urls[lang === "en" ? "en" : "de-AT"], urls.canonical);
  const pair = new URL(urls[lang === "en" ? "de-AT" : "en"]).pathname;
  assert.ok(paths.includes(pair) && pair !== path && html.includes('href="' + pair + '"'), path);
  alternate.set(path, pair);
  const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
  const cafe = data.find(d => d["@type"].includes("CafeOrCoffeeShop"));
  assert.equal(cafe.address.postalCode, "1060");
  assert.equal(cafe.address.streetAddress, "Gumpendorfer Straße 51");
  assert.equal(cafe.geo.latitude, 48.1978975);
  if (path === "/" || path === "/en") {
    const menu = data.find(d => d["@type"] === "Menu");
    assert.equal(menu.inLanguage, lang);
    assert.equal(menu.url, site + path + "#menu");
    assert.ok(html.includes('id="reservations"') && html.includes('id="menu"'));
    const items = menu.hasMenuSection.flatMap(s => s.hasMenuItem);
    assert.ok(items.length);
    menus.push(items.map(item => item.offers.price));
  }
  if (path.includes("/gift-shop/")) assert.equal(data.find(d => d["@type"] === "Product").url, site + path);
}
for (const [path, pair] of alternate) assert.equal(alternate.get(pair), path);
assert.deepEqual(menus[0], menus[1]);
for (const path of ["/gift-shop/cart", "/gift-shop/success", "/gutschein/success", "/en/gift-shop/cart", "/en/gift-shop/success", "/en/gift-vouchers/success"]) {
  assert.ok(robots.includes("Disallow: " + path));
  assert.match(await read(path, "de"), /name="robots" content="noindex/);
}
console.log(paths.length, "public URLs,", menus[0].length, "menu prices per language and six private routes checked");
