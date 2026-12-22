export const SITE = {
  name: "Jet",
  email: "calljetai03@gmail.com",
  place: "New York, United States",
  consentKey: "nz-consent",
  consentVersion: 1,
  consentMaxAgeMs: 1000 * 60 * 60 * 24 * 365,
} as const;

/** 15-minute live demo calendar for Book a Demo, Work With Us, and Get Started. */
export const DEMO_BOOKING_URL =
  "https://api.leadconnectorhq.com/widget/bookings/calljetai-15-min-live-demo";

export type ConsentChoice = "all" | "essential" | "custom";

export type ConsentRecord = {
  v: number;
  choice: ConsentChoice;
  optional: boolean;
  ts: number;
};

export function readConsent(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(SITE.consentKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    if (!parsed || parsed.v !== SITE.consentVersion || typeof parsed.ts !== "number") return null;
    if (Date.now() - parsed.ts > SITE.consentMaxAgeMs) return null;
    if (parsed.choice !== "all" && parsed.choice !== "essential" && parsed.choice !== "custom") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice, optional: boolean) {
  const record: ConsentRecord = {
    v: SITE.consentVersion,
    choice,
    optional,
    ts: Date.now(),
  };
  localStorage.setItem(SITE.consentKey, JSON.stringify(record));
  return record;
}
