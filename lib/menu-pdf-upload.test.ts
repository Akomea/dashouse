import assert from "node:assert/strict";
import test from "node:test";
import { assertMenuPdfSize, MENU_PDF_MAX_BYTES, parseUploadResponse } from "./menu-pdf-upload.ts";

test("rejects a PDF larger than 20MB", () => {
  assert.throws(
    () => assertMenuPdfSize(MENU_PDF_MAX_BYTES + 1),
    /File too large\. Maximum size is 20MB/
  );
});

test("accepts a Cloudinary JSON body with secure_url and public_id", async () => {
  const res = new Response(
    JSON.stringify({
      secure_url: "https://res.cloudinary.com/demo/raw/upload/menu.pdf",
      public_id: "das-house/menu-pdf/menu"
    }),
    { status: 200, headers: { "content-type": "application/json" } }
  );

  const parsed = await parseUploadResponse(res);
  assert.equal(parsed.url, "https://res.cloudinary.com/demo/raw/upload/menu.pdf");
  assert.equal(parsed.public_id, "das-house/menu-pdf/menu");
});

test("turns a plain-text Request Entity Too Large body into a readable error", async () => {
  const res = new Response("Request Entity Too Large", { status: 413 });
  await assert.rejects(() => parseUploadResponse(res), /Request Entity Too Large/);
});
