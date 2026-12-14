import { cloneElement, useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from "react";
import { PopHeading } from "../components/PopHeading";
import { RECORDING_CONSENT_WORDING, TEXT_CONSENT_WORDING } from "../consentCopy";
import {
  TRADES,
  compressPhoto,
  createSubmission,
  money,
  publishEstimate,
  quoteTotal,
  readVideoAttachment,
  rememberSubmission,
  type MediaAttachment,
  type Submission,
} from "../liveIntake";
import { FORM_TOKEN_URL, ownerFetch } from "../ownerApi";
import { useRouter } from "../router";

type Values = {
  name: string;
  phone: string;
  email: string;
  address: string;
  trade: string;
  equipment: string;
  issue: string;
};

type Errors = Partial<Record<keyof Values | "form", string>>;

const EMPTY: Values = {
  name: "",
  phone: "",
  email: "",
  address: "",
  trade: "",
  equipment: "",
  issue: "",
};

const FIELD_ORDER: (keyof Values)[] = ["name", "phone", "email", "address", "trade", "equipment", "issue"];

const STEPS = [
  {
    n: "01",
    title: "The trade",
    body: "HVAC, plumbing, roofing, auto detailing, or home services. The estimate follows the work you actually need.",
  },
  {
    n: "02",
    title: "The problem",
    body: "Describe the equipment and what it is doing. A photo or a short video is optional.",
  },
  {
    n: "03",
    title: "The free estimate",
    body: "You get an itemized AI estimate on this page, marked pending until the owner approves it.",
  },
  {
    n: "04",
    title: "The owner",
    body: "The business owner reviews the intake, edits the price if needed, and sends the official quote.",
  },
];

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/** `?trade=hvac` and `?trade=auto-detailing` map onto the homeowner trade list. */
function tradeFromSearch(search: string) {
  const raw = new URLSearchParams(search).get("trade");
  if (!raw) return "";
  const key = raw.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  const aliases: Record<string, (typeof TRADES)[number]> = {
    hvac: "HVAC",
    plumbing: "Plumbing",
    roofing: "Roofing",
    "auto detailing": "Auto Detailing",
    detailing: "Auto Detailing",
    "home services": "Home Services",
  };
  return aliases[key] ?? TRADES.find((trade) => trade.toLowerCase() === key) ?? "";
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
  const fileRef = useRef<HTMLInputElement>(null);
  const mediaToken = useRef(0);
  const tradeTouched = useRef(false);
  const [values, setValues] = useState<Values>(() => ({
    ...EMPTY,
    trade: tradeFromSearch(window.location.search),
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [media, setMedia] = useState<MediaAttachment>({ kind: "none" });
  const [mediaNote, setMediaNote] = useState("");
  const [preparingMedia, setPreparingMedia] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<Submission | null>(null);
  const [textConsent, setTextConsent] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [formToken, setFormToken] = useState("");
  const textHelpId = `${formId}-text-help`;
  const recordingHelpId = `${formId}-recording-help`;

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!result) return;
    document.getElementById("quote-confirm-title")?.focus();
  }, [result]);

  useEffect(() => {
    let stopped = false;
    ownerFetch(FORM_TOKEN_URL)
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { formToken?: unknown; token?: unknown };
        const token = typeof data.formToken === "string" ? data.formToken : typeof data.token === "string" ? data.token : "";
        if (!stopped && token) setFormToken(token);
      })
      .catch(() => {
        /* the form stays usable; the server asks the visitor to try again */
      });
    return () => {
      stopped = true;
    };
  }, []);

  useEffect(() => {
    if (tradeTouched.current) return;
    const trade = tradeFromSearch(search);
    if (!trade) return;
    setValues((current) => (current.trade === trade ? current : { ...current, trade }));
  }, [search]);

  const setField = <K extends keyof Values>(key: K, value: Values[K]) => {
    if (key === "trade") tradeTouched.current = true;
    setValues((current) => ({ ...current, [key]: value }));
  };

  const onFile = async (file: File | undefined) => {
    const token = ++mediaToken.current;
    setMediaNote("");
    if (!file) {
      setMedia({ kind: "none" });
      setPreviewUrl(null);
      return;
    }
    setPreparingMedia(true);
    try {
      if (file.type.startsWith("video/")) {
        if (file.size > 80 * 1024 * 1024) {
          if (token === mediaToken.current) setMediaNote("Choose a video under 80 MB.");
          return;
        }
        const attachment = await readVideoAttachment(file);
        if (token !== mediaToken.current) return;
        setMedia(attachment);
        setPreviewUrl(attachment.thumbnailDataUrl ?? null);
        return;
      }
      if (!file.type.startsWith("image/")) {
        if (token === mediaToken.current) setMediaNote("Choose a photo or a short video.");
        return;
      }
      const dataUrl = await compressPhoto(file);
      if (token !== mediaToken.current) return;
      setMedia({ kind: "photo", name: file.name || "photo", dataUrl });
      setPreviewUrl(dataUrl);
    } catch {
      if (token === mediaToken.current) {
        setMedia({ kind: "none" });
        setPreviewUrl(null);
        setMediaNote("That file could not be read. You can still send the estimate without it.");
      }
    } finally {
      if (token === mediaToken.current) setPreparingMedia(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate(values);
    if (preparingMedia) next.form = "Still preparing the photo or video. One moment, then send it again.";
    setErrors(next);
    const first = FIELD_ORDER.find((key) => next[key]);
    if (first || next.form) {
      if (first) document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    const submission = createSubmission({ ...values, media });
    const sent = await publishEstimate(submission, {
      textConsent,
      textConsentText: TEXT_CONSENT_WORDING,
      recordingConsent,
      hp_company_site: honeypot,
      formToken,
    });
    if (!sent) {
      setErrors({ form: "We could not send that yet. Wait a moment and try again." });
      return;
    }
    try {
      rememberSubmission(submission);
      setResult(submission);
    } catch {
      setErrors({ form: "The estimate could not be saved in this browser. Free a little site storage and try again." });
    }
  };

  const reset = () => {
    mediaToken.current += 1;
    tradeTouched.current = false;
    setValues({ ...EMPTY, trade: tradeFromSearch(search || window.location.search) });
    setErrors({});
    setMedia({ kind: "none" });
    setMediaNote("");
    setPreparingMedia(false);
    setPreviewUrl(null);
    setResult(null);
    setTextConsent(false);
    setRecordingConsent(false);
    setHoneypot("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <article className="page" data-testid="quote-page">
      <div className="band">
        <div className="wrap demo-grid">
          <div className="demo-copy">
            <p className="eyebrow">Free quote</p>
            <PopHeading
              as="h1"
              srLabel="Jet AI."
              lines={[{ text: "Get a free" }, { text: "visual estimate.", italic: true }]}
            />
            <p className="lede">
              Show the problem from home. Jet drafts an itemized free estimate for your trade and sends it to the
              business owner. Nothing is booked until they approve it.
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
            {result ? (
              <div className="confirm" data-testid="quote-confirm" role="status">
                <p className="eyebrow">AI Free Estimate</p>
                <h2 id="quote-confirm-title" tabIndex={-1}>
                  Free Estimate — pending owner approval.
                </h2>
                <p data-testid="demo-status">Sent to the business owner for official review & approval.</p>
                <dl className="summary">
                  <div>
                    <dt>Name</dt>
                    <dd>{result.name}</dd>
                  </div>
                  <div>
                    <dt>Trade</dt>
                    <dd>{result.trade}</dd>
                  </div>
                  <div>
                    <dt>Address</dt>
                    <dd>{result.address}</dd>
                  </div>
                  <div>
                    <dt>Equipment</dt>
                    <dd>{result.equipment}</dd>
                  </div>
                  <div>
                    <dt>Issue</dt>
                    <dd>{result.issue}</dd>
                  </div>
                </dl>
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview of the photo you attached"
                    style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 16, marginTop: 4 }}
                  />
                ) : null}
                {result.media.kind === "video" ? (
                  <p className="form-note">
                    Video attached: {result.media.name}. A still and the file details go to the owner. The video itself
                    stays off this browser’s saved storage so the quote can be delivered reliably.
                  </p>
                ) : null}
                <ul className="quote-items" data-testid="quote-estimate">
                  {result.lines.map((line) => (
                    <li className="quote-item" key={line.id}>
                      <span>
                        {line.label}
                        <span className="form-note" style={{ display: "block", margin: 0 }}>
                          {line.detail}
                        </span>
                      </span>
                      <span>{money(line.price)}</span>
                    </li>
                  ))}
                </ul>
                <div className="estimate">
                  <p className="form-note" style={{ marginTop: 0 }}>
                    Itemized total · Free Estimate pending owner approval
                  </p>
                  <p className="estimate-price" data-testid="estimate-total">
                    {money(quoteTotal(result))}
                  </p>
                </div>
                <p className="form-note">
                  Switch over to the <a href="/dashboard/">Owner Dashboard</a> if you want to review and approve this
                  estimate.
                </p>
                <button type="button" className="text-link" onClick={reset}>
                  Start another quote
                </button>
              </div>
            ) : (
              <form data-testid="quote-form" noValidate onSubmit={onSubmit}>
                <h2>Get a Free Visual Estimate</h2>
                <p className="form-note">
                  The estimate stays in this browser and opens on the owner dashboard for approval. Read the{" "}
                  <a href="/privacy-policy.html">Privacy Policy</a>.
                </p>
                {errors.form ? (
                  <p className="field-error" role="alert">
                    {errors.form}
                  </p>
                ) : null}
                <div className="form-grid">
                  <Field id={`${formId}-trade`} label="Trade" error={errors.trade}>
                    <select
                      id={`${formId}-trade`}
                      name="trade"
                      data-testid="quote-trade"
                      value={values.trade}
                      onChange={(event) => setField("trade", event.target.value)}
                    >
                      <option value="">Select a trade</option>
                      {TRADES.map((trade) => (
                        <option key={trade} value={trade}>
                          {trade}
                        </option>
                      ))}
                    </select>
                  </Field>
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
                  <Field id={`${formId}-email`} label="Email" error={errors.email}>
                    <input
                      id={`${formId}-email`}
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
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
                  <Field id={`${formId}-equipment`} label="Equipment (optional)" error={errors.equipment} wide>
                    <input
                      id={`${formId}-equipment`}
                      name="equipment"
                      value={values.equipment}
                      maxLength={80}
                      placeholder="Furnace"
                      onChange={(event) => setField("equipment", event.target.value)}
                    />
                  </Field>
                  <Field id={`${formId}-issue`} label="Issue" error={errors.issue} wide>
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
                  <Field id={`${formId}-media`} label="Photo or short video (optional)" wide>
                    <input
                      ref={fileRef}
                      id={`${formId}-media`}
                      name="media"
                      type="file"
                      accept="image/*,video/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        void onFile(file);
                      }}
                    />
                  </Field>
                </div>
                {media.kind !== "none" ? (
                  <p className="form-note">
                    Attached: {media.name}
                    {preparingMedia ? " — preparing…" : ""}
                  </p>
                ) : null}
                {mediaNote ? (
                  <p className="field-error" role="alert">
                    {mediaNote}
                  </p>
                ) : null}
                <fieldset className="checks">
                  <legend className="sr-only">Texts and recording</legend>
                  <label htmlFor={`${formId}-text-consent`}>
                    <input
                      id={`${formId}-text-consent`}
                      name="textConsent"
                      type="checkbox"
                      checked={textConsent}
                      aria-describedby={textHelpId}
                      onChange={(event) => setTextConsent(event.target.checked)}
                    />
                    <span>
                      Text me about my estimate
                      <span id={textHelpId} className="form-note" style={{ display: "block" }}>
                        {TEXT_CONSENT_WORDING}{" "}
                        <a href="/privacy-policy.html">Privacy Policy</a>
                        {" and "}
                        <a href="/terms.html">Terms</a>.
                      </span>
                    </span>
                  </label>
                  <label htmlFor={`${formId}-recording-consent`}>
                    <input
                      id={`${formId}-recording-consent`}
                      name="recordingConsent"
                      type="checkbox"
                      checked={recordingConsent}
                      aria-describedby={recordingHelpId}
                      onChange={(event) => setRecordingConsent(event.target.checked)}
                    />
                    <span>
                      {RECORDING_CONSENT_WORDING}{" "}
                      <span id={recordingHelpId} className="form-note" style={{ display: "block" }}>
                        <a href="/privacy-policy.html">Privacy Policy</a>
                        {" and "}
                        <a href="/terms.html">Terms</a>.
                      </span>
                    </span>
                  </label>
                </fieldset>
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor={`${formId}-hp`}>
                    Company website
                    <input
                      id={`${formId}-hp`}
                      name="hp_company_site"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(event) => setHoneypot(event.target.value)}
                    />
                  </label>
                </div>
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview of the photo you attached"
                    style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 16, marginBottom: 12 }}
                  />
                ) : null}
                <button className="btn btn-dark" type="submit" disabled={preparingMedia}>
                  Get my free estimate <span aria-hidden="true">→</span>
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
