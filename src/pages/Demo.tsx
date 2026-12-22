import { cloneElement, useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from "react";
import { PopHeading } from "../components/PopHeading";
import { INTEREST, SERVICE_OPTIONS, TRADES } from "../offer";
import { useRouter } from "../router";
import { DEMO_BOOKING_URL } from "../site";

type Values = {
  name: string;
  business: string;
  trade: string;
  phone: string;
  email: string;
  services: string[];
  website: string;
  notes: string;
};

type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = {
  name: "",
  business: "",
  trade: "",
  phone: "",
  email: "",
  services: [],
  website: "",
  notes: "",
};

const FIELD_ORDER: (keyof Values)[] = ["name", "business", "trade", "phone", "email", "services", "website", "notes"];

function servicesFromSearch(search: string) {
  const interest = new URLSearchParams(search).get("interest");
  const service = interest ? INTEREST[interest] : undefined;
  return service ? [service] : [];
}

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (oneLine(values.name).length < 2) errors.name = "Enter your full name.";
  if (oneLine(values.business).length < 2) errors.business = "Enter the business name.";
  if (!values.trade) errors.trade = "Choose a trade.";
  const digits = values.phone.replace(/\D/g, "");
  if (digits.length < 10) errors.phone = "Enter a phone number with at least 10 digits.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.services.length === 0) errors.services = "Choose at least one service. The link alone is enough.";
  const site = values.website.trim();
  if (site && !/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(site)) {
    errors.website = "Enter a website like yourshop.com, or leave this blank.";
  }
  if (values.notes.length > 800) errors.notes = "Keep notes to 800 characters.";
  return errors;
}

function mailtoFor(values: Values) {
  const lines = [
    `Name: ${oneLine(values.name)}`,
    `Business: ${oneLine(values.business)}`,
    `Trade: ${values.trade}`,
    `Phone: ${oneLine(values.phone)}`,
    `Email: ${values.email.trim()}`,
    `Services: ${values.services.join("; ")}`,
    `Website: ${values.website.trim() || "Not provided"}`,
    `Notes: ${values.notes.trim() || "None"}`,
  ];
  const subject = `Jet walkthrough — ${oneLine(values.business)}`;
  return `mailto:calljetai03@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

const STEPS = [
  {
    title: "The shop",
    body: "You tell us the trade and which jobs should not need a look-only visit.",
  },
  {
    title: "The live intake",
    body: "We open the AI FaceTime link on the call and run a visual intake together.",
  },
  {
    title: "The approval gate",
    body: "You watch a sample quote draft from a pricebook and stop until you would approve it.",
  },
  {
    title: "The fit",
    body: "We map the link, the Growth Suite, or the full site onto the website and the phone you use now.",
  },
];

export function Demo() {
  const { search } = useRouter();
  const formId = useId();
  const pristine = useRef(true);
  const [values, setValues] = useState<Values>(() => ({
    ...EMPTY,
    services: servicesFromSearch(window.location.search),
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);
  const redirectTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!pristine.current) return;
    const services = servicesFromSearch(search);
    if (services.length === 0) return;
    setValues((current) => ({ ...current, services }));
  }, [search]);

  useEffect(() => {
    if (!done) return;
    const title = document.getElementById("demo-confirm-title");
    title?.focus();
    title?.scrollIntoView({ block: "start" });
  }, [done]);

  useEffect(() => {
    return () => {
      if (redirectTimer.current !== null) window.clearTimeout(redirectTimer.current);
    };
  }, []);

  const setField = <K extends keyof Values>(key: K, value: Values[K]) => {
    pristine.current = false;
    setValues((current) => ({ ...current, [key]: value }));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate(values);
    setErrors(next);
    const first = FIELD_ORDER.find((key) => next[key]);
    if (first) {
      document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    setDone(true);
    const mailLink = document.createElement("a");
    mailLink.href = mailtoFor(values);
    mailLink.setAttribute("aria-hidden", "true");
    document.body.appendChild(mailLink);
    mailLink.click();
    mailLink.remove();
    redirectTimer.current = window.setTimeout(() => {
      window.location.assign(DEMO_BOOKING_URL);
    }, 2500);
  };

  return (
    <article className="page" data-testid="demo-page">
      <div className="band">
        <div className="wrap demo-grid">
          <div className="demo-copy">
            <p className="eyebrow">Book a demo</p>
            <PopHeading
              as="h1"
              srLabel="Jet AI."
              lines={[{ text: "Fifteen minutes." }, { text: "The intake, live.", italic: true }]}
            />
            <p className="lede">
              A walkthrough for owners of service businesses. We test the AI FaceTime call with you, then say plainly
              whether you only need the link.
            </p>
            <ol className="steps">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <h2>{step.title}</h2>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="form-card" id="request">
            {done ? (
              <div className="confirm" data-testid="demo-confirm" role="status">
                <p className="eyebrow">Request ready</p>
                <h2 id="demo-confirm-title" tabIndex={-1}>
                  Pick a time on our calendar.
                </h2>
                <p>
                  Your details are captured on this page. Nothing has been stored on this site. Your email app opens
                  with the note filled in, then we take you to the 15-minute live demo calendar. If the calendar does
                  not open, use the button below.
                </p>
                <dl className="summary">
                  <div>
                    <dt>Name</dt>
                    <dd>{oneLine(values.name)}</dd>
                  </div>
                  <div>
                    <dt>Business</dt>
                    <dd>{oneLine(values.business)}</dd>
                  </div>
                  <div>
                    <dt>Trade</dt>
                    <dd>{values.trade}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{oneLine(values.phone)}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{values.email.trim()}</dd>
                  </div>
                  <div>
                    <dt>Services</dt>
                    <dd>{values.services.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>Website</dt>
                    <dd>{values.website.trim() || "Not provided"}</dd>
                  </div>
                  {values.notes.trim() ? (
                    <div>
                      <dt>Notes</dt>
                      <dd>{values.notes.trim()}</dd>
                    </div>
                  ) : null}
                </dl>
                <div className="hero-actions">
                  <a className="btn btn-dark" href={DEMO_BOOKING_URL}>
                    Pick a Time on Our Calendar <span aria-hidden="true">→</span>
                  </a>
                  <a className="btn btn-ghost" href={mailtoFor(values)}>
                    Email Jet <span aria-hidden="true">→</span>
                  </a>
                </div>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    if (redirectTimer.current !== null) window.clearTimeout(redirectTimer.current);
                    redirectTimer.current = null;
                    setDone(false);
                  }}
                >
                  Edit request
                </button>
              </div>
            ) : (
              <form data-testid="demo-form" noValidate onSubmit={onSubmit}>
                <h2>Tell us the shop.</h2>
                <p className="form-note">
                  The form stays in this browser. Sending it opens your mail app. Read the{" "}
                  <a href="/privacy-policy.html">Privacy Policy</a>.
                </p>
                <div className="form-grid">
                  <Field id={`${formId}-name`} label="Full name" error={errors.name}>
                    <input
                      id={`${formId}-name`}
                      name="name"
                      autoComplete="name"
                      value={values.name}
                      maxLength={80}
                      onChange={(event) => setField("name", event.target.value)}
                      aria-invalid={errors.name ? true : undefined}
                    />
                  </Field>
                  <Field id={`${formId}-business`} label="Business name" error={errors.business}>
                    <input
                      id={`${formId}-business`}
                      name="organization"
                      autoComplete="organization"
                      value={values.business}
                      maxLength={80}
                      onChange={(event) => setField("business", event.target.value)}
                      aria-invalid={errors.business ? true : undefined}
                    />
                  </Field>
                  <Field id={`${formId}-trade`} label="Trade / industry" error={errors.trade}>
                    <select
                      id={`${formId}-trade`}
                      name="trade"
                      value={values.trade}
                      onChange={(event) => setField("trade", event.target.value)}
                      aria-invalid={errors.trade ? true : undefined}
                    >
                      <option value="">Select a trade</option>
                      {TRADES.map((trade) => (
                        <option key={trade} value={trade}>
                          {trade}
                        </option>
                      ))}
                    </select>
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
                      aria-invalid={errors.phone ? true : undefined}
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
                      aria-invalid={errors.email ? true : undefined}
                    />
                  </Field>
                    <fieldset
                    className={errors.services ? "checks has-error" : "checks"}
                    aria-describedby={errors.services ? `${formId}-services-error` : undefined}
                    aria-invalid={errors.services ? true : undefined}
                  >
                    <legend>Services interested in</legend>
                    {SERVICE_OPTIONS.map((service, index) => {
                      const id = index === 0 ? `${formId}-services` : `${formId}-service-${index}`;
                      const checked = values.services.includes(service);
                      return (
                        <label key={service} htmlFor={id}>
                          <input
                            id={id}
                            type="checkbox"
                            name="services"
                            value={service}
                            checked={checked}
                            aria-invalid={errors.services ? true : undefined}
                            aria-describedby={errors.services ? `${formId}-services-error` : undefined}
                            onChange={() => {
                              const next = checked
                                ? values.services.filter((item) => item !== service)
                                : [...values.services, service];
                              setField("services", next);
                            }}
                          />
                          <span>{service}</span>
                        </label>
                      );
                    })}
                    {errors.services ? (
                      <p id={`${formId}-services-error`} className="field-error">
                        {errors.services}
                      </p>
                    ) : null}
                  </fieldset>
                  <Field id={`${formId}-website`} label="Current website URL (optional)" error={errors.website} wide>
                    <input
                      id={`${formId}-website`}
                      name="website"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      placeholder="yourshop.com"
                      value={values.website}
                      maxLength={200}
                      onChange={(event) => setField("website", event.target.value)}
                      aria-invalid={errors.website ? true : undefined}
                    />
                  </Field>
                  <Field id={`${formId}-notes`} label="Notes (optional)" error={errors.notes} wide>
                    <textarea
                      id={`${formId}-notes`}
                      name="notes"
                      rows={4}
                      maxLength={800}
                      value={values.notes}
                      placeholder="Jobs you want off the truck, or anything we should know."
                      onChange={(event) => setField("notes", event.target.value)}
                      aria-invalid={errors.notes ? true : undefined}
                    />
                  </Field>
                </div>
                <button className="btn btn-dark" type="submit">
                  Prepare my demo request <span aria-hidden="true">→</span>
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
