/**
 * Shared live-intake contract for the homeowner quote page and the owner dashboard.
 * Both apps are same-origin, so a submission written here shows up on `/dashboard/`.
 *
 * Storage:
 * - `jet_live_submissions_v1` — real free-quote submissions
 * - `jet_owner_profile` — owner settings (name, shop, trades, labor rate)
 * - `BroadcastChannel('jet-live-intake')` — wake an already-open dashboard tab
 */

export const SUBMISSIONS_KEY = "jet_live_submissions_v1";
export const PROFILE_KEY = "jet_owner_profile";
export const CHANNEL_NAME = "jet-live-intake";

export const TRADES = ["HVAC", "Plumbing", "Roofing", "Auto Detailing", "Home Services"] as const;

export type Trade = (typeof TRADES)[number];

export type OwnerProfile = {
  ownerName: string;
  businessName: string;
  phone: string;
  email: string;
  trades: string[];
  laborRate: number;
};

export type EstimateLine = {
  id: string;
  label: string;
  detail: string;
  price: number;
};

export type MediaAttachment =
  | { kind: "none" }
  | { kind: "photo"; name: string; dataUrl: string }
  | { kind: "video"; name: string; mime: string; size: number; thumbnailDataUrl?: string };

export type Submission = {
  id: string;
  createdAt: string;
  status: "pending" | "approved";
  trade: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  equipment: string;
  issue: string;
  scope: string[];
  lines: EstimateLine[];
  note: string;
  laborRate: number;
  media: MediaAttachment;
  approvedAt?: string;
  scheduledFor?: string;
  businessName?: string;
};

export const DEFAULT_PROFILE: OwnerProfile = {
  ownerName: "",
  businessName: "",
  phone: "",
  email: "",
  trades: [...TRADES],
  laborRate: 145,
};

const listeners = new Set<() => void>();
let snapshot: Submission[] = [];

function canUseStorage() {
  return typeof localStorage !== "undefined";
}

function makeId() {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function readLines(value: unknown): EstimateLine[] {
  if (!Array.isArray(value)) return [];
  const lines: EstimateLine[] = [];
  for (const line of value) {
    if (!line || typeof line !== "object") continue;
    const item = line as Partial<EstimateLine>;
    if (typeof item.label !== "string" || !item.label.trim()) continue;
    const price = Number(item.price);
    lines.push({
      id: typeof item.id === "string" && item.id ? item.id : makeId(),
      label: item.label,
      detail: typeof item.detail === "string" ? item.detail : "",
      price: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
    });
  }
  return lines;
}

function readMedia(value: unknown): MediaAttachment {
  if (!value || typeof value !== "object") return { kind: "none" };
  const media = value as Partial<Extract<MediaAttachment, { kind: "photo" | "video" }>> & { kind?: string };
  if (media.kind === "photo" && typeof media.dataUrl === "string" && media.dataUrl.startsWith("data:image/")) {
    return { kind: "photo", name: asString(media.name) || "photo", dataUrl: media.dataUrl };
  }
  if (media.kind === "video") {
    const thumbnail = typeof media.thumbnailDataUrl === "string" && media.thumbnailDataUrl.startsWith("data:image/")
      ? media.thumbnailDataUrl
      : undefined;
    return {
      kind: "video",
      name: asString(media.name) || "video",
      mime: asString((media as { mime?: unknown }).mime) || "video/mp4",
      size: Number.isFinite(Number((media as { size?: unknown }).size)) ? Number((media as { size?: unknown }).size) : 0,
      ...(thumbnail ? { thumbnailDataUrl: thumbnail } : {}),
    };
  }
  return { kind: "none" };
}

function readSubmission(value: unknown): Submission | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<Submission>;
  if (typeof item.id !== "string" || !item.id) return null;
  if (item.status !== "pending" && item.status !== "approved") return null;
  if (typeof item.name !== "string" || typeof item.issue !== "string") return null;
  const scope = Array.isArray(item.scope) ? item.scope.filter((step) => typeof step === "string") : [];
  return {
    id: item.id,
    createdAt: asString(item.createdAt) || new Date().toISOString(),
    status: item.status,
    trade: asString(item.trade) || "Home Services",
    name: item.name,
    phone: asString(item.phone),
    email: asString(item.email),
    address: asString(item.address),
    equipment: asString(item.equipment),
    issue: item.issue,
    scope,
    lines: readLines(item.lines),
    note: asString(item.note),
    laborRate: Number.isFinite(Number(item.laborRate)) ? Number(item.laborRate) : DEFAULT_PROFILE.laborRate,
    media: readMedia(item.media),
    ...(asString(item.approvedAt) ? { approvedAt: asString(item.approvedAt) } : {}),
    ...(asString(item.scheduledFor) ? { scheduledFor: asString(item.scheduledFor) } : {}),
    ...(asString(item.businessName) ? { businessName: asString(item.businessName) } : {}),
  };
}

function loadFromStorage(): Submission[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const submission = readSubmission(item);
      return submission ? [submission] : [];
    });
  } catch {
    return [];
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function broadcast() {
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage({ type: "intake", at: Date.now() });
    channel.close();
  } catch {
    /* private mode */
  }
}

function slimMedia(submission: Submission): Submission {
  if (submission.media.kind === "photo") {
    return { ...submission, media: { kind: "none" } };
  }
  if (submission.media.kind === "video") {
    return {
      ...submission,
      media: {
        kind: "video",
        name: submission.media.name,
        mime: submission.media.mime,
        size: submission.media.size,
      },
    };
  }
  return submission;
}

function persist(list: Submission[]) {
  if (!canUseStorage()) throw new Error("This browser cannot store the estimate.");
  const attempts = [list.slice(0, 40), list.slice(0, 40).map(slimMedia), list.slice(0, 8).map(slimMedia)];
  let saved: Submission[] | null = null;
  let failure: unknown;
  for (const attempt of attempts) {
    try {
      localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(attempt));
      saved = attempt;
      break;
    } catch (error) {
      failure = error;
    }
  }
  if (!saved) {
    throw failure instanceof Error ? failure : new Error("Could not store the estimate.");
  }
  snapshot = saved;
  notify();
  broadcast();
  return saved;
}

snapshot = loadFromStorage();

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== SUBMISSIONS_KEY) return;
    snapshot = loadFromStorage();
    notify();
  });
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => {
        snapshot = loadFromStorage();
        notify();
      };
    } catch {
      /* ignore */
    }
  }
}

export function getSubmissionsSnapshot() {
  return snapshot;
}

export function subscribeSubmissions(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function quoteTotal(submission: { lines: EstimateLine[] }) {
  return submission.lines.reduce((sum, line) => sum + (Number.isFinite(line.price) ? line.price : 0), 0);
}

export function money(value: number) {
  const amount = Math.round(Number.isFinite(value) ? value : 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function sanitizeProfile(value: Partial<OwnerProfile> | null | undefined): OwnerProfile {
  const trades = Array.isArray(value?.trades)
    ? TRADES.filter((trade) => value.trades?.includes(trade))
    : [...DEFAULT_PROFILE.trades];
  const rate = Number(value?.laborRate);
  return {
    ownerName: asString(value?.ownerName).slice(0, 80),
    businessName: asString(value?.businessName).slice(0, 80),
    phone: asString(value?.phone).slice(0, 32),
    email: asString(value?.email).slice(0, 120),
    trades,
    laborRate: Number.isFinite(rate) && rate >= 0 ? Math.min(9999, Math.round(rate)) : DEFAULT_PROFILE.laborRate,
  };
}

export function loadProfile(): OwnerProfile {
  if (!canUseStorage()) return { ...DEFAULT_PROFILE, trades: [...DEFAULT_PROFILE.trades] };
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE, trades: [...DEFAULT_PROFILE.trades] };
    return sanitizeProfile(JSON.parse(raw) as Partial<OwnerProfile>);
  } catch {
    return { ...DEFAULT_PROFILE, trades: [...DEFAULT_PROFILE.trades] };
  }
}

export function saveProfile(profile: OwnerProfile) {
  const clean = sanitizeProfile(profile);
  if (canUseStorage()) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(clean));
    } catch {
      /* keep the in-memory edit even if storage is full */
    }
  }
  return clean;
}

export function clearSubmissions() {
  if (canUseStorage()) {
    try {
      localStorage.removeItem(SUBMISSIONS_KEY);
    } catch {
      /* ignore */
    }
  }
  snapshot = [];
  notify();
  broadcast();
}

function hoursLabel(hours: number) {
  const text = hours.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${text} hr`;
}

type Recipe = {
  test: RegExp;
  equipment: string;
  scope: string[];
  parts: Array<{ label: string; detail: string; price: number }>;
  laborHours: number;
  laborDetail: string;
};

const RECIPES: Record<string, Recipe[]> = {
  HVAC: [
    {
      test: /furnace|ignit|flame sensor|no heat|not heating|won't heat|wont heat|blower/i,
      equipment: "Furnace",
      scope: [
        "Confirm the thermostat is calling for heat, and that power and gas are present at the unit.",
        "Inspect the hot-surface igniter, flame sensor, and limit switches before any parts are condemned.",
        "After the repair, prove ignition and check temperature rise and combustion safety.",
      ],
      parts: [
        { label: "Diagnostic & safety check", detail: "Electrical, gas, airflow, and combustion safety", price: 129 },
        { label: "Igniter / flame sensor assembly", detail: "Hot-surface igniter and flame sensor, OEM-style", price: 186 },
      ],
      laborHours: 2.25,
      laborDetail: "Pull the burner assembly, replace the igniter and flame sensor, and prove ignition",
    },
    {
      test: /\bac\b|air conditioning|condenser|cooling|won't cool|wont cool|not cooling/i,
      equipment: "Air conditioner",
      scope: [
        "Check the thermostat call, the disconnect, and whether the condenser is trying to start.",
        "Read pressures and temperature split before recommending a charge or a part.",
        "Confirm condensate, the contactor, and the capacitor, then verify cooling at the supply.",
      ],
      parts: [
        { label: "Diagnostic & safety check", detail: "Electrical, refrigerant circuit, and airflow", price: 129 },
        { label: "Contactor and capacitor", detail: "Common no-cool electrical parts, replaced only if they fail the test", price: 164 },
      ],
      laborHours: 2,
      laborDetail: "Test the outdoor unit, replace failed electrical parts, and verify the temperature split",
    },
    {
      test: /[\s\S]*/,
      equipment: "HVAC system",
      scope: [
        "Confirm what the system is doing at the thermostat and at the equipment.",
        "Inspect power, airflow, and the safety controls tied to the complaint.",
        "Price only the repair the inspection supports, then prove operation.",
      ],
      parts: [
        { label: "Diagnostic & safety check", detail: "Electrical, airflow, and equipment inspection", price: 129 },
        { label: "Repair materials", detail: "Common service parts held for this visit", price: 95 },
      ],
      laborHours: 2,
      laborDetail: "Diagnose the complaint and complete the repair the inspection supports",
    },
  ],
  Plumbing: [
    {
      test: /water heater|no hot water|pilot|tankless/i,
      equipment: "Water heater",
      scope: [
        "Confirm power or gas, the cold-water supply, and whether the tank is calling for heat.",
        "Inspect the thermocouple or igniter, the T&P valve, and visible leaks.",
        "Restore hot water and check for leaks before leaving.",
      ],
      parts: [
        { label: "Diagnostic & safety check", detail: "Gas or electrical supply, venting, and leak check", price: 119 },
        { label: "Thermocouple / igniter assembly", detail: "Common no-hot-water parts, used only if the test fails", price: 78 },
      ],
      laborHours: 1.75,
      laborDetail: "Test the heater, replace the failed ignition part, and confirm hot water",
    },
    {
      test: /leak|drip|pipe|faucet|supply|valve|burst/i,
      equipment: "Supply plumbing",
      scope: [
        "Isolate the leak and confirm whether it is a supply fitting, a valve, or a fixture.",
        "Shut the water off only as far as the repair requires.",
        "Restore water, bleed air, and check the repair under pressure.",
      ],
      parts: [
        { label: "Diagnostic & leak isolation", detail: "Find the fitting and protect the surrounding finish", price: 99 },
        { label: "Supply line and valve kit", detail: "Stop, supply line, and fittings for a typical fixture leak", price: 86 },
      ],
      laborHours: 1.75,
      laborDetail: "Replace the leaking supply parts and prove the joint under pressure",
    },
    {
      test: /[\s\S]*/,
      equipment: "Plumbing fixture",
      scope: [
        "Confirm the fixture, the shutoff, and what the water is doing.",
        "Inspect the trap, the supply, and any visible damage before opening a wall.",
        "Complete the repair the inspection supports and test it before leaving.",
      ],
      parts: [
        { label: "Diagnostic visit", detail: "Fixture, shutoff, and drain inspection", price: 99 },
        { label: "Repair materials", detail: "Common fixture and trap parts", price: 74 },
      ],
      laborHours: 1.5,
      laborDetail: "Repair the fixture the inspection identifies",
    },
  ],
  Roofing: [
    {
      test: /leak|shingle|flashing|missing|storm|drip/i,
      equipment: "Roof",
      scope: [
        "Walk the slope the homeowner showed and mark the leak path from the attic side when it is safe.",
        "Inspect shingles, pipe boots, and step flashing around the wet area.",
        "Seal or replace only the failed detail, then hose-check when weather allows.",
      ],
      parts: [
        { label: "Roof inspection", detail: "Leak trace, flashing, and shingle check", price: 149 },
        { label: "Shingle and flashing kit", detail: "Architectural shingles, ice-and-water, and step flashing", price: 220 },
      ],
      laborHours: 3,
      laborDetail: "Open the failed detail, replace the flashing or shingles, and reseal",
    },
    {
      test: /[\s\S]*/,
      equipment: "Roof",
      scope: [
        "Review the photos and the area the homeowner can safely show from the ground or attic.",
        "Price a focused repair rather than a full replacement until the roof is seen up close.",
        "Confirm ventilation and soft decking only if the inspection finds them.",
      ],
      parts: [
        { label: "Roof inspection", detail: "Visual inspection of the reported area", price: 149 },
        { label: "Repair materials", detail: "Sealant, shingles, and flashing allowance", price: 160 },
      ],
      laborHours: 2.5,
      laborDetail: "Complete the repair the inspection supports",
    },
  ],
  "Auto Detailing": [
    {
      test: /ceramic|paint|swirl|scratch|polish|oxid/i,
      equipment: "Paint",
      scope: [
        "Wash and decontaminate before judging the paint.",
        "Inspect swirls, scratches, and oxidation in daylight and note what a polish can and cannot remove.",
        "Polish and seal only the panels the inspection supports.",
      ],
      parts: [
        { label: "Wash and paint inspection", detail: "Decontamination and a panel-by-panel paint read", price: 79 },
        { label: "Polish and sealant", detail: "Single-stage polish compound and a durable sealant", price: 180 },
      ],
      laborHours: 4,
      laborDetail: "Correct the paint the inspection marked and apply sealant",
    },
    {
      test: /[\s\S]*/,
      equipment: "Vehicle",
      scope: [
        "Confirm interior, exterior, or both from the photos and the owner's note.",
        "Inspect stains, pet hair, and paint condition before promising a result.",
        "Detail only the scope the inspection supports.",
      ],
      parts: [
        { label: "Inspection and prep wash", detail: "Exterior wash and interior condition notes", price: 69 },
        { label: "Detailing products", detail: "Interior cleaner, protectant, and exterior sealant", price: 85 },
      ],
      laborHours: 3,
      laborDetail: "Complete the interior and exterior detail described above",
    },
  ],
  "Home Services": [
    {
      test: /[\s\S]*/,
      equipment: "Home",
      scope: [
        "Confirm the room, the access, and what the homeowner wants fixed.",
        "Inspect the surrounding finish so the repair does not create a second job.",
        "Complete the described repair and walk the result with the homeowner.",
      ],
      parts: [
        { label: "On-site assessment", detail: "Look at the reported issue and protect the work area", price: 89 },
        { label: "Materials allowance", detail: "Fasteners, patch, and finish materials for a small repair", price: 120 },
      ],
      laborHours: 2,
      laborDetail: "Complete the repair described in the request",
    },
  ],
};

function recipeFor(trade: string, issue: string) {
  const list = RECIPES[trade] ?? RECIPES["Home Services"];
  return list.find((recipe) => recipe.test.test(issue)) ?? list[list.length - 1];
}

export function buildEstimate(input: { trade: string; issue: string; equipment: string; laborRate: number }) {
  const recipe = recipeFor(input.trade, input.issue);
  const rate = Number.isFinite(input.laborRate) && input.laborRate >= 0 ? Math.round(input.laborRate) : DEFAULT_PROFILE.laborRate;
  const equipment = input.equipment.trim() || recipe.equipment;
  const lines: EstimateLine[] = [
    ...recipe.parts.map((part, index) => ({
      id: `part-${index + 1}`,
      label: part.label,
      detail: part.detail,
      price: part.price,
    })),
    {
      id: "labor",
      label: "Labor",
      detail: `${hoursLabel(recipe.laborHours)} × ${money(rate)}/hr shop rate — ${recipe.laborDetail}`,
      price: Math.round(recipe.laborHours * rate),
    },
  ];
  return {
    equipment,
    scope: recipe.scope,
    lines,
    note: "Free estimate pending owner approval. The shop can edit these prices before the official quote is sent.",
    laborRate: rate,
  };
}

export function createSubmission(input: {
  trade: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  equipment: string;
  issue: string;
  media: MediaAttachment;
}): Submission {
  const profile = loadProfile();
  const estimate = buildEstimate({
    trade: input.trade,
    issue: input.issue,
    equipment: input.equipment,
    laborRate: profile.laborRate,
  });
  return {
    id: makeId(),
    createdAt: new Date().toISOString(),
    status: "pending",
    trade: input.trade,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    address: input.address.trim(),
    equipment: estimate.equipment,
    issue: input.issue.trim(),
    scope: estimate.scope,
    lines: estimate.lines,
    note: estimate.note,
    laborRate: estimate.laborRate,
    media: input.media,
  };
}

export function appendSubmission(submission: Submission) {
  const next = [submission, ...getSubmissionsSnapshot().filter((item) => item.id !== submission.id)];
  return persist(next);
}

function visitOnToday(from = new Date()) {
  const date = new Date(from);
  const hour = Math.min(17, Math.max(8, date.getHours()));
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

export function approveSubmission(id: string, lines: EstimateLine[], note: string) {
  const profile = loadProfile();
  let updated: Submission | null = null;
  const next = getSubmissionsSnapshot().map((item) => {
    if (item.id !== id) return item;
    updated = {
      ...item,
      lines: readLines(lines),
      note: note.slice(0, 800),
      status: "approved",
      approvedAt: new Date().toISOString(),
      scheduledFor: item.scheduledFor || visitOnToday(),
      businessName: profile.businessName,
    };
    return updated;
  });
  if (!updated) return null;
  persist(next);
  return updated;
}

function drawJpeg(source: CanvasImageSource, width: number, height: number, maxEdge: number, quality: number) {
  const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function compressPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    let edge = 960;
    let quality = 0.72;
    let dataUrl = drawJpeg(bitmap, bitmap.width, bitmap.height, edge, quality);
    while (dataUrl.length > 140_000 && (edge > 420 || quality > 0.46)) {
      edge = Math.max(420, Math.round(edge * 0.8));
      quality = Math.max(0.46, Number((quality - 0.08).toFixed(2)));
      dataUrl = drawJpeg(bitmap, bitmap.width, bitmap.height, edge, quality);
    }
    if (!dataUrl.startsWith("data:image/")) throw new Error("Could not compress the photo.");
    return dataUrl;
  } finally {
    bitmap.close();
  }
}

function captureVideoFrame(file: File) {
  return new Promise<string | undefined>((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const finish = (value?: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(), 2500);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onerror = () => finish();
    video.onloadeddata = () => {
      try {
        if (video.videoWidth < 2 || video.videoHeight < 2) {
          finish();
          return;
        }
        const dataUrl = drawJpeg(video, video.videoWidth, video.videoHeight, 640, 0.7);
        finish(dataUrl.length < 180_000 ? dataUrl : undefined);
      } catch {
        finish();
      }
    };
    video.src = url;
  });
}

export async function readVideoAttachment(file: File): Promise<Extract<MediaAttachment, { kind: "video" }>> {
  const thumbnailDataUrl = await captureVideoFrame(file);
  return {
    kind: "video",
    name: file.name || "video",
    mime: file.type || "video/mp4",
    size: file.size,
    ...(thumbnailDataUrl ? { thumbnailDataUrl } : {}),
  };
}
