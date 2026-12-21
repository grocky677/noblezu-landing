/**
 * Shared live-intake contract for the homeowner quote page and the owner dashboard.
 * Both apps are same-origin, so a submission written here shows up on `/dashboard/`.
 *
 * Storage:
 * - `jet_live_submissions_v1` — this browser's own /quote copy. It is not an owner inbox
 *   and is not shown on another visitor's device.
 * - `jet_live_submissions_v1:<ownerId>` — the signed-in owner's cache
 * - `jet_owner_profile` / `jet_owner_profile:<ownerId>` — settings, same split
 * - `BroadcastChannel('jet-live-intake')` — wake an already-open dashboard tab
 *
 * A public /quote submit does not choose an owner. The server maps the calling site
 * to a business. Signed-in calls send the session token and never an owner id.
 */

import { ESTIMATES_URL, EXPORT_URL, PUBLIC_ESTIMATES_URL, ownerFetch } from "./ownerApi";

export const SUBMISSIONS_KEY = "jet_live_submissions_v1";
export const PROFILE_KEY = "jet_owner_profile";
export const CHANNEL_NAME = "jet-live-intake";
export const VISUAL_INTAKE_API = ESTIMATES_URL;

export type OwnerSession = {
  token?: string;
  ownerId?: string;
  ownerName?: string;
  email?: string;
};

const scope = {
  bound: false,
  ownerId: "",
  token: "",
  ownerName: "",
  email: "",
};

function activeOwnerId() {
  return scope.ownerId.trim();
}

/** Unbound quote-page copies stay on the base key. A signed-in owner gets their own key. */
function scopedStorageKey(base: string) {
  const ownerId = activeOwnerId();
  if (!scope.bound || !ownerId) return base;
  return `${base}:${encodeURIComponent(ownerId)}`;
}

function submissionsStorageKey() {
  return scopedStorageKey(SUBMISSIONS_KEY);
}

function profileStorageKey() {
  return scopedStorageKey(PROFILE_KEY);
}

function estimatesCollectionUrl(view?: "active" | "deleted") {
  if (!view) return VISUAL_INTAKE_API;
  const base = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  const url = new URL(VISUAL_INTAKE_API, base);
  url.searchParams.set("view", view);
  return VISUAL_INTAKE_API.startsWith("http") ? url.toString() : `${url.pathname}${url.search}`;
}

function estimateItemUrl(id: string) {
  return `${VISUAL_INTAKE_API}/${encodeURIComponent(id)}`;
}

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

export type CallChapter = {
  id: string;
  label: string;
  seconds: number;
};

export type CallPhoto = {
  url: string;
  label: string;
  timestampSec: number | null;
};

export type CallOverview = {
  headline: string;
  problemSummary: string;
  affectedAreas: string[];
  keyFindings: string[];
  recommendedAction: string;
};

export type NoticeChannel = {
  to: string;
  status: string;
  error?: string;
};

export type QuoteNotification = {
  id: string;
  at: string;
  /** Normalized API type, such as `booking_confirmed` or `quote_approved`. */
  type: string;
  event: string;
  message: string;
  customerName: string;
  businessName: string;
  email: NoticeChannel;
  sms: NoticeChannel;
  estimateId?: string;
};

export type LeadStatus = "pending" | "approved" | "hold" | "completed" | "booked";

export type BookingWindow = "morning" | "afternoon" | "evening";

export type BookingState = "pending" | "requested" | "proposed" | "booked" | "cancelled";

export type EstimateBooking = {
  token: string;
  status: BookingState;
  date: string;
  window?: BookingWindow;
  notes: string;
  bookedAt?: string;
  history: unknown[];
};

export type Submission = {
  id: string;
  createdAt: string;
  status: LeadStatus;
  trade: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  equipment: string;
  issue: string;
  scope: string[];
  lines: EstimateLine[];
  quoteLow?: number | null;
  quoteHigh?: number | null;
  note: string;
  laborRate: number;
  media: MediaAttachment;
  /** Resolved playback URL: videoUrl, media.videoUrl, or recordingUrl. */
  videoUrl?: string;
  recordingUrl?: string;
  chapters?: CallChapter[];
  photos?: CallPhoto[];
  frames?: CallPhoto[];
  overview?: CallOverview;
  summary?: string;
  /** False only when the recording explicitly has no customer / AI audio. */
  hasAudio?: boolean;
  /** Status before the job was marked finished, so it can move back. */
  priorStatus?: "pending" | "approved" | "hold" | "booked";
  notifications?: QuoteNotification[];
  /** Customer visit chosen from the booking link. Absent until the API sends one. */
  booking?: EstimateBooking;
  /** Video MIME type from the API, or inferred from the file URL. */
  videoContentType?: string;
  approvedAt?: string;
  completedAt?: string;
  reopenedAt?: string;
  updatedAt?: string;
  scheduledFor?: string;
  businessName?: string;
  /** Set when the owner moves the lead to Deleted. The row is kept. */
  deletedAt?: string | null;
  /** Set when retention archives the lead. The row is kept. */
  archivedAt?: string | null;
  archiveReason?: "retention" | null;
  restoredAt?: string | null;
};

export function isRetiredSubmission(item: { deletedAt?: string | null; archivedAt?: string | null } | null | undefined) {
  return Boolean(item?.deletedAt || item?.archivedAt);
}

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

function readLifecycle(raw: object) {
  const item = raw as Record<string, unknown>;
  const deletedAt = asString(item.deletedAt).trim();
  const archivedAt = asString(item.archivedAt).trim();
  const restoredAt = asString(item.restoredAt).trim();
  const reason = asString(item.archiveReason).trim();
  return {
    ...(deletedAt ? { deletedAt } : {}),
    ...(archivedAt ? { archivedAt } : {}),
    ...(restoredAt ? { restoredAt } : {}),
    ...(reason === "retention" ? { archiveReason: "retention" as const } : {}),
  };
}

function readPriorStatus(value: unknown): Submission["priorStatus"] | undefined {
  const status = asString(value);
  if (status === "pending" || status === "approved" || status === "hold" || status === "booked") return status;
  return undefined;
}

function normalizeNoticeType(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function readBooking(value: unknown): EstimateBooking | undefined {
  const item = asRecord(value);
  if (!item) return undefined;
  const statusRaw = asString(item.status).trim().toLowerCase();
  if (
    statusRaw !== "pending" &&
    statusRaw !== "requested" &&
    statusRaw !== "proposed" &&
    statusRaw !== "booked" &&
    statusRaw !== "cancelled"
  ) {
    return undefined;
  }
  const windowRaw = asString(item.window).trim().toLowerCase();
  const window: BookingWindow | undefined =
    windowRaw === "morning" || windowRaw === "afternoon" || windowRaw === "evening" ? windowRaw : undefined;
  const dateRaw = asString(item.date).trim();
  const bookedAt = asString(item.bookedAt).trim();
  return {
    token: asString(item.token).trim(),
    status: statusRaw,
    date: /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : "",
    ...(window ? { window } : {}),
    notes: asString(item.notes).trim(),
    ...(bookedAt ? { bookedAt } : {}),
    history: Array.isArray(item.history) ? item.history : [],
  };
}

function readChannel(value: unknown): NoticeChannel {
  if (typeof value === "string") return { to: value.trim(), status: "" };
  if (!value || typeof value !== "object") return { to: "", status: "" };
  const item = value as Record<string, unknown>;
  const to = asString(item.to ?? item.recipient ?? item.address ?? item.phone ?? item.email).trim();
  const status = asString(item.status ?? item.state ?? item.result).trim();
  const error = asString(item.error ?? item.reason).trim();
  return error ? { to, status, error } : { to, status };
}

function readNotification(
  value: unknown,
  index: number,
  context: { name: string; businessName?: string; id: string },
): QuoteNotification | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const message = asString(item.message ?? item.body ?? item.text).trim();
  const email = readChannel(item.email ?? item.emailResult);
  const sms = readChannel(item.sms ?? item.smsResult);
  const typeRaw = asString(item.type).trim();
  const eventRaw = asString(item.event ?? item.title).trim() || typeRaw;
  const typeKey = normalizeNoticeType(typeRaw || eventRaw);
  const bookingNotice = typeKey === "booking_confirmed";
  const inspectionNotice = typeKey === "inspection_invite";
  if (!message && !email.to && !email.status && !sms.to && !sms.status && !bookingNotice && !inspectionNotice) return null;
  const at = asString(item.at ?? item.createdAt ?? item.timestamp ?? item.sentAt).trim() || new Date().toISOString();
  const event = bookingNotice
    ? "Booking confirmed"
    : inspectionNotice
      ? "Inspection invite"
      : !eventRaw || /approv/i.test(eventRaw)
        ? "Quote Approved"
        : eventRaw;
  return {
    id: asString(item.id).trim() || `notice-${context.id}-${index}-${at}`,
    at,
    type: bookingNotice ? "booking_confirmed" : inspectionNotice ? "inspection_invite" : typeKey || "quote_approved",
    event,
    message,
    customerName: asString(item.customerName ?? item.name).trim() || context.name,
    businessName: asString(item.businessName).trim() || context.businessName || "",
    email,
    sms,
    estimateId: context.id,
  };
}

function readNotificationList(
  value: unknown,
  context: { name: string; businessName?: string; id: string },
): QuoteNotification[] {
  if (!Array.isArray(value)) return [];
  const list: QuoteNotification[] = [];
  value.forEach((entry, index) => {
    const notice = readNotification(entry, index, context);
    if (notice) list.push(notice);
  });
  return list;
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
  if (media.kind === "photo" && typeof media.dataUrl === "string" && isMediaRef(media.dataUrl)) {
    return { kind: "photo", name: asString(media.name) || "photo", dataUrl: media.dataUrl };
  }
  if (media.kind === "video") {
    const thumbnail = typeof media.thumbnailDataUrl === "string" && isMediaRef(media.thumbnailDataUrl)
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
  const status = localStatus(asString(item.status));
  if (!status) return null;
  if (typeof item.name !== "string" || typeof item.issue !== "string") return null;
  const scope = Array.isArray(item.scope) ? item.scope.filter((step) => typeof step === "string") : [];
  const priorStatus = readPriorStatus(item.priorStatus);
  const notifications = readNotificationList((item as { notifications?: unknown }).notifications, {
    name: item.name,
    businessName: asString(item.businessName),
    id: item.id,
  });
  const booking = readBooking((item as { booking?: unknown }).booking);
  return withCallMedia(
    {
      id: item.id,
      createdAt: asString(item.createdAt) || new Date().toISOString(),
      status,
      trade: asString(item.trade) || "Home Services",
      name: item.name,
      phone: asString(item.phone),
      email: asString(item.email),
      address: asString(item.address),
      equipment: asString(item.equipment),
      issue: item.issue,
      scope,
      lines: readLines(item.lines),
      quoteLow: typeof item.quoteLow === "number" ? item.quoteLow : null,
      quoteHigh: typeof item.quoteHigh === "number" ? item.quoteHigh : null,
      note: asString(item.note),
      laborRate: Number.isFinite(Number(item.laborRate)) ? Number(item.laborRate) : DEFAULT_PROFILE.laborRate,
      media: readMedia(item.media),
      ...(priorStatus ? { priorStatus } : {}),
      ...(notifications.length ? { notifications } : {}),
      ...(booking ? { booking } : {}),
      ...(asString(item.approvedAt) ? { approvedAt: asString(item.approvedAt) } : {}),
      ...(asString(item.completedAt) ? { completedAt: asString(item.completedAt) } : {}),
      ...(asString(item.reopenedAt) ? { reopenedAt: asString(item.reopenedAt) } : {}),
      ...(asString(item.updatedAt) ? { updatedAt: asString(item.updatedAt) } : {}),
      ...(asString(item.scheduledFor) ? { scheduledFor: asString(item.scheduledFor) } : {}),
      ...(asString(item.businessName) ? { businessName: asString(item.businessName) } : {}),
      ...readLifecycle(item),
    },
    item,
  );
}

function loadFromStorage(): Submission[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(submissionsStorageKey());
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
  const photos = submission.photos?.filter((photo) => !photo.url.startsWith("data:"));
  const next: Submission =
    photos && submission.photos && photos.length !== submission.photos.length ? { ...submission, photos } : submission;
  if (next.media.kind === "photo") {
    return { ...next, media: { kind: "none" } };
  }
  if (next.media.kind === "video") {
    return {
      ...next,
      media: {
        kind: "video",
        name: next.media.name,
        mime: next.media.mime,
        size: next.media.size,
      },
    };
  }
  return next;
}

function persist(list: Submission[]) {
  if (!canUseStorage()) throw new Error("This browser cannot store the estimate.");
  const attempts = [list.slice(0, 40), list.slice(0, 40).map(slimMedia), list.slice(0, 8).map(slimMedia)];
  let saved: Submission[] | null = null;
  let failure: unknown;
  for (const attempt of attempts) {
    try {
      localStorage.setItem(submissionsStorageKey(), JSON.stringify(attempt));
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

function reloadSnapshot() {
  snapshot = loadFromStorage();
  notify();
}

function usableOwner(session?: OwnerSession | null) {
  const ownerId = typeof session?.ownerId === "string" ? session.ownerId.trim() : "";
  // The session cookie is httpOnly, so a bound owner is known by its id only.
  if (!ownerId || ownerId.toLowerCase() === "demo") return null;
  return { ownerId, token: "" };
}

/** Dashboard startup. The quote page does not call this, so a visitor copy stays on this device. */
export function bindOwnerIntake(session?: OwnerSession | null) {
  const usable = usableOwner(session);
  scope.bound = Boolean(usable);
  scope.ownerId = usable?.ownerId ?? "";
  scope.token = usable?.token ?? "";
  scope.ownerName = usable && typeof session?.ownerName === "string" ? session.ownerName : "";
  scope.email = usable && typeof session?.email === "string" ? session.email : "";
  if (!usable) {
    snapshot = [];
    notify();
    return;
  }
  reloadSnapshot();
}

/** Drop the in-memory list when the owner signs out or the session changes. */
export function releaseOwnerIntake() {
  bindOwnerIntake(null);
}

if (typeof window !== "undefined") {
  // Defer the read. Touching localStorage inside the other document's
  // storage event deadlocks the quote page and the dashboard.
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== submissionsStorageKey()) return;
    window.setTimeout(reloadSnapshot, 0);
  });
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => {
        window.setTimeout(reloadSnapshot, 0);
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

export function quoteTotal(submission: { lines: EstimateLine[]; quoteLow?: number | null; quoteHigh?: number | null }) {
  if (typeof submission.quoteLow === "number" && submission.quoteLow > 0) return submission.quoteLow;
  return submission.lines.reduce((sum, line) => sum + (Number.isFinite(line.price) ? line.price : 0), 0);
}

export function quoteRangeLabel(submission: { lines: EstimateLine[]; quoteLow?: number | null; quoteHigh?: number | null; total?: number }) {
  const low = typeof submission.quoteLow === "number" && submission.quoteLow > 0 ? submission.quoteLow : quoteTotal(submission);
  const high = typeof submission.quoteHigh === "number" && submission.quoteHigh > 0 ? submission.quoteHigh : low;
  if (low > 0 && high > low) return `${money(low)} – ${money(high)}`;
  if (low > 0) return money(low);
  return money(0);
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

export type DashboardLine = {
  id: string;
  label: string;
  description: string;
  price: number;
};

export type DashboardEstimate = {
  id: string;
  createdAt: string;
  source: string;
  status: "pending_approval" | "approved" | "hold" | "completed" | "booked";
  trade: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  equipment: string;
  issueTitle: string;
  issueSummary: string;
  urgency: string;
  transcript: string;
  media: Array<{ type: string; url: string; label: string; timestamp: string }>;
  scopeOfWork: string[];
  lineItems: DashboardLine[];
  total: number;
  quoteLow?: number | null;
  quoteHigh?: number | null;
  ownerNote: string;
  approvedAt: string | null;
};

function apiStatus(status: Submission["status"]): DashboardEstimate["status"] {
  if (status === "approved") return "approved";
  if (status === "booked") return "booked";
  if (status === "hold") return "hold";
  if (status === "completed") return "completed";
  return "pending_approval";
}

function localStatus(status: string): Submission["status"] | null {
  if (status === "booked") return "booked";
  if (status === "approved") return "approved";
  if (status === "hold") return "hold";
  if (status === "pending" || status === "pending_approval") return "pending";
  if (status === "completed" || status === "finished" || status === "complete") return "completed";
  return null;
}

function isMediaRef(value: string) {
  return value.startsWith("data:image/") || /^https?:\/\//i.test(value);
}

/** Drop the repeated "Saved frames: Customer photo, …" tail from older intake text. */
export function cleanNarrative(value: string) {
  const withoutFrames = value.replace(/\s*Saved frames:[\s\S]*$/i, "");
  const trimmed = withoutFrames === value ? withoutFrames : withoutFrames.replace(/[\s|—–-]+$/g, "");
  return trimmed.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function httpsMediaUrl(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return /^https:\/\//i.test(trimmed) ? trimmed : "";
}

function looksLikeVideoFile(url: string) {
  return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url);
}

function photoUrl(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.startsWith("data:image/")) return trimmed;
  if (/^https:\/\//i.test(trimmed) && !looksLikeVideoFile(trimmed)) return trimmed;
  return "";
}

function imageRef(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.startsWith("data:image/")) return trimmed;
  if (/^https:\/\//i.test(trimmed) && /\.(png|jpe?g|gif|webp|avif|svg)(\?|#|$)/i.test(trimmed)) return trimmed;
  return "";
}

function readSeconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  const parts = text.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((num) => !Number.isFinite(num) || num < 0)) return null;
  if (parts.length === 2) return nums[0] * 60 + nums[1];
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

const CHAPTER_DEFAULTS: Record<string, number> = {
  arrival: 0,
  equipment: 12,
  issue: 28,
  safety: 41,
};

function normalizeChapter(entry: unknown, index: number): CallChapter | null {
  if (typeof entry === "string") {
    const label = entry.trim();
    if (!label) return null;
    return { id: `chapter-${index}`, label, seconds: CHAPTER_DEFAULTS[label.toLowerCase()] ?? 0 };
  }
  if (!entry || typeof entry !== "object") return null;
  const item = entry as Record<string, unknown>;
  const label = asString(item.label ?? item.title ?? item.name).trim();
  const parsed = readSeconds(item.timestampSec ?? item.seconds ?? item.t ?? item.time ?? item.start ?? item.timestamp);
  if (!label && parsed == null) return null;
  const fallback = label ? CHAPTER_DEFAULTS[label.toLowerCase()] : undefined;
  return {
    id: asString(item.id).trim() || `chapter-${index}`,
    label: label || `Chapter ${index + 1}`,
    seconds: parsed ?? fallback ?? 0,
  };
}

function readChapters(value: unknown): CallChapter[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const chapters: CallChapter[] = [];
  value.forEach((entry, index) => {
    const chapter = normalizeChapter(entry, index);
    if (chapter) chapters.push(chapter);
  });
  return chapters.length ? chapters : undefined;
}

function normalizePhoto(entry: unknown): CallPhoto | null {
  if (typeof entry === "string") {
    const url = photoUrl(entry);
    return url ? { url, label: "Captured photo", timestampSec: null } : null;
  }
  if (!entry || typeof entry !== "object") return null;
  const item = entry as Record<string, unknown>;
  const type = asString(item.type ?? item.kind).toLowerCase();
  if (type.includes("video") || type.includes("recording")) return null;
  const url = photoUrl(item.url) || photoUrl(item.dataUrl) || photoUrl(item.src) || photoUrl(item.image);
  if (!url) return null;
  const label = asString(item.label ?? item.title ?? item.name ?? item.caption).trim() || "Captured photo";
  return {
    url,
    label,
    timestampSec: readSeconds(item.timestampSec ?? item.seconds ?? item.t ?? item.time ?? item.timestamp),
  };
}

function normalizePhotoList(value: unknown): CallPhoto[] {
  if (!Array.isArray(value)) return [];
  const photos: CallPhoto[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const photo = normalizePhoto(entry);
    if (!photo || seen.has(photo.url)) continue;
    seen.add(photo.url);
    photos.push(photo);
  }
  return photos;
}

function firstPhotoList(lists: unknown[]) {
  for (const list of lists) {
    const photos = normalizePhotoList(list);
    if (photos.length) return photos;
  }
  return [];
}

function videoFromMediaList(value: unknown) {
  if (!Array.isArray(value)) return "";
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const type = asString(item.type ?? item.kind).toLowerCase();
    const url = httpsMediaUrl(item.url) || httpsMediaUrl(item.videoUrl) || httpsMediaUrl(item.src);
    if (!url) continue;
    if (type.includes("video") || type.includes("recording") || looksLikeVideoFile(url)) return url;
  }
  return "";
}

function readVideoUrl(raw: Record<string, unknown>, mediaObj: Record<string, unknown> | null) {
  const direct =
    httpsMediaUrl(raw.videoUrl) ||
    httpsMediaUrl(mediaObj?.videoUrl) ||
    httpsMediaUrl(raw.recordingUrl) ||
    httpsMediaUrl(mediaObj?.recordingUrl);
  if (direct) return direct;
  if (mediaObj) {
    const type = asString(mediaObj.type ?? mediaObj.kind).toLowerCase();
    const nested = httpsMediaUrl(mediaObj.url) || httpsMediaUrl(mediaObj.src);
    if (nested && (type.includes("video") || type.includes("recording") || looksLikeVideoFile(nested))) return nested;
  }
  return videoFromMediaList(raw.media);
}

function readPhotoSources(raw: Record<string, unknown>, mediaObj: Record<string, unknown> | null) {
  const direct = firstPhotoList([raw.photos, mediaObj?.photos, raw.frames]);
  if (direct.length) return direct;
  if (!Array.isArray(raw.media)) return [];
  return normalizePhotoList(
    raw.media.filter((entry) => {
      if (!entry || typeof entry !== "object") return true;
      const type = asString((entry as { type?: unknown }).type ?? (entry as { kind?: unknown }).kind).toLowerCase();
      return !type.includes("video") && !type.includes("recording");
    }),
  );
}

function readTextList(value: unknown) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const list: string[] = [];
  for (const entry of value) {
    let text = "";
    if (typeof entry === "string") text = entry.trim();
    else if (entry && typeof entry === "object") {
      const item = entry as Record<string, unknown>;
      text = asString(item.label ?? item.name ?? item.title).trim();
    }
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(text);
  }
  return list;
}

function readOverview(value: unknown): CallOverview | undefined {
  const item = asRecord(value);
  if (!item) return undefined;
  const overview: CallOverview = {
    headline: asString(item.headline).trim(),
    problemSummary: asString(item.problemSummary).trim(),
    affectedAreas: readTextList(item.affectedAreas),
    keyFindings: readTextList(item.keyFindings),
    recommendedAction: asString(item.recommendedAction).trim(),
  };
  if (
    !overview.headline &&
    !overview.problemSummary &&
    !overview.recommendedAction &&
    overview.affectedAreas.length === 0 &&
    overview.keyFindings.length === 0
  ) {
    return undefined;
  }
  return overview;
}

function audioIncluded(raw: Record<string, unknown>, mediaObj: Record<string, unknown> | null) {
  const values = [
    raw.hasAudio,
    raw.audioIncluded,
    raw.includesAudio,
    raw.fullAudio,
    mediaObj?.hasAudio,
    mediaObj?.audioIncluded,
    mediaObj?.includesAudio,
    mediaObj?.fullAudio,
    mediaObj?.audio,
  ];
  for (const value of values) {
    if (value === false || value === "false" || value === "none" || value === "silent") return false;
    if (value === true || value === "true") return true;
  }
  return true;
}

function videoMimeFrom(value: unknown) {
  const text = asString(value).trim().toLowerCase();
  if (!text) return "";
  if (text.includes("webm")) return "video/webm";
  if (text.includes("quicktime") || text.includes("video/mov")) return "video/quicktime";
  if (text.includes("ogg")) return "video/ogg";
  if (text.includes("mp4") || text.includes("m4v") || text.includes("mpeg")) return "video/mp4";
  return "";
}

function extensionMime(url: string) {
  if (/\.webm(\?|#|$)/i.test(url)) return "video/webm";
  if (/\.mov(\?|#|$)/i.test(url)) return "video/quicktime";
  if (/\.ogg(\?|#|$)/i.test(url)) return "video/ogg";
  if (/\.(mp4|m4v)(\?|#|$)/i.test(url)) return "video/mp4";
  return "";
}

function readVideoContentType(raw: Record<string, unknown>, mediaObj: Record<string, unknown> | null, videoUrl: string) {
  const candidates = [
    raw.videoContentType,
    raw.videoMimeType,
    mediaObj?.videoMimeType,
    raw.contentType,
    raw.mimeType,
    raw.mime,
    mediaObj?.contentType,
    mediaObj?.mimeType,
    mediaObj?.mime,
  ];
  for (const candidate of candidates) {
    const mime = videoMimeFrom(candidate);
    if (mime) return mime;
  }
  if (Array.isArray(raw.media)) {
    for (const entry of raw.media) {
      if (!entry || typeof entry !== "object") continue;
      const item = entry as Record<string, unknown>;
      const type = asString(item.type ?? item.kind).toLowerCase();
      const url = httpsMediaUrl(item.url) || httpsMediaUrl(item.videoUrl) || httpsMediaUrl(item.src);
      const isVideo = type.includes("video") || type.includes("recording") || looksLikeVideoFile(url) || (videoUrl && url === videoUrl);
      if (!isVideo) continue;
      const mime = videoMimeFrom(item.contentType ?? item.mimeType ?? item.mime ?? item.type);
      if (mime) return mime;
    }
  }
  return extensionMime(videoUrl);
}

function readCallMedia(raw: Record<string, unknown>) {
  const mediaObj = asRecord(raw.media);
  const videoUrl = readVideoUrl(raw, mediaObj);
  return {
    videoUrl,
    videoContentType: readVideoContentType(raw, mediaObj, videoUrl),
    recordingUrl: httpsMediaUrl(raw.recordingUrl),
    photos: readPhotoSources(raw, mediaObj),
    chapters: readChapters(mediaObj?.chapters) ?? readChapters(raw.chapters),
    hasAudio: audioIncluded(raw, mediaObj),
  };
}

function withCallMedia(base: Submission, raw: object): Submission {
  const record = raw as Record<string, unknown>;
  const call = readCallMedia(record);
  const overview = readOverview(record.overview);
  const summary = cleanNarrative(asString(record.summary).trim() || asString(record.issueSummary).trim());
  const issue = cleanNarrative(base.issue) || "Visual intake";
  const next: Submission = { ...base, issue };
  if (call.videoUrl) {
    next.videoUrl = call.videoUrl;
    next.hasAudio = call.hasAudio;
  }
  if (call.videoContentType) next.videoContentType = call.videoContentType;
  if (call.recordingUrl) next.recordingUrl = call.recordingUrl;
  if (call.photos.length) next.photos = call.photos;
  if (call.chapters) next.chapters = call.chapters;
  if (overview) next.overview = overview;
  if (summary && summary !== issue && !issue.includes(summary)) next.summary = summary;
  return next;
}

export function toDashboardEstimate(submission: Submission): DashboardEstimate {
  const media: DashboardEstimate["media"] = [];
  if (submission.media.kind === "photo") {
    media.push({
      type: "photo",
      url: submission.media.dataUrl,
      label: submission.media.name,
      timestamp: submission.createdAt,
    });
  } else if (submission.media.kind === "video") {
    media.push({
      type: "video",
      url: submission.media.thumbnailDataUrl ?? "",
      label: submission.media.name,
      timestamp: submission.createdAt,
    });
  }
  const title = submission.issue.split("\n")[0].slice(0, 140);
  return {
    id: submission.id,
    createdAt: submission.createdAt,
    source: "quote",
    status: apiStatus(submission.status),
    trade: submission.trade,
    customerName: submission.name,
    phone: submission.phone,
    email: submission.email,
    address: submission.address,
    equipment: submission.equipment,
    issueTitle: title,
    issueSummary: submission.issue,
    urgency: "normal",
    transcript: "",
    media,
    scopeOfWork: [...submission.scope],
    lineItems: submission.lines.map((line) => ({
      id: line.id,
      label: line.label,
      description: line.detail,
      price: line.price,
    })),
    total: quoteTotal(submission),
    quoteLow: typeof submission.quoteLow === "number" ? submission.quoteLow : quoteTotal(submission),
    quoteHigh: typeof submission.quoteHigh === "number" ? submission.quoteHigh : quoteTotal(submission),
    ownerNote: submission.note,
    approvedAt: submission.approvedAt ?? null,
  };
}

export function fromDashboardEstimate(value: unknown): Submission | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<DashboardEstimate>;
  if (typeof item.id !== "string" || !item.id) return null;
  const status = localStatus(asString(item.status));
  if (!status) return null;
  const raw = value as Record<string, unknown>;
  const name = asString(item.customerName).trim() || asString(raw.name).trim();
  const title = asString(item.issueTitle).trim() || asString(raw.issue).trim();
  const summary = asString(item.issueSummary).trim() || asString(raw.summary).trim();
  const issue = summary && title && summary !== title ? `${title} — ${summary}` : summary || title;
  if (!name || !issue) return null;
  const lines: EstimateLine[] = [];
  if (Array.isArray(item.lineItems)) {
    for (const line of item.lineItems) {
      if (!line || typeof line !== "object") continue;
      const label = asString(line.label).trim();
      if (!label) continue;
      const price = Number(line.price);
      lines.push({
        id: asString(line.id) || makeId(),
        label,
        detail: asString(line.description),
        price: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
      });
    }
  }
  const quoteLowRaw = Number(raw.quoteLow);
  const quoteHighRaw = Number(raw.quoteHigh);
  const quoteLow = Number.isFinite(quoteLowRaw) && quoteLowRaw > 0 ? Math.round(quoteLowRaw) : null;
  const quoteHigh = Number.isFinite(quoteHighRaw) && quoteHighRaw > 0 ? Math.round(quoteHighRaw) : null;
  if (lines.length === 0 && Number.isFinite(Number(item.total)) && Number(item.total) > 0) {
    lines.push({
      id: "total",
      label: "Free estimate",
      detail: "",
      price: Math.max(0, Math.round(Number(item.total))),
    });
  } else if (lines.length === 0 && quoteLow) {
    lines.push({
      id: "total",
      label: "Free estimate",
      detail: "",
      price: quoteLow,
    });
  }
  const remoteMedia = Array.isArray(item.media) ? item.media : [];
  const first = remoteMedia.find((entry) => entry && typeof entry.url === "string" && entry.url);
  let media: MediaAttachment = { kind: "none" };
  if (first && typeof first.url === "string") {
    const type = asString(first.type).toLowerCase();
    const poster = imageRef((first as { thumbnailUrl?: unknown; poster?: unknown }).thumbnailUrl) || imageRef((first as { poster?: unknown }).poster);
    if (type.includes("video") || looksLikeVideoFile(first.url)) {
      media = {
        kind: "video",
        name: asString(first.label) || "video",
        mime: readVideoContentType(raw, asRecord(raw.media), first.url) || extensionMime(first.url) || "video/mp4",
        size: 0,
        ...(poster ? { thumbnailDataUrl: poster } : {}),
      };
    } else {
      const still = photoUrl(first.url);
      if (still) media = { kind: "photo", name: asString(first.label) || "photo", dataUrl: still };
    }
  }
  const scope = Array.isArray(item.scopeOfWork) ? item.scopeOfWork.filter((step) => typeof step === "string") : [];
  const approvedAt = asString(item.approvedAt);
  const businessName = asString(raw.businessName);
  const priorStatus = readPriorStatus(raw.priorStatus);
  const notifications = readNotificationList(raw.notifications, { name, businessName, id: item.id });
  const booking = readBooking(raw.booking);
  return withCallMedia(
    {
      id: item.id,
      createdAt: asString(item.createdAt) || new Date().toISOString(),
      status,
      trade: asString(item.trade) || "Home Services",
      name,
      phone: asString(item.phone) || asString(raw.customerPhone),
      email: asString(item.email) || asString(raw.customerEmail),
      address: asString(item.address),
      equipment: asString(item.equipment),
      issue,
      scope,
      lines,
      quoteLow: quoteLow ?? (Number(item.total) > 0 ? Math.round(Number(item.total)) : null),
      quoteHigh: quoteHigh ?? quoteLow ?? (Number(item.total) > 0 ? Math.round(Number(item.total)) : null),
      note: asString(item.ownerNote),
      laborRate: DEFAULT_PROFILE.laborRate,
      media,
      ...(priorStatus ? { priorStatus } : {}),
      ...(notifications.length ? { notifications } : {}),
      ...(booking ? { booking } : {}),
      ...(approvedAt ? { approvedAt } : {}),
      ...(asString(raw.completedAt) ? { completedAt: asString(raw.completedAt) } : {}),
      ...(asString(raw.reopenedAt) ? { reopenedAt: asString(raw.reopenedAt) } : {}),
      ...(asString(raw.updatedAt) ? { updatedAt: asString(raw.updatedAt) } : {}),
      ...(businessName ? { businessName } : {}),
      ...readLifecycle(raw),
    },
    raw,
  );
}

function sendEstimate(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown, authorize = false): Promise<unknown> {
  if (typeof fetch !== "function") return Promise.resolve(null);
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return ownerFetch(url, {
    method,
    token: authorize ? scope.token : undefined,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
    .then(async (response) => {
      const text = await response.text().catch(() => "");
      if (!response.ok) return null;
      if (!text) return { ok: true };
      try {
        return JSON.parse(text) as unknown;
      } catch {
        return { ok: true };
      }
    })
    .catch(() => null);
}

export type PublicLeadFields = {
  textConsent: boolean;
  textConsentText: string;
  recordingConsent: boolean;
  hp_company_site: string;
  formToken: string;
};

export function publishEstimate(submission: Submission, extras?: PublicLeadFields) {
  const estimate: Record<string, unknown> = { ...toDashboardEstimate(submission) };
  if (!scope.bound && extras) {
    estimate.textConsent = extras.textConsent;
    estimate.textConsentText = extras.textConsentText;
    estimate.recordingConsent = extras.recordingConsent;
    estimate.hp_company_site = extras.hp_company_site;
    estimate.formToken = extras.formToken;
  }
  return sendEstimate(scope.bound ? VISUAL_INTAKE_API : PUBLIC_ESTIMATES_URL, "POST", estimate, scope.bound);
}

/** Saves a quote on this device after the server has accepted it. Does not post again. */
export function rememberSubmission(submission: Submission) {
  const next = [submission, ...getSubmissionsSnapshot().filter((item) => item.id !== submission.id)];
  return persist(next);
}

export function patchEstimate(submission: Submission, options?: { sendNotification?: boolean }) {
  const estimate = toDashboardEstimate(submission);
  const body: Record<string, unknown> = {
    status: estimate.status,
    lineItems: estimate.lineItems,
    total: estimate.total,
    quoteLow: estimate.quoteLow,
    quoteHigh: estimate.quoteHigh,
    ownerNote: estimate.ownerNote,
    approvedAt: estimate.approvedAt,
  };
  if (options?.sendNotification) {
    body.sendNotification = true;
    body.amount = estimate.total;
  }
  return sendEstimate(estimateItemUrl(submission.id), "PATCH", body, true);
}

export function deleteRemoteEstimates() {
  return sendEstimate(VISUAL_INTAKE_API, "DELETE", undefined, true);
}

function stampDeleted(id: string, deletedAt: string, fallback?: Submission) {
  return replaceSubmission(id, fallback, (item) => ({ ...item, deletedAt, updatedAt: deletedAt }));
}

/**
 * Soft-deletes one lead. The row stays, with deletedAt set.
 * A network failure marks the local copy deleted so it can be recovered later.
 * An HTTP error does not change the local copy.
 */
export async function deleteSubmission(id: string, fallback?: Submission): Promise<boolean> {
  const localStamp = new Date().toISOString();
  try {
    const response = await ownerFetch(estimateItemUrl(id), {
      method: "DELETE",
      token: scope.token || undefined,
    });
    if (!response.ok) return false;
    const data = (await response.json().catch(() => null)) as { deletedAt?: unknown } | null;
    const deletedAt = typeof data?.deletedAt === "string" && data.deletedAt.trim() ? data.deletedAt : localStamp;
    stampDeleted(id, deletedAt, fallback);
    return true;
  } catch {
    stampDeleted(id, localStamp, fallback);
    return true;
  }
}

export async function recoverSubmission(
  id: string,
  fallback?: Submission,
): Promise<{ ok: true; submission: Submission } | { ok: false; status: number; message: string }> {
  try {
    const response = await ownerFetch(`${estimateItemUrl(id)}/recover`, {
      method: "POST",
      token: scope.token || undefined,
    });
    if (response.status === 404) return { ok: false, status: 404, message: "That lead is not in Deleted." };
    if (response.status === 409) {
      return { ok: false, status: 409, message: "That lead is already active, so it was not recovered." };
    }
    if (!response.ok) return { ok: false, status: response.status, message: "Could not recover this lead. Try again." };
    const data = (await response.json().catch(() => null)) as { estimate?: unknown } | null;
    const fromServer = fromDashboardEstimate(data?.estimate ?? data);
    const restoredAt = new Date().toISOString();
    const saved = replaceSubmission(id, fallback ?? fromServer ?? undefined, (item) => {
      const base = fromServer && fromServer.id === id ? { ...item, ...fromServer } : { ...item };
      delete base.deletedAt;
      delete base.archivedAt;
      delete base.archiveReason;
      return { ...base, restoredAt: fromServer?.restoredAt || restoredAt, updatedAt: restoredAt };
    });
    if (!saved) return { ok: false, status: 404, message: "That lead is not in Deleted." };
    return { ok: true, submission: saved };
  } catch {
    return { ok: false, status: 0, message: "Could not recover this lead. Check the connection and try again." };
  }
}

function exportFilename(header: string | null, format: "csv" | "json") {
  const fallback = `jet-leads-${new Date().toISOString().slice(0, 10)}.${format}`;
  if (!header) return fallback;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim());
    } catch {
      return encoded[1].trim();
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || fallback;
}

export async function exportOwnerData(options: {
  format: "csv" | "json";
  includeLeads: boolean;
  includeRecordings: boolean;
  includeDeleted: boolean;
}): Promise<{ ok: true; filename: string; blob: Blob } | { ok: false; message: string }> {
  const parts = [options.includeLeads ? "leads" : "", options.includeRecordings ? "recordings" : ""].filter(Boolean);
  if (parts.length === 0) return { ok: false, message: "Choose leads, recording links, or both." };
  const url = new URL(EXPORT_URL);
  url.searchParams.set("format", options.format);
  url.searchParams.set("include", parts.join(","));
  url.searchParams.set("deleted", options.includeDeleted ? "1" : "0");
  try {
    const response = await ownerFetch(url.toString(), {
      cache: "no-store",
      token: scope.token || undefined,
    });
    if (!response.ok) return { ok: false, message: "The export did not download. Try again." };
    const blob = await response.blob();
    return { ok: true, filename: exportFilename(response.headers.get("Content-Disposition"), options.format), blob };
  } catch {
    return { ok: false, message: "The export did not download. Check the connection and try again." };
  }
}

/** Sets booking.status to cancelled. The rest of the lead stays. */
export async function cancelBooking(id: string, fallback?: Submission): Promise<Submission | null> {
  const payload = await sendEstimate(
    estimateItemUrl(id),
    "PATCH",
    { booking: { status: "cancelled" } },
    true,
  );
  if (payload == null) return null;
  const root = asRecord(payload);
  const fromServer = fromDashboardEstimate(root?.estimate ?? payload);
  const stamp = new Date().toISOString();
  return replaceSubmission(id, fallback, (item) => {
    if (fromServer && fromServer.id === id && fromServer.booking) {
      return { ...item, ...fromServer, updatedAt: fromServer.updatedAt || stamp };
    }
    const current = item.booking;
    return {
      ...item,
      booking: current
        ? { ...current, status: "cancelled" }
        : { token: "", status: "cancelled", date: "", notes: "", history: [] },
      updatedAt: stamp,
    };
  });
}

/** Null means the request failed. An empty array is a real empty desk. */
let remoteSessionLost = false;

/** True after the API answered 401: the owner's session is gone, so stop polling. */
export function ownerSessionLost(): boolean {
  return remoteSessionLost;
}

export async function fetchRemoteEstimates(view: "active" | "deleted" = "active"): Promise<Submission[] | null> {
  if (typeof fetch !== "function") return null;
  try {
    const response = await ownerFetch(estimatesCollectionUrl(view), {
      cache: "no-store",
      token: scope.token || undefined,
    });
    if (response.status === 401) remoteSessionLost = true;
    if (!response.ok) return null;
    remoteSessionLost = false;
    const data = (await response.json()) as { estimates?: unknown };
    if (!data || !Array.isArray(data.estimates)) return null;
    return data.estimates.flatMap((item) => {
      const submission = fromDashboardEstimate(item);
      return submission ? [submission] : [];
    });
  } catch {
    return null;
  }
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

function freshProfile(): OwnerProfile {
  const personal = scope.bound && Boolean(activeOwnerId());
  return {
    ...DEFAULT_PROFILE,
    trades: [...DEFAULT_PROFILE.trades],
    ownerName: personal ? scope.ownerName.slice(0, 80) : DEFAULT_PROFILE.ownerName,
    email: personal ? scope.email.slice(0, 120) : DEFAULT_PROFILE.email,
  };
}

export function loadProfile(): OwnerProfile {
  const fallback = freshProfile();
  if (!canUseStorage()) return fallback;
  try {
    const raw = localStorage.getItem(profileStorageKey());
    if (!raw) return fallback;
    return sanitizeProfile(JSON.parse(raw) as Partial<OwnerProfile>);
  } catch {
    return fallback;
  }
}

export function saveProfile(profile: OwnerProfile) {
  const clean = sanitizeProfile(profile);
  if (canUseStorage()) {
    try {
      localStorage.setItem(profileStorageKey(), JSON.stringify(clean));
    } catch {
      /* keep the in-memory edit even if storage is full */
    }
  }
  return clean;
}

export function clearSubmissions() {
  const deletedAt = new Date().toISOString();
  const next = getSubmissionsSnapshot().map((item) =>
    item.deletedAt || item.archivedAt ? item : { ...item, deletedAt, updatedAt: deletedAt },
  );
  if (canUseStorage()) {
    try {
      localStorage.setItem(submissionsStorageKey(), JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  snapshot = next;
  notify();
  broadcast();
  deleteRemoteEstimates();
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
  const saved = persist(next);
  publishEstimate(submission);
  return saved;
}

function visitOnToday(from = new Date()) {
  const date = new Date(from);
  const hour = Math.min(17, Math.max(8, date.getHours()));
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function replaceSubmission(id: string, fallback: Submission | undefined, edit: (item: Submission) => Submission): Submission | null {
  const current = getSubmissionsSnapshot();
  const source = current.some((item) => item.id === id) || !fallback ? current : [fallback, ...current];
  const index = source.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const updated = edit(source[index]);
  const next = source.slice();
  next[index] = updated;
  persist(next);
  return updated;
}

function applyDecision(
  id: string,
  status: "approved" | "hold",
  lines: EstimateLine[],
  note: string,
  fallback?: Submission,
  range?: { quoteLow?: number | null; quoteHigh?: number | null },
) {
  const profile = loadProfile();
  const stamp = new Date().toISOString();
  return replaceSubmission(id, fallback, (item) => {
    const cleanLines = readLines(lines);
    const cleanNote = note.slice(0, 800);
    const quoteLow = typeof range?.quoteLow === "number" ? range.quoteLow : item.quoteLow;
    const quoteHigh = typeof range?.quoteHigh === "number" ? range.quoteHigh : item.quoteHigh;
    if (status === "hold") {
      const next: Submission = { ...item, lines: cleanLines, note: cleanNote, quoteLow, quoteHigh, status: "hold", updatedAt: stamp };
      delete next.approvedAt;
      return next;
    }
    return {
      ...item,
      lines: cleanLines,
      quoteLow,
      quoteHigh,
      note: cleanNote,
      status: "approved",
      approvedAt: stamp,
      updatedAt: stamp,
      scheduledFor: item.scheduledFor || visitOnToday(),
      businessName: profile.businessName,
    };
  });
}

function notificationFromPayload(payload: unknown, submission: Submission) {
  const root = asRecord(payload);
  if (!root) return null;
  const estimate = asRecord(root.estimate);
  const source =
    asRecord(root.notificationResult) ??
    asRecord(root.notification) ??
    (estimate ? asRecord(estimate.notificationResult) : null) ??
    (root.message || root.email || root.sms ? root : null);
  if (!source) return null;
  return readNotification(source, submission.notifications?.length ?? 0, {
    name: submission.name,
    businessName: submission.businessName,
    id: submission.id,
  });
}

function attachNotification(id: string, notification: QuoteNotification) {
  return replaceSubmission(id, undefined, (item) => {
    const existing = item.notifications ?? [];
    const key = `${notification.message}|${notification.email.to}|${notification.sms.to}|${notification.email.status}|${notification.sms.status}`;
    const duplicate = existing.some(
      (entry) => `${entry.message}|${entry.email.to}|${entry.sms.to}|${entry.email.status}|${entry.sms.status}` === key,
    );
    if (duplicate) return item;
    return { ...item, notifications: [notification, ...existing] };
  });
}

export type ApprovalResult = {
  submission: Submission;
  notificationResult: QuoteNotification | null;
};

export async function approveSubmission(
  id: string,
  lines: EstimateLine[],
  note: string,
  fallback?: Submission,
  range?: { quoteLow?: number | null; quoteHigh?: number | null },
): Promise<ApprovalResult | null> {
  const updated = applyDecision(id, "approved", lines, note, fallback, range);
  if (!updated) return null;
  const payload = await patchEstimate(updated, { sendNotification: true });
  const direct = notificationFromPayload(payload, updated);
  const root = asRecord(payload);
  const estimate = root ? asRecord(root.estimate) ?? root : null;
  const logged = estimate
    ? readNotificationList(estimate.notifications, {
        name: updated.name,
        businessName: updated.businessName,
        id: updated.id,
      })
    : [];
  const incoming = direct ? [direct, ...logged] : logged;
  let saved: Submission | null = updated;
  for (const notice of incoming) {
    saved = attachNotification(updated.id, notice) ?? saved;
  }
  return { submission: saved ?? updated, notificationResult: direct ?? incoming[0] ?? null };
}

export async function holdSubmission(
  id: string,
  lines: EstimateLine[],
  note: string,
  fallback?: Submission,
  range?: { quoteLow?: number | null; quoteHigh?: number | null },
): Promise<ApprovalResult | null> {
  const updated = applyDecision(id, "hold", lines, note, fallback, range);
  if (!updated) return null;
  const payload = await patchEstimate(updated);
  const direct = notificationFromPayload(payload, updated);
  const root = asRecord(payload);
  const estimate = root ? asRecord(root.estimate) ?? root : null;
  const logged = estimate
    ? readNotificationList(estimate.notifications, {
        name: updated.name,
        businessName: updated.businessName,
        id: updated.id,
      })
    : [];
  const incoming = direct ? [direct, ...logged] : logged;
  let saved: Submission | null = updated;
  for (const notice of incoming) {
    saved = attachNotification(updated.id, notice) ?? saved;
  }
  return { submission: saved ?? updated, notificationResult: direct ?? incoming[0] ?? null };
}

export function completeSubmission(id: string, fallback?: Submission) {
  const stamp = new Date().toISOString();
  const updated = replaceSubmission(id, fallback, (item) => ({
    ...item,
    priorStatus:
      item.status === "pending" || item.status === "approved" || item.status === "hold" || item.status === "booked"
        ? item.status
        : item.priorStatus,
    status: "completed",
    completedAt: stamp,
    updatedAt: stamp,
  }));
  if (updated) void patchEstimate(updated);
  return updated;
}

export function reopenSubmission(id: string, fallback?: Submission) {
  const stamp = new Date().toISOString();
  const updated = replaceSubmission(id, fallback, (item) => {
    const prior = item.priorStatus;
    const status = prior === "pending" || prior === "hold" || prior === "approved" || prior === "booked" ? prior : "approved";
    const next: Submission = { ...item, status, reopenedAt: stamp, updatedAt: stamp };
    delete next.completedAt;
    return next;
  });
  if (updated) void patchEstimate(updated);
  return updated;
}

/** Apply a status the owner advisor already saved on the server. Does not notify the customer. */
export function adoptRemoteStatus(id: string, status: string, fallback?: Submission, note?: string) {
  const local = localStatus(status);
  if (!local) return null;
  const stamp = new Date().toISOString();
  return replaceSubmission(id, fallback, (item) => {
    const next: Submission = {
      ...item,
      status: local,
      updatedAt: stamp,
      ...(typeof note === "string" && note.trim() ? { note: note.trim().slice(0, 800) } : {}),
    };
    if (local === "completed") {
      next.completedAt = item.completedAt || stamp;
      if (item.status === "pending" || item.status === "approved" || item.status === "hold" || item.status === "booked") {
        next.priorStatus = item.status;
      }
    } else {
      delete next.completedAt;
    }
    if (local === "approved" && !next.approvedAt) next.approvedAt = stamp;
    return next;
  });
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
