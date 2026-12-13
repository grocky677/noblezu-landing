export const FLAGSHIP_PRICE = "$5,000";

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
  "Just the AI FaceTime Link",
  "Visual intake, quoting, and approved lead messenger",
  "AI phone receptionist",
  "Noblezu Growth Suite",
  "Full AI operations and custom site",
] as const;

export const INTEREST: Record<string, (typeof SERVICE_OPTIONS)[number]> = {
  link: "Just the AI FaceTime Link",
  flagship: "Visual intake, quoting, and approved lead messenger",
  phone: "AI phone receptionist",
  suite: "Noblezu Growth Suite",
  full: "Full AI operations and custom site",
};

export type Plan = {
  id: string;
  kicker: string;
  title: string;
  figure: string;
  figureLabel: string;
  price: string;
  priceNote: string;
  points: readonly string[];
  href: string;
};

export const PLANS: readonly Plan[] = [
  {
    id: "link",
    kicker: "Start here",
    title: "AI FaceTime Link",
    figure: "1",
    figureLabel: "line to embed",
    price: "Custom",
    priceNote: "Book a demo. The site you have can stay.",
    points: [
      "Standalone hosted link you can send to a customer",
      "One-line embed on Wix, GoDaddy, WordPress, Squarespace, or a custom site",
      "No website remodel required",
      "Live visual intake in the browser",
    ],
    href: "/demo?interest=link",
  },
  {
    id: "suite",
    kicker: "The signature desk",
    title: "Noblezu Growth Suite",
    figure: FLAGSHIP_PRICE,
    figureLabel: "flagship core",
    price: FLAGSHIP_PRICE,
    priceNote: "Intake, quoting, and the approved messenger. Phone and dashboard are scoped on the demo.",
    points: [
      "AI FaceTime visual intake",
      "Custom pricebook quoting with an owner approval gate",
      "Approved lead messenger",
      "24/7 AI phone receptionist",
      "Owner dashboard",
    ],
    href: "/demo?interest=suite",
  },
  {
    id: "full",
    kicker: "When you want the site too",
    title: "Full AI Operations + Custom Site",
    figure: "24/7",
    figureLabel: "security and chatbot",
    price: "Custom",
    priceNote: "Book a demo. Scope is confirmed in writing.",
    points: [
      "Everything in the Growth Suite",
      "Custom-built website",
      "24/7 security on that site",
      "24/7 website chatbot",
    ],
    href: "/demo?interest=full",
  },
];

export const COMPARISON: readonly { label: string; cells: readonly string[] }[] = [
  { label: "Standalone link", cells: ["Yes", "Yes", "Yes"] },
  { label: "Works on the current website", cells: ["Yes", "Yes", "Yes"] },
  { label: "Website remodel required", cells: ["No", "No", "Custom site included"] },
  { label: "Live visual intake", cells: ["Yes", "Yes", "Yes"] },
  { label: "Custom pricebook quoting", cells: ["—", "Yes", "Yes"] },
  { label: "Owner approval before a quote is sent", cells: ["—", "Yes", "Yes"] },
  { label: "Approved lead messenger", cells: ["—", "Yes", "Yes"] },
  { label: "24/7 AI phone receptionist", cells: ["—", "Yes", "Yes"] },
  { label: "Owner dashboard", cells: ["—", "Yes", "Yes"] },
  { label: "Custom website", cells: ["—", "—", "Yes"] },
  { label: "24/7 security and website chatbot", cells: ["—", "—", "Yes"] },
  {
    label: "Published price",
    cells: [
      "Custom · Book a demo",
      `${FLAGSHIP_PRICE} flagship core. Receptionist and dashboard confirmed on the demo.`,
      "Custom · Book a demo",
    ],
  },
];
