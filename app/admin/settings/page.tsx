"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  assertMenuPdfSize,
  MENU_PDF_FOLDER,
  parseUploadResponse
} from "@/lib/menu-pdf-upload";
import { safeHttpsUrl } from "@/lib/support-links";

type Setting = {
  id: number;
  setting_key: string;
  setting_value: string | null;
  setting_type: string | null;
  description: string | null;
};

type SignPayload = {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
};

async function readJsonOrThrow(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  try {
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(text.trim().slice(0, 120) || `HTTP ${res.status}`);
  }
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "danger"; text: string } | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [savingChristmas, setSavingChristmas] = useState(false);
  const [savingSupport, setSavingSupport] = useState(false);
  const [supportQr, setSupportQr] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/settings");
    const data = await res.json();
    setSettings(data.data ?? []);
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        setting_key: form.get("setting_key"),
        setting_value: form.get("setting_value"),
        setting_type: form.get("setting_type"),
        description: form.get("description")
      })
    });
    const data = await res.json();
    if (!data.success) {
      setMessage({ type: "danger", text: data.error ?? "Failed to save setting." });
      return;
    }
    formElement.reset();
    setMessage({ type: "success", text: "Setting saved." });
    load();
  }

  async function saveSetting(
    setting_key: string,
    setting_value: string,
    description: string,
    setting_type = "text"
  ) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        setting_key,
        setting_value,
        setting_type,
        description
      })
    });
    return res.json();
  }

  const menuPdfUrl =
    settings.find((setting) => setting.setting_key === "menu_pdf_url")?.setting_value ?? "";
  const menuPdfPublicId =
    settings.find((setting) => setting.setting_key === "menu_pdf_public_id")?.setting_value ?? "";

  const christmasMode =
    settings.find((setting) => setting.setting_key === "christmas_mode")?.setting_value === "true";

  async function onToggleChristmas(enabled: boolean) {
    setSavingChristmas(true);
    setMessage(null);
    try {
      const result = await saveSetting(
        "christmas_mode",
        enabled ? "true" : "false",
        "Show Christmas decorations (snow, lights, Santa hat) on the public site",
        "boolean"
      );
      if (!result.success) {
        setMessage({ type: "danger", text: result.error ?? "Failed to save Christmas mode." });
        return;
      }
      setMessage({ type: "success", text: `Christmas mode ${enabled ? "enabled" : "disabled"}.` });
      await load();
    } catch (error) {
      setMessage({ type: "danger", text: `Failed to save Christmas mode: ${(error as Error).message}` });
    } finally {
      setSavingChristmas(false);
    }
  }

  const supportUrl =
    settings.find((setting) => setting.setting_key === "support_url")?.setting_value ?? "";
  const supportMonthlyUrl =
    settings.find((setting) => setting.setting_key === "support_monthly_url")?.setting_value ?? "";

  useEffect(() => {
    const url = safeHttpsUrl(supportUrl);
    if (!url) {
      setSupportQr("");
      return;
    }
    QRCode.toDataURL(url, { width: 1024, margin: 2 })
      .then(setSupportQr)
      .catch(() => setSupportQr(""));
  }, [supportUrl]);

  async function onSaveSupport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const url = String(form.get("support_url") ?? "").trim();
    const monthlyUrl = String(form.get("support_monthly_url") ?? "").trim();
    if ((url && !safeHttpsUrl(url)) || (monthlyUrl && !safeHttpsUrl(monthlyUrl))) {
      setMessage({ type: "danger", text: "Support links must start with https://" });
      return;
    }
    setSavingSupport(true);
    setMessage(null);
    try {
      const [urlSave, monthlySave] = await Promise.all([
        saveSetting("support_url", url, "Ko-fi page for one-off support/donations (empty hides the buttons)"),
        saveSetting("support_monthly_url", monthlyUrl, "Ko-fi memberships page for monthly cat sponsors")
      ]);
      if (!urlSave.success || !monthlySave.success) {
        setMessage({ type: "danger", text: urlSave.error ?? monthlySave.error ?? "Failed to save support links." });
        return;
      }
      setMessage({ type: "success", text: "Support links saved." });
      await load();
    } catch (error) {
      setMessage({ type: "danger", text: `Failed to save support links: ${(error as Error).message}` });
    } finally {
      setSavingSupport(false);
    }
  }

  async function onUploadMenuPdf(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("menu_pdf_file");
    if (!(file instanceof File)) {
      setMessage({ type: "danger", text: "Please choose a PDF file to upload." });
      return;
    }

    setUploadingPdf(true);
    setMessage(null);
    try {
      assertMenuPdfSize(file.size);

      const signRes = await fetch("/api/admin/upload/sign", { method: "POST" });
      const signBody = await readJsonOrThrow(signRes);
      if (!signRes.ok || !signBody.success) {
        throw new Error(String(signBody.error ?? "Failed to prepare PDF upload."));
      }
      const sign = signBody.data as SignPayload;
      if (!sign?.cloud_name || !sign?.api_key || !sign?.signature || !sign?.timestamp) {
        throw new Error("Failed to prepare PDF upload.");
      }

      const uploadForm = new FormData();
      uploadForm.set("file", file);
      uploadForm.set("api_key", sign.api_key);
      uploadForm.set("timestamp", String(sign.timestamp));
      uploadForm.set("signature", sign.signature);
      uploadForm.set("folder", sign.folder || MENU_PDF_FOLDER);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloud_name}/raw/upload`,
        { method: "POST", body: uploadForm }
      );
      const { url: newUrl, public_id: newPublicId } = await parseUploadResponse(uploadRes);

      const [urlSave, publicIdSave] = await Promise.all([
        saveSetting("menu_pdf_url", newUrl, "Cloudinary URL for the current downloadable menu PDF"),
        saveSetting("menu_pdf_public_id", newPublicId, "Cloudinary public ID for current menu PDF")
      ]);
      if (!urlSave.success || !publicIdSave.success) {
        setMessage({ type: "danger", text: "PDF uploaded but failed to save settings." });
        return;
      }

      if (menuPdfPublicId && menuPdfPublicId !== newPublicId) {
        await fetch("/api/admin/upload/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ public_id: menuPdfPublicId })
        }).catch(() => undefined);
      }

      form.reset();
      setMessage({ type: "success", text: "Menu PDF replaced successfully." });
      load();
    } catch (error) {
      setMessage({
        type: "danger",
        text: `Failed to upload menu PDF: ${(error as Error).message}`
      });
    } finally {
      setUploadingPdf(false);
    }
  }

  return (
    <>
      <div className="admin-page-header">
        <h2>Settings</h2>
      </div>

      <div className="admin-card">
        <h3 style={{ margin: "0 0 0.5rem" }}>Admin Panel</h3>
        <p style={{ margin: 0, fontSize: "0.9rem", color: "#6c757d" }}>
          Login uses environment variables <code>ADMIN_USER</code> and <code>ADMIN_PASSWORD</code>. To change the password, update these in your environment (e.g. <code>.env</code>) and redeploy.
        </p>
      </div>

      <div className="admin-card">
        <h3 style={{ margin: "0 0 0.5rem" }}>Seasonal decorations</h3>
        <p style={{ marginTop: 0, fontSize: "0.9rem", color: "#6c757d" }}>
          Adds falling snow, twinkling lights on the header and a Santa hat on the logo across the public site.
        </p>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={christmasMode}
            disabled={savingChristmas}
            onChange={(e) => onToggleChristmas(e.target.checked)}
          />
          <span>{savingChristmas ? "Saving..." : "Christmas mode"}</span>
        </label>
      </div>

      <div className="admin-card">
        <h3 style={{ margin: "0 0 0.5rem" }}>Support &amp; Donations</h3>
        <p style={{ marginTop: 0, fontSize: "0.9rem", color: "#6c757d" }}>
          The &quot;Support &amp; Donate&quot; buttons in the header, story, footer and adoption page scroll to the Support section on the homepage, which embeds your Ko-fi panel. Use your Ko-fi page link (https://ko-fi.com/yourpage) so the panel can be shown. Leave the first field empty to hide the section and buttons.
        </p>
        <form onSubmit={onSaveSupport} key={`${supportUrl}|${supportMonthlyUrl}`}>
          <div className="admin-form-group">
            <label>One-off support link</label>
            <input name="support_url" type="url" placeholder="https://ko-fi.com/yourpage" defaultValue={supportUrl} />
          </div>
          <div className="admin-form-group">
            <label>Monthly sponsor link (optional)</label>
            <input name="support_monthly_url" type="url" placeholder="https://ko-fi.com/yourpage/tiers" defaultValue={supportMonthlyUrl} />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={savingSupport}>
            {savingSupport ? "Saving..." : "Save support links"}
          </button>
        </form>
        {supportQr && (
          <div style={{ marginTop: "1rem" }}>
            <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "#6c757d" }}>
              QR code for table cards, receipts and the menu PDF:
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={supportQr} alt="QR code for the support link" width={160} height={160} style={{ display: "block", marginBottom: 8 }} />
            <a href={supportQr} download="dashouse-support-qr.png" className="admin-btn admin-btn-primary">
              Download PNG
            </a>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h3 style={{ margin: "0 0 1rem" }}>Add or update setting</h3>
        <form onSubmit={onSave}>
          <div className="admin-form-group">
            <label>Key *</label>
            <input name="setting_key" placeholder="setting_key" required />
          </div>
          <div className="admin-form-group">
            <label>Value</label>
            <input name="setting_value" placeholder="setting_value" />
          </div>
          <div className="admin-form-group">
            <label>Type</label>
            <input name="setting_type" placeholder="text or boolean" defaultValue="text" />
          </div>
          <div className="admin-form-group">
            <label>Description</label>
            <textarea name="description" placeholder="description" rows={2} />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary">Save setting</button>
        </form>
      </div>

      <div className="admin-card">
        <h3 style={{ margin: "0 0 0.75rem" }}>Menu PDF</h3>
        <p style={{ marginTop: 0, fontSize: "0.9rem", color: "#6c757d" }}>
          Upload a new PDF to replace the current downloadable menu.
        </p>
        {menuPdfUrl ? (
          <p style={{ marginTop: 0 }}>
            Current file:{" "}
            <a href={menuPdfUrl} target="_blank" rel="noopener noreferrer">
              Open current menu PDF
            </a>
          </p>
        ) : (
          <p style={{ marginTop: 0, color: "#6c757d" }}>No uploaded menu PDF yet.</p>
        )}
        <form onSubmit={onUploadMenuPdf}>
          <div className="admin-form-group">
            <label>PDF file *</label>
            <input name="menu_pdf_file" type="file" accept="application/pdf" required />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={uploadingPdf}>
            {uploadingPdf ? "Uploading..." : "Upload and Replace Menu PDF"}
          </button>
        </form>
      </div>

      {message && (
        <div className={`admin-alert admin-alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="admin-card">
        <h3 style={{ margin: "0 0 1rem" }}>Current settings</h3>
        {settings.length === 0 ? (
          <p style={{ margin: 0, color: "#6c757d" }}>No settings yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {settings.map((setting) => (
              <div key={setting.id}>
                <strong>{setting.setting_key}</strong>: {setting.setting_value ?? ""}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
