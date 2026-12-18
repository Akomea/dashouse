"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";

type Application = {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  locale: string;
  status: string;
  created_at: string;
  payload: Record<string, unknown>;
};

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "reviewed", label: "Reviewed" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
] as const;

const VALUE_LABELS: Record<string, string> = {
  yes: "Yes",
  no: "No",
  na: "Not applicable",
  pending: "Not yet — will get permission",
  apartment: "Apartment",
  house: "House",
  fullTime: "Full-time",
  partTime: "Part-time",
  selfEmployed: "Self-employed",
  student: "Student",
  vocationalTraining: "In vocational training",
  notEmployed: "Not employed",
  lessThan4: "Less than 4 hours",
  hours4to6: "4–6 hours",
  hours6to8: "6–8 hours",
  moreThan8: "More than 8 hours",
};

function str(payload: Record<string, unknown>, key: string) {
  const value = payload[key];
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const raw = String(value);
  return VALUE_LABELS[raw] ?? raw;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="adopt-review-field">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="adopt-review-section">
      <h6>{title}</h6>
      <dl className="adopt-review-grid">{children}</dl>
    </section>
  );
}

export default function AdminAdoptionsPage() {
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Application | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = () => {
    setLoading(true);
    fetch("/api/adoption-applications")
      .then((r) => r.json())
      .then((d) => {
        if (d.success === false) {
          setError(d.error || "Failed to load");
          setItems([]);
          return;
        }
        setItems(d.data ?? []);
        setError("");
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    const next = { all: items.length, new: 0, reviewed: 0, accepted: 0, declined: 0 };
    for (const item of items) {
      if (item.status in next) {
        next[item.status as keyof typeof next] += 1;
      }
    }
    return next;
  }, [items]);

  const setStatus = async (id: number, status: string) => {
    const res = await fetch("/api/adoption-applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      setError(data.error || "Update failed");
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    if (selected?.id === id) {
      setSelected((prev) => (prev ? { ...prev, status } : prev));
    }
  };

  const p = selected?.payload ?? {};

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Adoption Applications</h2>
          <p className="text-muted mb-0">Review submissions from the public adoption form</p>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="adopt-filter-bar">
        {[
          ["all", "All"],
          ["new", "New"],
          ["reviewed", "Reviewed"],
          ["accepted", "Accepted"],
          ["declined", "Declined"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`adopt-filter-btn${filter === value ? " is-active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {label}
            <span>{counts[value as keyof typeof counts] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? <p>Loading…</p> : null}
      {!loading && filtered.length === 0 ? <p>No applications in this view.</p> : null}

      {!loading && filtered.length > 0 ? (
        <div className="adopt-app-list">
          {filtered.map((item) => (
            <article key={item.id} className={`adopt-app-card status-${item.status}`}>
              <div className="adopt-app-card-main">
                <div className="adopt-app-card-top">
                  <h3>{item.full_name}</h3>
                  <span className={`adopt-status-badge status-${item.status}`}>{item.status}</span>
                </div>
                <p className="adopt-app-meta">
                  #{item.id} · {new Date(item.created_at).toLocaleString()} ·{" "}
                  {(item.locale || "de").toUpperCase()}
                </p>
                <p className="adopt-app-contact">
                  <a href={`mailto:${item.email}`}>{item.email}</a>
                  <span aria-hidden="true"> · </span>
                  <a href={`tel:${item.phone}`}>{item.phone}</a>
                </p>
                {typeof item.payload.whichCats === "string" && item.payload.whichCats.trim() ? (
                  <p className="adopt-app-interest">
                    Interested in: <strong>{item.payload.whichCats}</strong>
                  </p>
                ) : null}
              </div>
              <div className="adopt-app-card-actions">
                <select
                  className="form-select form-select-sm"
                  value={item.status}
                  onChange={(e) => setStatus(item.id, e.target.value)}
                  aria-label={`Status for ${item.full_name}`}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn btn-sm btn-dark" onClick={() => setSelected(item)}>
                  Review
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {selected ? (
        <div
          className="modal d-block adopt-review-overlay"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <div
            className="modal-dialog modal-xl modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adopt-review-title"
          >
            <div className="modal-content adopt-review-modal">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title" id="adopt-review-title">
                    {selected.full_name}
                  </h5>
                  <p className="adopt-review-subtitle mb-0">
                    Application #{selected.id} · submitted{" "}
                    {new Date(selected.created_at).toLocaleString()} ·{" "}
                    {(selected.locale || "de").toUpperCase()}
                  </p>
                </div>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setSelected(null)} />
              </div>

              <div className="modal-body">
                <div className="adopt-review-toolbar">
                  <span className={`adopt-status-badge status-${selected.status}`}>{selected.status}</span>
                  <select
                    className="form-select form-select-sm"
                    style={{ maxWidth: 180 }}
                    value={selected.status}
                    onChange={(e) => setStatus(selected.id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <a className="btn btn-sm btn-outline-dark" href={`mailto:${selected.email}`}>
                    Email applicant
                  </a>
                  <a className="btn btn-sm btn-outline-dark" href={`tel:${selected.phone}`}>
                    Call
                  </a>
                </div>

                <Section title="1. Personal information">
                  <Field label="Full name">{str(p, "fullName")}</Field>
                  <Field label="Date of birth">{str(p, "dateOfBirth")}</Field>
                  <Field label="Phone">
                    <a href={`tel:${String(p.phone ?? "")}`}>{str(p, "phone")}</a>
                  </Field>
                  <Field label="Email">
                    <a href={`mailto:${String(p.email ?? "")}`}>{str(p, "email")}</a>
                  </Field>
                  <Field label="Address">{str(p, "address")}</Field>
                  <Field label="City, postal code">{str(p, "cityPostal")}</Field>
                </Section>

                <Section title="2. Household">
                  <Field label="People in household">{str(p, "householdSize")}</Field>
                  <Field label="Children">{str(p, "children")}</Field>
                  {str(p, "children") === "Yes" ? (
                    <Field label="Children’s ages">{str(p, "childrenAges")}</Field>
                  ) : null}
                  <Field label="Other animals">{str(p, "otherAnimals")}</Field>
                  {str(p, "otherAnimals") === "Yes" ? (
                    <Field label="Which / how many">{str(p, "otherAnimalsDetail")}</Field>
                  ) : null}
                </Section>

                <Section title="3. Living situation">
                  <Field label="Home type">{str(p, "homeType")}</Field>
                  <Field label="Living space">{str(p, "livingSpace")} m²</Field>
                  <Field label="Balcony / terrace">{str(p, "balcony")}</Field>
                  {Boolean(p.secured) && <Field label="Secured (cat net)">{str(p, "secured")}</Field>}
                  <Field label="Renting">{str(p, "renting")}</Field>
                  {str(p, "renting") === "Yes" ? (
                    <Field label="Landlord permission">{str(p, "landlordPermission")}</Field>
                  ) : null}
                </Section>

                <Section title="4. Employment and daily life">
                  <Field label="Employment status">{str(p, "employmentStatus")}</Field>
                  <Field label="Profession">{str(p, "profession")}</Field>
                  <Field label="Hours away from home">{str(p, "hoursAway")}</Field>
                </Section>

                <Section title="5. Experience">
                  <Field label="Had cats before">{str(p, "hadCats")}</Field>
                  {str(p, "hadCats") === "Yes" ? (
                    <Field label="What happened">{str(p, "hadCatsDetail")}</Field>
                  ) : null}
                  <Field label="Special-needs experience">{str(p, "specialNeeds")}</Field>
                </Section>

                <Section title="6. Motivation">
                  <Field label="Why adopt?">{str(p, "whyAdopt")}</Field>
                  <Field label="Cat(s) of interest">{str(p, "whichCats")}</Field>
                </Section>

                <Section title="7. Additional information">
                  <Field label="Anything else">{str(p, "anythingElse")}</Field>
                  <Field label="Consent given">{str(p, "consent")}</Field>
                  {Boolean(p.placeDate) && <Field label="Place, date">{str(p, "placeDate")}</Field>}
                  {Boolean(p.signature) && <Field label="Signature">{str(p, "signature")}</Field>}
                </Section>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
