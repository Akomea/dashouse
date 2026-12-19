import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { canSaveVoucher, voucherPass, walletSigner } from "./voucher-wallet.ts";

const card = {
  id: 42, status: "active", delivery: "self", expires_at: null, code: "DH-ABCD-EFGH",
  locale: "de", amount_cents: 2500, recipient_name: "Jörg",
} as const;

test("only the holder of an active voucher can save it", () => {
  assert.ok(canSaveVoucher(card, false));
  for (const delivery of ["direct", "scheduled"] as const) {
    assert.equal(canSaveVoucher({ ...card, delivery }, false), false);
    assert.ok(canSaveVoucher({ ...card, delivery }, true));
  }
  for (const status of ["redeemed", "pending", "cancelled"] as const) {
    assert.equal(canSaveVoucher({ ...card, status }, true), false);
  }
  assert.equal(canSaveVoucher({ ...card, expires_at: "2020-01-01" }, false), false);
});

test("pass contains the voucher QR and a valid detached signature", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "wallet-test-"));
  const env = { ...process.env };
  t.after(() => {
    process.env = env;
    rmSync(cwd, { recursive: true, force: true });
  });
  const openssl = (...args: string[]) => execFileSync("openssl", args, { cwd, stdio: "pipe" });
  openssl("req", "-new", "-x509", "-nodes", "-newkey", "rsa:2048", "-subj", "/CN=Test CA",
    "-keyout", "ca.key", "-out", "ca.pem");
  openssl("req", "-new", "-nodes", "-newkey", "rsa:2048", "-subj", "/UID=pass.at.example.test/OU=ABC1234567/CN=Test",
    "-keyout", "pass.key", "-out", "pass.csr");
  openssl("x509", "-req", "-in", "pass.csr", "-CA", "ca.pem", "-CAkey", "ca.key", "-set_serial", "123", "-out", "pass.pem");
  const encoded = (name: string) => readFileSync(join(cwd, name)).toString("base64");
  delete process.env.WALLET_KEY_BASE64;
  assert.equal(walletSigner(), null);
  process.env.WALLET_KEY_BASE64 = encoded("pass.key");
  process.env.WALLET_CERT_BASE64 = encoded("pass.pem");
  process.env.WALLET_WWDR_BASE64 = encoded("ca.pem");
  const signer = walletSigner();
  assert.ok(signer);
  const files = unzipSync(voucherPass(card, signer));
  const pass = JSON.parse(Buffer.from(files["pass.json"]).toString());
  assert.equal(pass.barcodes[0].message, card.code);
  assert.equal(pass.barcodes[0].altText, card.code);
  assert.equal(pass.storeCard.secondaryFields[0].value, "Jörg");
  assert.equal(pass.passTypeIdentifier, "pass.at.example.test");
  assert.equal(pass.teamIdentifier, "ABC1234567");
  const manifest = JSON.parse(Buffer.from(files["manifest.json"]).toString());
  for (const name of ["pass.json", "icon.png", "icon@2x.png", "icon@3x.png"]) {
    assert.equal(manifest[name], createHash("sha1").update(files[name]).digest("hex"));
  }
  for (const name of ["signature", "manifest.json"]) writeFileSync(join(cwd, name), files[name]);
  assert.deepEqual(openssl("smime", "-verify", "-binary", "-inform", "DER", "-in", "signature",
    "-content", "manifest.json", "-CAfile", "ca.pem"), Buffer.from(files["manifest.json"]));
});
