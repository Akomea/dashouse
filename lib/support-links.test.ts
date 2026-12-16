import assert from "node:assert/strict";
import test from "node:test";
import { kofiPanelSrc } from "./support-links.ts";

const panel = (name: string) => `https://ko-fi.com/${name}/?hidefeed=true&widget=true&embed=true`;

test("kofiPanelSrc builds the panel URL from a Ko-fi page link", () => {
  assert.equal(kofiPanelSrc("https://ko-fi.com/dashouse"), panel("dashouse"));
  assert.equal(kofiPanelSrc(" https://ko-fi.com/dashouse/ "), panel("dashouse"));
  assert.equal(kofiPanelSrc("https://ko-fi.com/dashouse?ref=x#top"), panel("dashouse"));
  assert.equal(kofiPanelSrc("https://www.ko-fi.com/das_house-1"), panel("das_house-1"));
});

test("kofiPanelSrc rejects non Ko-fi or unusable links", () => {
  for (const value of ["", null, undefined, "http://ko-fi.com/dashouse", "https://evil.com/dashouse", "https://ko-fi.com.evil.com/x", "https://ko-fi.com/", "https://ko-fi.com/dashouse/tiers"]) {
    assert.equal(kofiPanelSrc(value), "");
  }
});
