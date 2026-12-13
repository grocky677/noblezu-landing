export const TRADES = [
  "HVAC",
  "Plumbing",
  "Roofing",
  "Auto Detailing",
  "Electrical",
  "Home Services",
  "Other",
] as const;

export const SERVICE_OPTIONS = [
  "AI Video Agent",
  "AI Quoting Agent",
  "AI Lead Messenger",
  "Owner Dashboard",
] as const;

export const INTEREST: Record<string, (typeof SERVICE_OPTIONS)[number]> = {
  link: "AI Video Agent",
  flagship: "AI Quoting Agent",
  phone: "AI Lead Messenger",
  suite: "Owner Dashboard",
  full: "AI Lead Messenger",
};
