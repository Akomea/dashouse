"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/language-context";
import { formatVoucherAmount, type VoucherStatus } from "@/lib/vouchers";

type VoucherView = {
  status: VoucherStatus;
  code?: string;
  amount_cents?: number;
  recipient_name?: string;
  message?: string;
};

const POLL_MS = 2000;
const MAX_POLLS = 15;

function VoucherSuccess() {
  const { locale, t } = useLanguage();
  const v = t.voucher;
  const sessionId = useSearchParams().get("session_id") ?? "";
  const [voucher, setVoucher] = useState<VoucherView | null>(null);
  const [failed, setFailed] = useState(false);
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = async (attempt: number) => {
      const res = await fetch(`/api/vouchers/session?session_id=${encodeURIComponent(sessionId)}`, { cache: "no-store" }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (cancelled) return;
      if (!res?.ok || !data?.data) {
        setFailed(true);
        return;
      }
      setVoucher(data.data);
      if (data.data.status === "pending") {
        if (attempt < MAX_POLLS) timer = setTimeout(() => load(attempt + 1), POLL_MS);
        else setFailed(true);
      }
    };
    load(1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!voucher?.code) return;
    QRCode.toDataURL(voucher.code, { margin: 0, width: 240, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, [voucher?.code]);

  const ready = voucher && voucher.status !== "pending" && voucher.code;

  return (
    <div className="gift-shop-page voucher-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="gift-shop-header">
            <div className="container">
              <h1>{v.successTitle}</h1>
              {ready && <p>{v.successIntro}</p>}
            </div>
          </div>
          <div className="shop-body">
            <div className="container text-center" style={{ maxWidth: 720 }}>
              {failed && !ready ? (
                <p className="alert alert-warning">{v.notFound}</p>
              ) : !ready ? (
                <p className="py-5 text-muted">{v.pendingBody}</p>
              ) : (
                <>
                  {voucher.status === "redeemed" && <p className="alert alert-info">{v.redeemedNote}</p>}
                  {voucher.status === "cancelled" && <p className="alert alert-warning">{v.cancelledNote}</p>}
                  <div className="voucher-card">
                    <div className="voucher-preview-brand">Das House</div>
                    <div className="voucher-preview-title">{v.cardTitle}</div>
                    <div className="voucher-preview-amount">{formatVoucherAmount(voucher.amount_cents ?? 0, locale)}</div>
                    {voucher.recipient_name && <div className="voucher-preview-for">{v.cardFor} {voucher.recipient_name}</div>}
                    {voucher.message && <p className="voucher-preview-message">“{voucher.message}”</p>}
                    <div className="mt-4 small text-uppercase" style={{ letterSpacing: "0.15em", opacity: 0.8 }}>{v.cardCode}</div>
                    <div className="voucher-card-code">{voucher.code}</div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {qr && <img className="voucher-card-qr" src={qr} alt={voucher.code} />}
                    <p className="voucher-card-small">
                      {v.cardRedeem}
                      <br />
                      {v.cardOneTime}
                    </p>
                  </div>
                  <div className="d-flex flex-wrap justify-content-center gap-2 mt-4">
                    <button type="button" className="btn gift-add-btn voucher-buy" style={{ width: "auto" }} onClick={() => window.print()}>
                      <i className="icon-print" aria-hidden="true" /> {v.print}
                    </button>
                    <Link href="/" className="btn btn-outline-secondary" style={{ padding: "14px 22px" }}>{v.backHome}</Link>
                  </div>
                  <p className="small text-muted mt-3">{v.emailNote}</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function VoucherSuccessPage() {
  return (
    <Suspense fallback={null}>
      <VoucherSuccess />
    </Suspense>
  );
}
