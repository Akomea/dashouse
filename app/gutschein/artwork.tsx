import "./artwork.css";
import type { Design } from "@/lib/vouchers";
import { formatVoucherAmount } from "@/lib/vouchers";
import { useLanguage } from "@/lib/i18n/language-context";

const motifs: Record<Design, string> = {
  classic: "✦",
  playful: "",
  spring: "✿",
  summer: "☀",
  autumn: "❧",
  christmas: "❄",
  valentine: "♥",
  evergreen: "✧",
};

export function Cat({ design }: { design: Design }) {
  return (
    <svg className="dh-cat" viewBox="0 0 240 108" aria-hidden="true">
      <circle cx="120" cy="52" r="47" fill="var(--halo)" />
      <g fill="none" stroke="var(--accent)" strokeWidth="1.4">
        <path d="M18 95H222 M63 95Q37 80 36 45 M52 86Q55 66 49 60 M42 70Q22 64 22 54 M177 95Q203 80 204 45 M188 86Q185 66 191 60 M198 70Q218 64 218 54" />
      </g>
      {design === "playful" ? (
        [32, 184].map((x) => (
          <g key={x} transform={`translate(${x} 16) rotate(-15)`} fill="var(--accent)">
            <ellipse cx="12" cy="14" rx="9" ry="6" />
            {[1, 8, 16, 23].map((n) => (
              <circle key={n} cx={n} cy={n < 4 || n > 19 ? 6 : 0} r="3" />
            ))}
          </g>
        ))
      ) : (
        <g fill="var(--accent)" textAnchor="middle" fontSize="24">
          <text x="57" y="35">
            {motifs[design]}
          </text>
          <text x="182" y="35">
            {motifs[design]}
          </text>
        </g>
      )}
      {design === "playful" && (
        <g transform="translate(55 9) rotate(-15 29 40)" fill="#af503e">
          <path d="M3 56L4 14 22 26Q31 23 38 26L53 13 55 51Q35 82 3 56" />
          <path d="M14 40q4 7 9 0m12 0q5 7 9 0M26 47h6l-3 3z" stroke="white" strokeWidth="2" fill="none" />
        </g>
      )}
      <path
        d="M111 89Q131 62 147 82C183 107 191 52 166 62"
        stroke="currentColor"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
      <path
        fill="currentColor"
        d="M86 94Q87 74 95 63Q78 54 86 18Q90 14 105 30Q116 27 129 30Q144 12 147 18Q154 55 139 63Q151 72 152 94Z"
      />
      <g stroke="#fff7de" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M98 45q5 7 10 0m16 0q5 7 10 0m-22 6h6l-3 3zM115 54q0 6-6 3m6-3q0 6 6 3M97 54l-20 -3m20 7-19 4m56-8 20-3m-20 7 19 4" />
      </g>
      {design === "christmas" && (
        <g transform="rotate(12 129 29)">
          <path fill="#ac3e3e" d="M97 29Q115 -6 152 11L160 29Q144 18 139 31Z" />
          <path d="M96 30L140 31" stroke="white" strokeWidth="8" strokeLinecap="round" />
          <circle cx="160" cy="28" r="6" fill="white" />
        </g>
      )}
      <path fill="var(--accent)" d="M95 65Q116 73 139 65L140 71Q116 79 94 71Z" />
      <circle cx="116" cy="78" r="4" fill="#f5d68a" />
      <g fill="#fffaf1" stroke="currentColor" strokeWidth="2">
        <path d="M65 76Q50 72 56 83Q60 88 67 85M62 74H91Q91 95 77 95Q63 95 62 74Z" />
        <path d="M74 70q-7-6 0-11" fill="none" />
      </g>
    </svg>
  );
}

export function Artwork({
  design,
  amount,
  name,
  sender,
  message,
  code,
  qr,
}: {
  design: Design;
  amount: number;
  name?: string;
  sender?: string;
  message?: string;
  code?: string;
  qr?: string;
}) {
  const {
    locale,
    t: { voucher: v },
  } = useLanguage();
  return (
    <div className={code ? "voucher-card dh-issued" : "dh-preview-ticket"}>
      <div className={`dh-art dh-${design}`}>
        <div className="dh-ticket-main">
          <div className="dh-brand">Das House</div>
          <Cat design={design} />
          <div className="dh-kicker">{v.cardTitle} · Wien</div>

          {name?.trim() && (
            <div className="dh-dedication">
              {v.cardFor} {name.trim()}
            </div>
          )}
          {message && <p>“{message}”</p>}
          {sender?.trim() && (
            <div className="dh-signature">
              {locale === "de" ? "Von" : "From"} {sender.trim()}
            </div>
          )}
          {code && <div className="dh-ticket-code">{code}</div>}
        </div>
        <div className="dh-stub">
          <strong>{amount ? formatVoucherAmount(amount, locale) : "—"}</strong>
        </div>
      </div>
      {code && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img className="voucher-card-qr" src={qr} alt={code} />}
          <small>
            {v.cardRedeem}
            <br />
            {v.cardOneTime}
          </small>
        </>
      )}
    </div>
  );
}
