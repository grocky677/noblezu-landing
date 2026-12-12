import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { SITE } from "../site";
import { useDialog } from "../useDialog";

const TRADES = [
  "HVAC",
  "Auto body and detailing",
  "Plumbing",
  "Appliance repair",
  "Roofing",
  "Electrical",
  "Another service brand",
];

type Props = {
  open: boolean;
  onClose: () => void;
};

type Fields = {
  name: string;
  business: string;
  trade: string;
  email: string;
  phone: string;
  note: string;
};

const EMPTY: Fields = { name: "", business: "", trade: "HVAC", email: "", phone: "", note: "" };

function mailtoHref(fields: Fields) {
  const subject = encodeURIComponent("Private demo request — Noblezu");
  const body = encodeURIComponent(
    [
      `Name: ${fields.name}`,
      `Business: ${fields.business}`,
      `Trade: ${fields.trade}`,
      `Email: ${fields.email}`,
      `Phone: ${fields.phone || "—"}`,
      "",
      fields.note || "Please share a private demo of the visual intake, quoting agent, and lead messenger.",
    ].join("\n"),
  );
  return `mailto:${SITE.email}?subject=${subject}&body=${body}`;
}

export function DemoModal({ open, onClose }: Props) {
  const close = useCallback(() => onClose(), [onClose]);
  const ref = useDialog(open, close);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [confirmed, setConfirmed] = useState(false);

  if (!open) return null;

  const update = (key: keyof Fields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Partial<Record<keyof Fields, string>> = {};
    if (fields.name.trim().length < 2) next.name = "Add your name.";
    if (fields.business.trim().length < 2) next.business = "Add the business name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = "Add a valid email.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const key = (["name", "business", "email"] as const).find((field) => next[field]);
      if (key) ref.current?.querySelector<HTMLElement>(`[name="${key}"]`)?.focus();
      return;
    }
    setConfirmed(true);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="presentation">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-dialog-title"
        tabIndex={-1}
        className="max-h-[92svh] w-full max-w-lg overflow-auto rounded-3xl border border-[#C6A15B]/50 bg-[#0D0D12] p-5 shadow-gold outline-none sm:p-7"
        data-testid="demo-modal"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Noblezu</p>
            <h2 id="demo-dialog-title" className="mt-2 font-serif text-3xl text-[#F6F1E8]">
              {confirmed ? "Your private demo request is confirmed." : "Request a private demo."}
            </h2>
          </div>
          <button type="button" className="ghost-button px-3" onClick={close}>
            Close
          </button>
        </div>

        {confirmed ? (
          <div className="mt-5">
            <p className="text-sm leading-relaxed text-[#C8BBA8]">
              Send the note from your own inbox. This page does not keep a copy on a server. A concierge follows up at the email you listed.
            </p>
            <dl className="mt-4 space-y-1 text-sm text-[#F6F1E8]">
              <div className="flex justify-between gap-4"><dt className="text-[#C8BBA8]">Name</dt><dd>{fields.name}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#C8BBA8]">Business</dt><dd>{fields.business}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#C8BBA8]">Trade</dt><dd>{fields.trade}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#C8BBA8]">Email</dt><dd>{fields.email}</dd></div>
            </dl>
            <a className="gold-button mt-6 w-full" href={mailtoHref(fields)}>
              Email this request
            </a>
          </div>
        ) : (
          <form className="mt-5 grid gap-3" action={`mailto:${SITE.email}`} method="post" encType="text/plain" onSubmit={submit} noValidate>
            <Field label="Name" error={errors.name}>
              <input className="field" name="name" autoComplete="name" value={fields.name} onChange={(event) => update("name", event.target.value)} required />
            </Field>
            <Field label="Business" error={errors.business}>
              <input className="field" name="business" autoComplete="organization" value={fields.business} onChange={(event) => update("business", event.target.value)} required />
            </Field>
            <Field label="Trade">
              <select className="field" name="trade" value={fields.trade} onChange={(event) => update("trade", event.target.value)}>
                {TRADES.map((trade) => (
                  <option key={trade}>{trade}</option>
                ))}
              </select>
            </Field>
            <Field label="Email" error={errors.email}>
              <input className="field" name="email" type="email" autoComplete="email" value={fields.email} onChange={(event) => update("email", event.target.value)} required />
            </Field>
            <Field label="Phone, if you want a call">
              <input className="field" name="phone" type="tel" autoComplete="tel" value={fields.phone} onChange={(event) => update("phone", event.target.value)} />
            </Field>
            <Field label="What should we look at?">
              <textarea className="field min-h-24" name="note" value={fields.note} onChange={(event) => update("note", event.target.value)} maxLength={600} />
            </Field>
            <button type="submit" className="gold-button mt-2">
              Confirm request
            </button>
            <p className="text-xs leading-relaxed text-[#C8BBA8]">
              Confirming prepares the note. It is sent only when you email it. We do not store the form on this website.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-sm text-[#F6F1E8]">
      <span>{label}</span>
      {children}
      {error ? <span className="text-xs text-[#F5E2B8]">{error}</span> : null}
    </label>
  );
}
