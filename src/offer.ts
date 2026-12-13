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
  "AI FaceTime Agent + Website Link",
  "Owner Dashboard",
  "AI Quoting Agent",
  "AI Lead Messenger & Automated Follow-Up",
] as const;

export const INTEREST: Record<string, (typeof SERVICE_OPTIONS)[number]> = {
  link: "AI FaceTime Agent + Website Link",
  flagship: "AI Quoting Agent",
  phone: "AI Lead Messenger & Automated Follow-Up",
  suite: "Owner Dashboard",
  full: "AI Lead Messenger & Automated Follow-Up",
};
