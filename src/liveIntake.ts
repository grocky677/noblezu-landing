/**
 * Same-origin bridge between the homeowner quote page (/quote) and the
 * owner dashboard (/dashboard/). Submissions live in localStorage and
 * a BroadcastChannel so an already-open dashboard tab refreshes itself.
 */

export const SUBMISSIONS_KEY = "jet_live_submissions_v1";
export const PROFILE_KEY = "jet_owner_profile";
export const CHANNEL_NAME = "jet-live-intake";

export const HOMEOWNER_TRADES = ["HVAC", "Plumbing", "Roofing", "Auto Detailing", "Home Services"] as const;

export type HomeownerTrade = (typeof HOMEOWNER_TRADES)[number];

export type OwnerProfile = {
  ownerName: string;
  businessName: string;
  phone: string;
  email: string;
  trades: string[];
  laborRate: number;
};

export type LineItem = {
  id: string;
  label: string;
  amount: number;
};

export type VideoMeta = {
  name: string;
  type: string;
  size: number;
  duration: number | null;
  thumbnail: string | null;
};

export type Estimate = {
  headline: string;
  lines: LineItem[];
  note: string;
  total: number;
  label: "Free Estimate";
};

export type Booking = {
  start: number;
  label: string;
  link: string;
};

export type Submission = {
  id: string;
  createdAt: number;
  status: "pending" | "approved";
  name: string;
  phone: string;
  email: string;
  address: string;
  trade: string;
  issue: string;
  equipment: string;
  scope: string[];
  photo: string | null;
  video: VideoMeta | null;
  estimate: Estimate;
  approvedAt: number | null;
  booking: Booking | null;
  message: string | null;
};

export const DEFAULT_LABOR_RATE = 145;

export const DEFAULT_PROFILE: OwnerProfile = {
  ownerName: "",
  businessName: "",
  phone: "",
  email: "",
  trades: [...HOMEOWNER_TRADES],
  laborRate: DEFAULT_LABOR_RATE,
};

export type IntakeMessage = { type: "upsert" | "clear"; id?: string };

const PHOTO_CHAR_BUDGET = 140_000;
const VIDEO_BYTE_CAP = 12_000_000;

export function formatMoney(amount: number) {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function isSameDay(a: number, b: number) {
  const da = new Date(a);
  const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

export function startOfWeek(ts: number) {
  const date = new Date(ts);
  const day = date.getDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - mondayOffset);
  return date.getTime();
}

export function isThisWeek(ts: number, now = Date.now()) {
  const start = startOfWeek(now);
  return ts >= start && ts < start + 7 * 24 * 60 * 60 * 1000;
}

export function formatWhen(ts: number, now = Date.now()) {
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(ts));
  if (isSameDay(ts, now)) return `Today · ${time}`;
  const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date(ts));
  return `${day} · ${time}`;
}

export function dashboardStats(list: Submission[], now = Date.now()) {
  const walkthroughs = list.filter((item) => isSameDay(item.createdAt, now)).length;
  const pending = list.filter((item) => item.status === "pending").length;
  const booked = list.filter((item) => item.status === "approved" && item.approvedAt != null && isThisWeek(item.approvedAt, now));
  const quoted = booked.reduce((sum, item) => sum + (item.estimate?.total ?? 0), 0);
  return { walkthroughs, pending, booked: booked.length, quoted };
}

function dollars(amount: number) {
  return Math.max(0, Math.round(amount));
}

function laborLine(hours: number, rate: number): LineItem {
  const safeRate = dollars(rate);
  return {
    id: "labor",
    label: `Labor · ${hours} hr at $${safeRate}/hr shop rate`,
    amount: dollars(safeRate * hours),
  };
}

export function inferEquipment(trade: string, issue: string) {
  const text = issue.toLowerCase();
  if (/furnace|ignit|no-heat|no heat|blowing cold|cold air/.test(text)) return "Furnace";
  if (/condenser|compressor|air condition|central air|\bac\b/.test(text)) return "Air conditioner";
  if (/water heater|tankless/.test(text)) return "Water heater";
  if (/drain|faucet|toilet|leak|pipe|sewer/.test(text)) return "Plumbing fixture";
  if (/roof|shingle|gutter|flashing|leak/.test(text) && trade === "Roofing") return "Roof";
  if (/roof|shingle|gutter|flashing/.test(text)) return "Roof";
  if (/detail|ceramic|wax|paint correction|interior/.test(text)) return "Vehicle";
  if (trade === "HVAC") return "HVAC equipment";
  if (trade === "Plumbing") return "Plumbing system";
  if (trade === "Roofing") return "Roof";
  if (trade === "Auto Detailing") return "Vehicle";
  return "Home equipment";
}

function noteFor(trade: string) {
  return `Free Estimate pending owner approval. Labor uses the shop rate on file. ${trade} parts listed here are the typical repair for this intake and stay editable until the owner sends the quote.`;
}

export function buildEstimate(trade: string, issue: string, laborRate: number): { estimate: Estimate; equipment: string; scope: string[] } {
  const rate = Number.isFinite(laborRate) && laborRate >= 0 ? laborRate : DEFAULT_LABOR_RATE;
  const equipment = inferEquipment(trade, issue);
  const text = `${trade} ${issue}`.toLowerCase();
  const furnace = trade === "HVAC" && /furnace|ignit|heat|cold air|blowing cold|no heat|won't|wont/.test(text);
  const cooling = trade === "HVAC" && !furnace;

  let headline = `${trade} free estimate`;
  let lines: LineItem[] = [];
  let scope: string[] = [];

  if (furnace || (trade === "HVAC" && equipment === "Furnace")) {
    headline = "HVAC furnace — free estimate";
    lines = [
      { id: "diag", label: "Diagnostic & safety check", amount: 129 },
      { id: "part", label: "Igniter / flame sensor assembly", amount: 186 },
      laborLine(1.5, rate),
    ];
    scope = [
      "Confirm the thermostat is calling for heat, and that power and gas are present at the furnace.",
      "Inspect the igniter and flame sensor — the usual failure when a furnace will not ignite or blows cold air.",
      "Check the inducer, pressure switch, and high-limit circuit before any parts are ordered.",
    ];
  } else if (cooling) {
    headline = "HVAC cooling — free estimate";
    lines = [
      { id: "diag", label: "Diagnostic & electrical safety check", amount: 129 },
      { id: "part", label: "Capacitor / condenser fan motor assembly", amount: 214 },
      laborLine(1.5, rate),
    ];
    scope = [
      "Confirm the indoor call for cooling, the disconnect, and the contactor pull-in.",
      "Inspect the capacitor, fan motor, and outdoor coil for the fault the homeowner showed.",
      "Quote stays a free estimate until the owner approves the itemized total.",
    ];
  } else if (trade === "Plumbing") {
    headline = "Plumbing — free estimate";
    lines = [
      { id: "diag", label: "Diagnostic & leak isolation", amount: 119 },
      { id: "part", label: equipment === "Water heater" ? "Thermocouple / gas control assembly" : "Supply stop & repair assembly", amount: 164 },
      laborLine(1.5, rate),
    ];
    scope = [
      "Isolate the fixture or water heater the homeowner described and confirm the shutoff.",
      "Inspect the supply, drain, and safety controls before parts are ordered.",
      "Quote stays a free estimate until the owner approves the itemized total.",
    ];
  } else if (trade === "Roofing") {
    headline = "Roofing — free estimate";
    lines = [
      { id: "diag", label: "Roof inspection & moisture check", amount: 149 },
      { id: "part", label: "Flashing & shingle repair kit", amount: 240 },
      laborLine(2, rate),
    ];
    scope = [
      "Walk the slope the homeowner described and mark active leaks or missing shingles.",
      "Check flashing, penetrations, and the deck underneath before materials are ordered.",
      "Quote stays a free estimate until the owner approves the itemized total.",
    ];
  } else if (trade === "Auto Detailing") {
    headline = "Auto detailing — free estimate";
    lines = [
      { id: "diag", label: "Exterior decontamination wash", amount: 89 },
      { id: "part", label: "Interior extraction & protection", amount: 140 },
      laborLine(2, rate),
    ];
    scope = [
      "Review the panels and interior the homeowner showed on the intake.",
      "Stage a wash, decontamination, and interior reset at the shop rate.",
      "Quote stays a free estimate until the owner approves the itemized total.",
    ];
  } else {
    headline = "Home services — free estimate";
    lines = [
      { id: "diag", label: "On-site assessment", amount: 99 },
      { id: "part", label: "Service materials", amount: 75 },
      laborLine(1.5, rate),
    ];
    scope = [
      "Review the equipment and the issue the homeowner described.",
      "Confirm access, materials, and the labor window before the visit is booked.",
      "Quote stays a free estimate until the owner approves the itemized total.",
    ];
  }

  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return {
    equipment,
    scope,
    estimate: {
      headline,
      lines,
      note: noteFor(trade),
      total,
      label: "Free Estimate",
    },
  };
}

function cloneProfile(profile: OwnerProfile): OwnerProfile {
  return { ...profile, trades: [...profile.trades] };
}

export function readProfile(): OwnerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return cloneProfile(DEFAULT_PROFILE);
    const data = JSON.parse(raw) as Partial<OwnerProfile>;
    const trades = Array.isArray(data.trades)
      ? data.trades.filter((trade): trade is string => typeof trade === "string" && HOMEOWNER_TRADES.includes(trade as HomeownerTrade))
      : [...DEFAULT_PROFILE.trades];
    const labor = Number(data.laborRate);
    return {
      ownerName: typeof data.ownerName === "string" ? data.ownerName : "",
      businessName: typeof data.businessName === "string" ? data.businessName : "",
      phone: typeof data.phone === "string" ? data.phone : "",
      email: typeof data.email === "string" ? data.email : "",
      trades,
      laborRate: Number.isFinite(labor) && labor >= 0 ? labor : DEFAULT_LABOR_RATE,
    };
  } catch {
    return cloneProfile(DEFAULT_PROFILE);
  }
}

export function writeProfile(profile: OwnerProfile) {
  const next = cloneProfile(profile);
  next.laborRate = Number.isFinite(Number(next.laborRate)) ? Math.max(0, Number(next.laborRate)) : DEFAULT_LABOR_RATE;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    /* private mode — the form still works for this visit */
  }
}

function asLines(value: unknown): LineItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((line): line is LineItem => {
      if (!line || typeof line !== "object") return false;
      const item = line as LineItem;
      return typeof item.id === "string" && typeof item.label === "string" && Number.isFinite(Number(item.amount));
    })
    .map((line) => ({ id: line.id, label: line.label, amount: dollars(Number(line.amount)) }));
}

function asSubmission(value: unknown): Submission | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<Submission>;
  if (typeof item.id !== "string" || typeof item.name !== "string" || !item.estimate) return null;
  const lines = asLines(item.estimate.lines);
  if (!lines.length) return null;
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const status = item.status === "approved" ? "approved" : "pending";
  return {
    id: item.id,
    createdAt: Number(item.createdAt) || Date.now(),
    status,
    name: item.name,
    phone: typeof item.phone === "string" ? item.phone : "",
    email: typeof item.email === "string" ? item.email : "",
    address: typeof item.address === "string" ? item.address : "",
    trade: typeof item.trade === "string" ? item.trade : "Home Services",
    issue: typeof item.issue === "string" ? item.issue : "",
    equipment: typeof item.equipment === "string" ? item.equipment : "Home equipment",
    scope: Array.isArray(item.scope) ? item.scope.filter((line): line is string => typeof line === "string") : [],
    photo: typeof item.photo === "string" ? item.photo : null,
    video:
      item.video && typeof item.video === "object"
        ? {
            name: typeof item.video.name === "string" ? item.video.name : "video",
            type: typeof item.video.type === "string" ? item.video.type : "",
            size: Number(item.video.size) || 0,
            duration: item.video.duration == null ? null : Number(item.video.duration),
            thumbnail: typeof item.video.thumbnail === "string" ? item.video.thumbnail : null,
          }
        : null,
    estimate: {
      headline: typeof item.estimate.headline === "string" ? item.estimate.headline : "Free estimate",
      lines,
      note: typeof item.estimate.note === "string" ? item.estimate.note : "",
      total,
      label: "Free Estimate",
    },
    approvedAt: item.approvedAt == null ? null : Number(item.approvedAt),
    booking:
      item.booking && typeof item.booking === "object" && Number.isFinite(Number(item.booking.start))
        ? {
            start: Number(item.booking.start),
            label: typeof item.booking.label === "string" ? item.booking.label : "",
            link: typeof item.booking.link === "string" ? item.booking.link : "",
          }
        : null,
    message: typeof item.message === "string" ? item.message : null,
  };
}

export function readSubmissions(): Submission[] {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.map(asSubmission).filter((item): item is Submission => item !== null);
  } catch {
    return [];
  }
}

function withoutMedia(item: Submission, index: number, dropIndex: number): Submission {
  if (index !== dropIndex) return item;
  return {
    ...item,
    photo: null,
    video: item.video ? { ...item.video, thumbnail: null } : null,
  };
}

/** Persist submissions, shedding media then older rows if the quota is tight. */
export function writeSubmissions(list: Submission[]) {
  let attempt = list.slice(0, 30);
  for (let pass = 0; pass < 48; pass += 1) {
    try {
      localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(attempt));
      return;
    } catch {
      const mediaIndex = attempt.findIndex((item) => item.photo || item.video?.thumbnail);
      if (mediaIndex >= 0) {
        attempt = attempt.map((item, index) => withoutMedia(item, index, mediaIndex));
      } else if (attempt.length > 1) {
        attempt = attempt.slice(0, -1);
      } else {
        try {
          localStorage.removeItem(SUBMISSIONS_KEY);
        } catch {
          /* ignore */
        }
        return;
      }
    }
  }
}

export function broadcastIntake(message: IntakeMessage) {
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  } catch {
    /* BroadcastChannel is unavailable — the storage event still covers other tabs */
  }
}

export function subscribeIntake(listener: () => void) {
  // Defer the read. A storage listener that touches localStorage while the
  // other page is still inside setItem deadlocks the two documents.
  let timer = 0;
  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(listener, 0);
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === SUBMISSIONS_KEY || event.key === null) schedule();
  };
  window.addEventListener("storage", onStorage);
  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => schedule();
  } catch {
    channel = null;
  }
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
}

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

/** Shrink a homeowner photo to a small JPEG data URL so localStorage stays reliable. */
export async function compressPhoto(file: File): Promise<string | null> {
  if (!file.type.startsWith("image/") || file.size > 20_000_000) return null;
  try {
    let source: CanvasImageSource | null = null;
    let width = 0;
    let height = 0;
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file);
        source = bitmap;
        width = bitmap.width;
        height = bitmap.height;
      } catch {
        source = null;
      }
    }
    if (!source) {
      const dataUrl = await readFile(file);
      const image = await loadImage(dataUrl);
      source = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    }
    if (!width || !height) return null;
    const scale = Math.min(1, 960 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    if ("close" in source) (source as { close?: () => void }).close?.();
    let quality = 0.72;
    let url = canvas.toDataURL("image/jpeg", quality);
    while (url.length > PHOTO_CHAR_BUDGET && quality > 0.42) {
      quality -= 0.08;
      url = canvas.toDataURL("image/jpeg", quality);
    }
    return url.startsWith("data:image/") ? url : null;
  } catch {
    return null;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function grabVideoFrame(file: File): Promise<{ duration: number | null; thumbnail: string | null }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("video"));
    });
    const duration = Number.isFinite(video.duration) ? video.duration : null;
    if (video.readyState < 2) {
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
        try {
          video.currentTime = Math.min(0.2, duration ?? 0.2);
        } catch {
          resolve();
        }
      });
    }
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const context = canvas.getContext("2d");
    if (!context) return { duration, thumbnail: null };
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const thumbnail = canvas.toDataURL("image/jpeg", 0.7);
    return { duration, thumbnail: thumbnail.startsWith("data:image/") ? thumbnail : null };
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
  }
}

/** Keep a thumbnail and metadata. The video file itself is never written to localStorage. */
export async function captureVideo(file: File): Promise<VideoMeta> {
  const meta: VideoMeta = {
    name: file.name || "walkthrough.mp4",
    type: file.type || "video/mp4",
    size: file.size,
    duration: null,
    thumbnail: null,
  };
  if (!file.type.startsWith("video/") || file.size > VIDEO_BYTE_CAP) return meta;
  try {
    const frame = await withTimeout(grabVideoFrame(file), 2500);
    return { ...meta, duration: frame.duration, thumbnail: frame.thumbnail };
  } catch {
    return meta;
  }
}

export async function readUpload(file: File | null): Promise<{ photo: string | null; video: VideoMeta | null }> {
  if (!file) return { photo: null, video: null };
  if (file.type.startsWith("image/")) return { photo: await compressPhoto(file), video: null };
  if (file.type.startsWith("video/")) return { photo: null, video: await captureVideo(file) };
  return { photo: null, video: null };
}

function newId() {
  return `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function createSubmission(input: {
  name: string;
  phone: string;
  email: string;
  address: string;
  trade: string;
  issue: string;
  file: File | null;
}): Promise<Submission> {
  const profile = readProfile();
  const built = buildEstimate(input.trade, input.issue, profile.laborRate);
  const media = await readUpload(input.file);
  const submission: Submission = {
    id: newId(),
    createdAt: Date.now(),
    status: "pending",
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    address: input.address.trim(),
    trade: input.trade,
    issue: input.issue.trim(),
    equipment: built.equipment,
    scope: built.scope,
    photo: media.photo,
    video: media.video,
    estimate: built.estimate,
    approvedAt: null,
    booking: null,
    message: null,
  };
  const next = [submission, ...readSubmissions().filter((item) => item.id !== submission.id)];
  writeSubmissions(next);
  broadcastIntake({ type: "upsert", id: submission.id });
  return submission;
}

function bookingStart(now: number) {
  const date = new Date(now);
  date.setHours(14, 0, 0, 0);
  return date.getTime();
}

export function approveSubmission(submission: Submission, edits: { lines: LineItem[]; note: string }, now = Date.now()): Submission {
  const lines = edits.lines.map((line) => ({
    id: line.id,
    label: line.label,
    amount: dollars(Number(line.amount)),
  }));
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const start = bookingStart(now);
  const label = formatWhen(start, now);
  const link = `${window.location.origin}/quote?booking=${encodeURIComponent(submission.id)}`;
  const message = `Official quote approved for ${submission.name}. ${formatMoney(total)} confirmed for ${submission.equipment.toLowerCase()} at ${submission.address}. Booking link: ${link}`;
  return {
    ...submission,
    status: "approved",
    approvedAt: now,
    estimate: {
      ...submission.estimate,
      lines,
      note: edits.note.trim(),
      total,
    },
    booking: { start, label, link },
    message,
  };
}

export function clearSubmissions() {
  writeSubmissions([]);
  broadcastIntake({ type: "clear" });
}
