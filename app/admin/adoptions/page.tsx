"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

type Summary = {
  id: string;
  status_since: string | null;
  contacted_at: string | null;
  reminder_due_at: string | null;
  cat: string | null;
  status: string;
  created_at: string;
  full_name: string;
};

type Application = Omit<Summary, "cat"> & {
  archived_at: string | null;
  email: string;
  phone: string;
  locale: string;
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

const endpoint = "/api/adoption-applications";

function date(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "—";
}

function elapsed(value: string | null, now: number) {
  if (!value) return "—";
  const hours = Math.floor((now - Date.parse(value)) / 3600000);
  return hours < 1 ? "<1h" : hours < 24 ? hours + "h" : Math.floor(hours / 24) + "d";
}

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...init });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error || "Request failed");
  return result;
}

export default function AdminAdoptionsPage() {
  const [items, setItems] = useState<Summary[]>([]);
  const [selected, setSelected] = useState<Application | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [filters, setFilters] = useState({ view: "active", q: "", cat: "", status: "", offset: 0 });
  const { view, q, cat, status, offset } = filters;
  const archived = view === "archived";
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, refresh] = useState(0);
  const [now, setNow] = useState(Date.now);
  const dialog = useRef<HTMLDialogElement>(null);

  function filter(changes: Partial<typeof filters>) {
    setChecked([]);
    setError("");
    setNotice("");
    setLoading(true);
    setFilters((prev) => ({ ...prev, offset: 0, ...changes }));
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ view, q, cat, status, offset: String(offset) });
    const timer = setTimeout(async () => {
      try {
        const result = await request(endpoint + "?" + params, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!result.data.length && offset > 0) {
          setFilters((prev) => ({ ...prev, offset: Math.max(0, offset - 50) }));
          return;
        }
        setItems(result.data);
        setMore(result.more);
      } catch (e) {
        if (!controller.signal.aborted) {
          setError((e as Error).message);
          setItems([]);
          setMore(false);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, revision]);

  async function openApplication(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request(endpoint + "?id=" + encodeURIComponent(id));
      setSelected(result.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (id) void openApplication(id);
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  function close() {
    if (busy) return;
    setSelected(null);
    setError("");
    if (location.search) history.replaceState(history.state, "", location.pathname);
  }

  async function update(action: "archive" | "restore" | "status" | "contact", nextStatus?: string) {
    const ids = selected ? [selected.id] : checked;
    if (
      action === "archive" &&
      ids.length > 1 &&
      !confirm("Archive " + ids.length + " selected applications?")
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "archive" ? { action, ids } : { action, id: ids[0], status: nextStatus },
        ),
      });
      setChecked([]);
      setLoading(true);
      refresh((n) => n + 1);
      setNow(Date.now());
      if (action === "archive" || action === "restore") {
        close();
        setNotice(
          action === "restore"
            ? "Restored to Active. Reminders remain off until the status changes."
            : "Archived " + result.data.length + " application" + (result.data.length === 1 ? "." : "s."),
        );
      } else {
        const detail = await request(endpoint + "?id=" + ids[0]);
        setSelected(detail.data);
        setNotice(action === "contact" ? "Contact recorded." : "Status updated.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const p = selected?.payload ?? {};
  const feedback = error ? (
    <div role="alert" className="alert alert-danger">
      {error}
    </div>
  ) : notice ? (
    <div role="status" className="alert alert-success">
      {notice}
    </div>
  ) : null;
  return (
    <>
      <div className="admin-page-header">
        <h2>Adoption Applications</h2>
        <div className="admin-actions">
          {["active", "archived"].map((key) => (
            <button
              key={key}
              aria-pressed={view === key}
              className={"adopt-filter-btn" + (view === key ? " is-active" : "")}
              onClick={() => filter({ view: key })}
            >
              {key === "active" ? "Active" : "Archived"}
            </button>
          ))}
        </div>
      </div>
      <div className="adoption-filters">
        <input
          className="form-control"
          type="search"
          aria-label="Search applications"
          placeholder="Search name, email or cat"
          value={q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        <input
          className="form-control"
          type="search"
          aria-label="Filter by cat"
          placeholder="Filter by cat"
          value={cat}
          onChange={(e) => filter({ cat: e.target.value })}
        />
        <select
          className="form-select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => filter({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {!selected && feedback}
      {loading ? (
        <p role="status">Loading applications…</p>
      ) : !items.length ? (
        <p>No matching applications.</p>
      ) : (
        <>
          <div className="adoption-list">
            <div className="adoption-list-top">
              {!archived && (
                <label>
                  <input
                    type="checkbox"
                    checked={checked.length === items.length}
                    ref={(el) => {
                      if (el) el.indeterminate = !!checked.length && checked.length < items.length;
                    }}
                    onChange={(e) => setChecked(e.target.checked ? items.map((i) => i.id) : [])}
                  />{" "}
                  Select this page
                </label>
              )}
              {checked.length > 0 && (
                <button className="btn btn-sm btn-dark" disabled={busy} onClick={() => update("archive")}>
                  Archive selected ({checked.length})
                </button>
              )}
            </div>
            <div className="adoption-grid adoption-heading">
              <span>Applicant</span>
              <span>Cat preference</span>
              <span>Status</span>
              <span>In status</span>
              <span>Last contact</span>
            </div>
            {items.map((item) => (
              <div className="adoption-line" key={item.id}>
                {!archived && (
                  <input
                    aria-label={"Select " + item.full_name}
                    type="checkbox"
                    checked={checked.includes(item.id)}
                    onChange={(e) =>
                      setChecked(
                        e.target.checked ? [...checked, item.id] : checked.filter((id) => id !== item.id),
                      )
                    }
                  />
                )}
                <button className="adoption-grid" disabled={busy} onClick={() => openApplication(item.id)}>
                  <span>
                    <strong>{item.full_name}</strong>
                    <small>
                      #{item.id} · {date(item.created_at)}
                    </small>
                  </span>
                  <span className="adoption-cat" title={item.cat || ""}>
                    {item.cat || "—"}
                  </span>
                  <span>
                    <span className={"adopt-status-badge status-" + item.status}>{item.status}</span>
                    {item.reminder_due_at && Date.parse(item.reminder_due_at) <= now && (
                      <small className="adoption-overdue">Overdue</small>
                    )}
                  </span>
                  <span>
                    <span className="adoption-mobile">In status </span>
                    {elapsed(item.status_since, now)}
                  </span>
                  <span>
                    <span className="adoption-mobile">Last contact </span>
                    {date(item.contacted_at)}
                  </span>
                </button>
              </div>
            ))}
          </div>
          {(more || offset > 0) && (
            <div className="adoption-pages">
              <button
                disabled={!offset}
                className="btn btn-outline-dark"
                onClick={() => filter({ offset: offset - 50 })}
              >
                Previous
              </button>
              <span>Page {offset / 50 + 1}</span>
              <button
                disabled={!more}
                className="btn btn-outline-dark"
                onClick={() => filter({ offset: offset + 50 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <dialog
          ref={dialog}
          className="admin-dialog adoption-details"
          aria-labelledby="adopt-review-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="admin-modal-header">
            <div>
              <h5 className="mb-0" id="adopt-review-title">
                {selected.full_name}
              </h5>
              <p className="adopt-review-subtitle mb-0">
                #{selected.id} · {new Date(selected.created_at).toLocaleString()} ·{" "}
                {(selected.locale || "de").toUpperCase()}
              </p>
            </div>
            <button type="button" className="btn-close" aria-label="Close" disabled={busy} onClick={close} />
          </div>
          <div className="admin-modal-body">
            <div className="adopt-review-toolbar">
              {selected.archived_at ? (
                <>
                  <span>Archived · {selected.status}</span>
                  <button className="btn btn-dark" disabled={busy} onClick={() => update("restore")}>
                    Restore
                  </button>
                </>
              ) : (
                <>
                  <select
                    className="form-select form-select-sm"
                    style={{ maxWidth: 165 }}
                    aria-label="Application status"
                    disabled={busy}
                    value={selected.status}
                    onChange={(e) => update("status", e.target.value)}
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <a className="btn btn-sm btn-outline-dark" href={"mailto:" + selected.email}>
                    Email applicant
                  </a>
                  <a className="btn btn-sm btn-outline-dark" href={"tel:" + selected.phone}>
                    Call
                  </a>
                  <button disabled={busy} className="btn btn-sm btn-dark" onClick={() => update("contact")}>
                    Mark as contacted
                  </button>
                  <button
                    disabled={busy}
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => update("archive")}
                  >
                    Archive
                  </button>
                </>
              )}
            </div>
            <p>
              Last contact · {selected.contacted_at ? new Date(selected.contacted_at).toLocaleString() : "—"}
            </p>
            {feedback}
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
        </dialog>
      )}
    </>
  );
}
