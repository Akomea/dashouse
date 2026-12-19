import { createHash, createPrivateKey, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";
// @ts-expect-error node-forge ships without TypeScript declarations.
import forge from "node-forge";
import { formatVoucherAmount, type Voucher } from "./vouchers.ts";

export function walletSigner() {
  const { WALLET_CERT_BASE64, WALLET_KEY_BASE64, WALLET_WWDR_BASE64 } = process.env;
  if (!WALLET_CERT_BASE64 || !WALLET_KEY_BASE64 || !WALLET_WWDR_BASE64) return null;
  try {
    const cert = new X509Certificate(Buffer.from(WALLET_CERT_BASE64, "base64"));
    const issuer = new X509Certificate(Buffer.from(WALLET_WWDR_BASE64, "base64"));
    const key = createPrivateKey(Buffer.from(WALLET_KEY_BASE64, "base64"));
    const passTypeIdentifier = cert.subject.match(/^UID=(pass\.[\w.-]+)$/m)?.[1];
    const teamIdentifier = cert.subject.match(/^OU=([A-Z0-9]+)$/m)?.[1];
    if (!passTypeIdentifier || !teamIdentifier || key.asymmetricKeyType !== "rsa" ||
        !cert.checkPrivateKey(key) || !cert.verify(issuer.publicKey) ||
        [cert, issuer].some(c => Date.parse(c.validFrom) > Date.now() || Date.parse(c.validTo) <= Date.now())) {
      throw new Error();
    }
    return { cert, issuer, key, passTypeIdentifier, teamIdentifier };
  } catch {
    console.error("Check Apple Wallet certificate, intermediate and signing key");
    return null;
  }
}

type Card = Pick<Voucher, "id" | "status" | "delivery" | "expires_at" | "code" | "locale" | "amount_cents" | "recipient_name">;

export function canSaveVoucher(v: Card, recipient: boolean) {
  return v.status === "active" && !!v.code && (recipient || v.delivery === "self") &&
    (!v.expires_at || new Date(v.expires_at).getTime() > Date.now());
}

export function voucherPass(v: Card, signer: NonNullable<ReturnType<typeof walletSigner>>) {
  const de = v.locale !== "en";
  const title = de ? "Geschenkgutschein" : "Gift voucher";
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: signer.passTypeIdentifier,
    teamIdentifier: signer.teamIdentifier,
    serialNumber: String(v.id),
    organizationName: "Das House",
    description: "Das House · " + title,
    logoText: "Das House",
    backgroundColor: "rgb(26, 74, 66)",
    foregroundColor: "rgb(255, 249, 231)",
    labelColor: "rgb(239, 204, 148)",
    expirationDate: v.expires_at ? new Date(v.expires_at).toISOString() : undefined,
    storeCard: {
      primaryFields: [{ key: "amount", label: title, value: formatVoucherAmount(v.amount_cents, v.locale) }],
      secondaryFields: v.recipient_name ? [{ key: "name", label: de ? "Für" : "For", value: v.recipient_name }] : [],
      backFields: [
        { key: "code", label: de ? "Gutscheincode" : "Voucher code", value: v.code },
        { key: "terms", label: de ? "Einlösen" : "Redemption", value: de
          ? "Zeig den Code bei Das House, Gumpendorfer Straße 51, 1060 Wien. Einmal einlösbar. Keine Barablöse."
          : "Show this code at Das House, Gumpendorfer Straße 51, 1060 Vienna. Single use. No cash value." },
      ],
    },
    barcodes: [{ format: "PKBarcodeFormatQR", message: v.code, messageEncoding: "iso-8859-1", altText: v.code }],
  };
  const files: Record<string, Buffer> = { "pass.json": Buffer.from(JSON.stringify(pass)) };
  for (const name of ["icon.png", "icon@2x.png", "icon@3x.png"]) {
    files[name] = readFileSync(join(process.cwd(), "lib/voucher-assets", name));
  }
  // PassKit requires SHA-1 file hashes. Sign the complete manifest with SHA-256.
  const manifest = Object.fromEntries(Object.entries(files).map(([name, data]) =>
    [name, createHash("sha1").update(data).digest("hex")]));
  files["manifest.json"] = Buffer.from(JSON.stringify(manifest));
  const signed = forge.pkcs7.createSignedData();
  signed.content = forge.util.createBuffer(files["manifest.json"].toString("binary"));
  signed.addCertificate(signer.cert.toString());
  signed.addCertificate(signer.issuer.toString());
  const { oids } = forge.pki;
  signed.addSigner({
    key: signer.key.export({ type: "pkcs1", format: "pem" }),
    certificate: signer.cert.toString(),
    digestAlgorithm: oids.sha256,
    authenticatedAttributes: [
      { type: oids.contentType, value: oids.data },
      { type: oids.messageDigest },
      { type: oids.signingTime, value: new Date() },
    ],
  });
  signed.sign({ detached: true });
  files.signature = Buffer.from(forge.asn1.toDer(signed.toAsn1()).getBytes(), "binary");
  return zipSync(files);
}
