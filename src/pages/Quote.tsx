import { cloneElement, useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from "react";
import { PopHeading } from "../components/PopHeading";
import {
  HOMEOWNER_TRADES,
  createSubmission,
  formatMoney,
  type HomeownerTrade,
  type Submission,
} from "../liveIntake";
import { useRouter } from "../router";
import "./quote.css";

type Values = {
  name: string;
  phone: string;
  email: string;
  address: string;
  trade: string;
  issue: string;
};

type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = {
  name: "",
  phone: "",
  email: "",
  address: "",
  trade: "",
  issue: "",
};

const FIELD_ORDER: (keyof Values)[] = ["name", "phone", "email", "address", "trade", "issue"];

const TRADE_PARAMS: Record<string, HomeownerTrade> = {
  hvac: "HVAC",
  plumbing: "Plumbing",
  roofing: "Roofing",
  "auto-detailing": "Auto Detailing",
  "home-services": "Home Services",
};

const STEPS = [
  {
    n: "01",
    title: "The job",
    body: "Tell us the trade, the address, and what the equipment is doing.",
  },
  {
    n: "02",
    title: "A quick look",
    body: "Add a photo or a short video if you have one. It is optional.",
  },
  {
    n: "03",
    title: "The free estimate",
    body: "You get an itemized AI Free Estimate on this page, labeled as pending approval.",
  },
  {
    n: "04",
    title: "The owner",
    body: "The estimate is sent to the business owner. Nothing is booked until they approve it.",
  },
];

function tradeFromSearch(search: string) {
  const raw = new URLSearchParams(search).get("trade");
  if (!raw) return "";
  const key = raw.trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (TRADE_PARAMS[key]) return TRADE_PARAMS[key];
  const match = HOMEOWNER_TRADES.find((trade) => trade.toLowerCase() === raw.trim().toLowerCase());
  return match ?? "";
}

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (oneLine(values.name).length < 2) errors.name = "Enter your name.";
  const digits = values.phone.replace(/\D/g, "");
  if (digits.length < 10) errors.phone = "Enter a phone number with at least 10 digits.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (oneLine(values.address).length < 5) errors.address = "Enter the service address.";
  if (!values.trade) errors.trade = "Choose a trade.";
  if (values.issue.trim().length < 8) errors.issue = "Describe the equipment and what it is doing.";
  if (values.issue.length > 800) errors.issue = "Keep the description to 800 characters.";
  return errors;
}

export function Quote() {
  const { search } = useRouter();
  const formId = useId();
  const pristine = useRef(true);
  const [values, setValues] = useState<Values>(() => ({
    ...EMPTY,
    trade: tradeFromSearch(window.location.search),
  }));
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [submission, setSubmission] = useState<Submission | null>(null);

  useEffect(() => {
    if (!pristine.current) return;
    const trade = tradeFromSearch(search);
    if (!trade) return;
    setValues((current) => ({ ...current, trade }));
  }, [search]);

  useEffect(() => {
    if (!submission) return;
    document.getElementById("quote-confirm-title")?.focus();
  }, [submission]);

  const setField = <K extends keyof Values>(key: K, value: Values[K]) => {
    if (key === "trade") pristine.current = false;
    setValues((current) => ({ ...current, [key]: value }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate(values);
    setErrors(next);
    setFormError("");
    const first = FIELD_ORDER.find((key) => next[key]);
    if (first) {
      document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const saved = await createSubmission({ ...values, file });
      setSubmission(saved);
    } catch {
      setFormError("The estimate could not be saved in this browser. Try again without the attachment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="page quote-intake" data-testid="quote-page">
      <div className="band">
        <div className="wrap demo-grid">
          <div className="demo-copy">
            <p className="eyebrow">Free quote</p>
            <PopHeading as="h1" lines={[{ text: "Get a Free" }, { text: "Visual Estimate.", italic: true }]} />
            <p className="lede">
              A homeowner intake for HVAC, plumbing, roofing, auto detailing, and home services. You describe the
              issue, and Jet drafts an itemized free estimate for the business owner to approve.
            </p>
            <ol className="steps">
              {STEPS.map((step) => (
                <li key={step.n}>
                  <span>{step.n}</span>
                  <div>
                    <h2>{step.title}</h2>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="form-card" id="request">
            {submission ? (
              <div className="confirm" data-testid="quote-confirm" role="status">
                <p className="eyebrow">AI Free Estimate</p>
                <h2 id="quote-confirm-title" tabIndex={-1}>
                  {submission.estimate.headline}
                </h2>
                <p className="status-line" data-testid="estimate-status">
                  Sent to the business owner for official review & approval.
                </p>
                <p>
                  This is a Free Estimate pending owner approval. It is not a booked job until the owner sends the
                  official quote.
                </p>
                <dl className="summary">
                  <div>
                    <dt>Homeowner</dt>
                    <dd>{submission.name}</dd>
                  </div>
                  <div>
                    <dt>Trade</dt>
                    <dd>{submission.trade}</dd>
                  </div>
                  <div>
                    <dt>Equipment</dt>
                    <dd>{submission.equipment}</dd>
                  </div>
                  <div>
                    <dt>Address</dt>
                    <dd>{submission.address}</dd>
                  </div>
                </dl>
                <p className="estimate-kicker">{submission.estimate.label}</p>
                <ul className="estimate-lines" data-testid="estimate-lines">
                  {submission.estimate.lines.map((line) => (
                    <li key={line.id}>
                      <span>{line.label}</span>
                      <span>{formatMoney(line.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="estimate-total">
                  <span>Free Estimate total</span>
                  <strong>{formatMoney(submission.estimate.total)}</strong>
                </p>
                <div className="confirm-actions">
                  <a className="text-link" href="/dashboard/">
                    Open the Owner Dashboard
                  </a>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setSubmission(null);
                      setFile(null);
                    }}
                  >
                    Start another estimate
                  </button>
                </div>
                <p className="form-note">Switch over if you are the owner running this test.</p>
              </div>
            ) : (
              <form data-testid="quote-form" noValidate onSubmit={onSubmit}>
                <h2>Get a Free Visual Estimate</h2>
                <p className="form-note">
                  The request stays in this browser and is sent to the owner dashboard on this device. Read the{" "}
                  <a href="/privacy-policy.html">Privacy Policy</a>.
                </p>
                <div className="form-grid">
                  <Field id={`${formId}-name`} label="Your name" error={errors.name}>
                    <input
                      id={`${formId}-name`}
                      name="name"
                      autoComplete="name"
                      value={values.name}
                      maxLength={80}
                      onChange={(event) => setField("name", event.target.value)}
                    />
                  </Field>
                  <Field id={`${formId}-phone`} label="Phone" error={errors.phone}>
                    <input
                      id={`${formId}-phone`}
                      name="tel"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={values.phone}
                      maxLength={32}
                      onChange={(event) => setField("phone", event.target.value)}
                    />
                  </Field>
                  <Field id={`${formId}-email`} label="Email" error={errors.email} wide>
                    <input
                      id={`${formId}-email`}
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      maxLength={120}
                      onChange={(event) => setField("email", event.target.value)}
                    />
                  </Field>
                  <Field id={`${formId}-address`} label="Service address" error={errors.address} wide>
                    <input
                      id={`${formId}-address`}
                      name="street-address"
                      autoComplete="street-address"
                      value={values.address}
                      maxLength={160}
                      onChange={(event) => setField("address", event.target.value)}
                    />
                  </Field>
                  <Field id={`${formId}-trade`} label="Trade" error={errors.trade} wide>
                    <select
                      id={`${formId}-trade`}
                      name="trade"
                      value={values.trade}
                      data-testid="quote-trade"
                      onChange={(event) => setField("trade", event.target.value)}
                    >
                      <option value="">Select a trade</option>
                      {HOMEOWNER_TRADES.map((trade) => (
                        <option key={trade} value={trade}>
                          {trade}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id={`${formId}-issue`} label="Equipment / issue" error={errors.issue} wide>
                    <textarea
                      id={`${formId}-issue`}
                      name="issue"
                      rows={4}
                      maxLength={800}
                      value={values.issue}
                      placeholder="Furnace is broken — won't ignite / blowing cold air"
                      onChange={(event) => setField("issue", event.target.value)}
                    />
                  </Field>
                  <label className="upload">
                    <span>Photo or short video (optional)</span>
                    <input
                      name="media"
                      type="file"
                      accept="image/*,video/*"
                      capture="environment"
                      onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    />
                    <small>{file ? file.name : "Upload or capture a still or a short clip of the equipment."}</small>
                  </label>
                </div>
                {formError ? (
                  <p className="field-error" role="alert">
                    {formError}
                  </p>
                ) : null}
                <button className="btn btn-dark" type="submit" disabled={busy}>
                  {busy ? "Preparing the estimate…" : "Get my free estimate"} <span aria-hidden="true">→</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function Field({
  id,
  label,
  error,
  wide,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  wide?: boolean;
  children: ReactElement;
}) {
  const errorId = `${id}-error`;
  const control = cloneElement(children, {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
  });
  const className = ["field", wide ? "is-wide" : "", error ? "has-error" : ""].filter(Boolean).join(" ");
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      {control}
      {error ? (
        <p id={errorId} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
