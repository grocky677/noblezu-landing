import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

type LineStep = {
  kind: "line";
  id: string;
  who: "agent" | "customer";
  text: string;
  clip: string;
  min: number;
  max: number;
};
type WrapStep = { kind: "wrap"; id: string; who: "agent"; text: string; clip: string; min: number; max: number };
type MarkStep = { kind: "intake" | "item" | "total" | "owner" | "approve" | "approved" | "messenger" | "delivered"; min: number };
type Step = LineStep | WrapStep | MarkStep;

const LINES: readonly LineStep[] = [
  {
    kind: "line",
    id: "agent-1",
    who: "agent",
    clip: "/audio/agent-1.mp3",
    text: "Hey, I'm Jet's Visual Intake Agent. Point your camera at the unit and tell me what's going on.",
    min: 3400,
    max: 12000,
  },
  {
    kind: "line",
    id: "customer",
    who: "customer",
    clip: "/audio/customer-1.mp3",
    text: "My AC outside stopped spinning and there's ice building up on the line.",
    min: 2400,
    max: 11000,
  },
  {
    kind: "line",
    id: "agent-2",
    who: "agent",
    clip: "/audio/agent-2.mp3",
    text: "Got it. I can see the frosted suction line and the fan motor isn't turning. I'm putting together a free estimate for you now and sending it to the owner for approval.",
    min: 4600,
    max: 14000,
  },
];

const LAST_LINE = LINES.length - 1;

function lineCursor(index: number) {
  if (index < 0) return -1;
  if (index > LAST_LINE) return LAST_LINE + 1;
  return index;
}

const ITEMS = [
  ["Run capacitor", "$85 – $120"],
  ["Condenser fan motor", "$310 – $390"],
  ["Recovery and labor", "$90 – $110"],
] as const;

const STEPS: readonly Step[] = [
  ...LINES,
  { kind: "intake", min: 520 },
  { kind: "item", min: 480 },
  { kind: "item", min: 480 },
  { kind: "item", min: 480 },
  { kind: "total", min: 3400 },
  { kind: "owner", min: 380 },
  { kind: "approve", min: 3200 },
  { kind: "approved", min: 1800 },
  { kind: "messenger", min: 360 },
  {
    kind: "wrap",
    id: "agent-3",
    who: "agent",
    text: "Good news. The owner just approved your official quote, and I texted it straight to your phone so you can book a time.",
    clip: "/audio/agent-3.mp3",
    min: 4800,
    max: 14000,
  },
  { kind: "delivered", min: 480 },
];

const LAST = STEPS.length - 1;
const CLIPS = ["/audio/agent-1.mp3", "/audio/customer-1.mp3", "/audio/agent-2.mp3", "/audio/agent-3.mp3"];

function stepAt(kind: Step["kind"]) {
  return STEPS.findIndex((step) => step.kind === kind);
}

const INTAKE = stepAt("intake");
const TOTAL = stepAt("total");
const OWNER = stepAt("owner");
const APPROVED = stepAt("approved");
const MESSENGER = stepAt("messenger");
const DELIVERED = stepAt("delivered");

type Phase = "idle" | "playing" | "paused" | "done";

let clipToken = 0;
let player: HTMLAudioElement | null = null;

function sharedPlayer() {
  if (!player) {
    player = new Audio();
    player.preload = "auto";
  }
  return player;
}

/** A few ms of silence, played inside the tap so iPhone Safari unlocks the shared player. */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

let unlocked = false;

/**
 * Must run synchronously inside a user gesture (tap/click). Plays the shared
 * <audio> element once so later clip playback, which can start from timers, is allowed.
 */
function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  const clip = sharedPlayer();
  clip.muted = false;
  clip.volume = 1;
  if (clip.src && !clip.paused) return;
  clip.src = SILENT_WAV;
  const token = clipToken;
  void clip
    .play()
    .then(() => {
      if (token === clipToken && clip.src === SILENT_WAV) clip.pause();
    })
    .catch(() => {
      /* If the browser still refuses, the next tap tries again. */
      unlocked = false;
    });
}

function clipIsOpen() {
  return Boolean(player && player.src && !player.ended && player.currentTime > 0);
}

function haltClip() {
  clipToken += 1;
  if (!player) return;
  player.onended = null;
  player.onerror = null;
  player.pause();
}

function pauseClip() {
  player?.pause();
}

function resumeClip(ondone: () => void) {
  const clip = player;
  if (!clip || !clip.src || clip.ended) {
    ondone();
    return;
  }
  const token = clipToken;
  void clip.play().catch((error: unknown) => {
    if (token !== clipToken) return;
    const name = error instanceof DOMException ? error.name : "";
    if (name === "AbortError") return;
    ondone();
  });
}

function playClip(src: string, ondone: () => void) {
  const clip = sharedPlayer();
  const token = ++clipToken;
  const finish = () => {
    if (token !== clipToken) return;
    ondone();
  };
  clip.onended = finish;
  clip.onerror = finish;
  clip.pause();
  const absolute = new URL(src, window.location.href).href;
  if (clip.src !== absolute) clip.src = src;
  else {
    try {
      clip.currentTime = 0;
    } catch {
      /* The clip is not seekable until metadata loads. */
    }
  }
  void clip.play().catch((error: unknown) => {
    if (token !== clipToken) return;
    const name = error instanceof DOMException ? error.name : "";
    if (name === "AbortError") return;
    finish();
  });
}

function formatClock(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function isSpoken(step: Step): step is LineStep | WrapStep {
  return step.kind === "line" || step.kind === "wrap";
}

function agentSpeaking(step: Step | undefined) {
  if (!step) return false;
  if (step.kind === "wrap") return true;
  return step.kind === "line" && step.who === "agent";
}

function IconPrevious() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconNext() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M8.5 6.2v11.6L18 12 8.5 6.2Z" fill="currentColor" />
    </svg>
  );
}

function IconPause() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M8 6.5v11M16 6.5v11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconReplay() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M19.2 12a7.2 7.2 0 1 1-2.1-5.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M19.4 4.6v4.4h-4.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="check" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Props = {
  onSeen?: () => void;
};

export function MockCall({ onSeen }: Props) {
  const reduced = useReducedMotion();
  const phoneRef = useRef<HTMLDivElement>(null);
  const pipelineRef = useRef<HTMLDivElement>(null);
  const reducedRef = useRef(reduced);
  const voiceRef = useRef(false);
  const pausedRef = useRef(false);
  const genRef = useRef(0);
  const startedRef = useRef(false);
  const stepRef = useRef(-1);
  const speechDoneRef = useRef(true);
  const approvedRef = useRef(false);
  const presentedRef = useRef(false);
  const skipGateRef = useRef(false);
  const onSeenRef = useRef(onSeen);
  reducedRef.current = reduced;
  onSeenRef.current = onSeen;

  const [phase, setPhase] = useState<Phase>("idle");
  const [stepIndex, setStepIndex] = useState(-1);
  const [speaking, setSpeaking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [forced, setForced] = useState(false);
  const [pulsing, setPulsing] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const tray = phoneRef.current?.querySelector<HTMLElement>(".transcript");
    if (!tray) return;
    tray.scrollTop = tray.scrollHeight;
  }, [stepIndex]);

  const reveal = (index: number) => {
    stepRef.current = index;
    setStepIndex(index);
  };

  const hold = async (gen: number, min: number, max: number, spoken: boolean) => {
    let elapsed = 0;
    while (genRef.current === gen) {
      if (pausedRef.current) {
        await delay(40);
        continue;
      }
      const ready = !spoken || speechDoneRef.current || !voiceRef.current;
      if ((ready && elapsed >= min) || elapsed >= max) return true;
      await delay(40);
      elapsed += 40;
    }
    return false;
  };

  const holdPipeline = async (gen: number) => {
    while (genRef.current === gen) {
      if (pausedRef.current) {
        await delay(40);
        continue;
      }
      const node = phoneRef.current ?? pipelineRef.current;
      if (node) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom > 72 && rect.top < window.innerHeight - 72) return true;
      }
      await delay(40);
    }
    return false;
  };

  const holdApprove = async (gen: number, min: number) => {
    let elapsed = 0;
    while (genRef.current === gen) {
      if (approvedRef.current) return true;
      if (pausedRef.current) {
        await delay(40);
        continue;
      }
      if (elapsed >= min) {
        approvedRef.current = true;
        return true;
      }
      await delay(40);
      elapsed += 40;
    }
    return false;
  };

  const playSoon = (gen: number, src: string) => {
    if (genRef.current !== gen || pausedRef.current || !voiceRef.current) return;
    playClip(src, () => {
      if (genRef.current === gen) speechDoneRef.current = true;
    });
  };

  const run = async (gen: number, from: number) => {
    let index = from;
    if (presentedRef.current) {
      presentedRef.current = false;
      skipGateRef.current = false;
      const step = STEPS[index];
      if (!step || genRef.current !== gen) return;
      if (isSpoken(step)) {
        const min = reducedRef.current ? 0 : step.min;
        const max = Math.max(min, reducedRef.current ? 0 : step.max);
        const ok = await hold(gen, min, max, true);
        if (!ok) return;
      }
      index += 1;
    }

    for (; index < STEPS.length; index += 1) {
      if (genRef.current !== gen) return;
      while (pausedRef.current && genRef.current === gen) await delay(40);
      if (genRef.current !== gen) return;

      const step = STEPS[index];
      if (step.kind === "intake") {
        if (skipGateRef.current) {
          skipGateRef.current = false;
        } else {
          const ready = await holdPipeline(gen);
          if (!ready) return;
        }
        while (pausedRef.current && genRef.current === gen) await delay(40);
        if (genRef.current !== gen) return;
      }

      reveal(index);
      const spoken = isSpoken(step);
      const min =
        reducedRef.current ? 0 : step.kind === "wrap" && !voiceRef.current ? 800 : step.min;
      const max = spoken ? Math.max(min, reducedRef.current ? 0 : step.max) : min;

      if (spoken && voiceRef.current) {
        setSpeaking(agentSpeaking(step));
        speechDoneRef.current = false;
        playSoon(gen, step.clip);
      } else {
        setSpeaking(spoken && agentSpeaking(step));
        speechDoneRef.current = true;
      }

      if (step.kind === "approve") {
        const ok = await holdApprove(gen, min);
        if (!ok) return;
        continue;
      }

      const ok = await hold(gen, min, max, spoken);
      if (!ok) return;
    }
    if (genRef.current !== gen) return;
    setSpeaking(false);
    setPhase("done");
  };

  const start = (from: number, voice: boolean, resetTimer: boolean) => {
    const gen = ++genRef.current;
    startedRef.current = true;
    presentedRef.current = false;
    skipGateRef.current = false;
    voiceRef.current = voice;
    pausedRef.current = false;
    approvedRef.current = false;
    setForced(false);
    setPulsing(false);
    setPhase("playing");
    setSpeaking(false);
    speechDoneRef.current = true;
    if (resetTimer) setSeconds(0);
    reveal(from - 1);
    haltClip();
    void run(gen, from);
  };

  useEffect(() => {
    const primed = CLIPS.map((src) => {
      const clip = new Audio();
      clip.preload = "auto";
      clip.src = src;
      return clip;
    });
    return () => {
      primed.forEach((clip) => {
        clip.pause();
        clip.removeAttribute("src");
        clip.load();
      });
    };
  }, []);

  useEffect(() => {
    return () => {
      genRef.current += 1;
      haltClip();
    };
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (reduced) {
      if (!startedRef.current) {
        approvedRef.current = true;
        setForced(true);
        reveal(LAST);
        setPhase("done");
      }
      onSeenRef.current?.();
      return;
    }

    const node = phoneRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      onSeenRef.current?.();
      if (!startedRef.current) start(0, voiceRef.current, true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        onSeenRef.current?.();
        if (!startedRef.current) start(0, voiceRef.current, true);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
    // start is recreated each render and only touches refs plus setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => {
    if (stepIndex !== MESSENGER || reduced) return;
    setPulsing(true);
    const id = window.setTimeout(() => setPulsing(false), 760);
    return () => window.clearTimeout(id);
  }, [stepIndex, reduced]);

  /** First tap on the call (or any control) turns the Cedar voice on; later taps do nothing extra. */
  const enableSound = () => {
    if (voiceRef.current || reducedRef.current) return false;
    unlockAudio();
    voiceRef.current = true;
    setSoundOn(true);
    return true;
  };

  const speakCurrent = (force = false) => {
    const step = STEPS[stepRef.current];
    if (!step || !isSpoken(step)) return;
    if (!force && speechDoneRef.current) return;
    const gen = genRef.current;
    setSpeaking(agentSpeaking(step));
    speechDoneRef.current = false;
    const clip = player;
    const absolute = new URL(step.clip, window.location.href).href;
    if (clip && clip.src === absolute && !clip.ended && clipIsOpen()) {
      resumeClip(() => {
        if (genRef.current === gen) speechDoneRef.current = true;
      });
    } else {
      playClip(step.clip, () => {
        if (genRef.current === gen) speechDoneRef.current = true;
      });
    }
  };

  const onTapCall = () => {
    if (!enableSound()) return;
    if (!startedRef.current) {
      start(0, true, true);
      return;
    }
    // The muted autoplay is running: start the current line's voice in this same tap.
    if (phase !== "paused") speakCurrent(true);
  };

  const onPlay = () => {
    const firstTap = enableSound();
    if (phase === "playing") {
      if (firstTap) {
        // The call was autoplaying muted; this tap turns the voice on instead of pausing.
        speakCurrent(true);
        return;
      }
      pausedRef.current = true;
      setPhase("paused");
      setSpeaking(false);
      pauseClip();
      return;
    }
    if (phase === "paused") {
      pausedRef.current = false;
      setPhase("playing");
      const step = STEPS[stepRef.current];
      if (firstTap && step && isSpoken(step)) {
        speakCurrent(true);
      } else if (step && isSpoken(step) && !speechDoneRef.current && voiceRef.current) {
        setSpeaking(agentSpeaking(step));
        const clip = player;
        const absolute = new URL(step.clip, window.location.href).href;
        const sameClip = Boolean(clip && clip.src === absolute && !clip.ended);
        if (sameClip && clip && !clip.paused) {
          /* A line arrow already started this clip. */
        } else if (sameClip && clipIsOpen()) {
          resumeClip(() => {
            speechDoneRef.current = true;
          });
        } else {
          playClip(step.clip, () => {
            speechDoneRef.current = true;
          });
        }
      }
      return;
    }
    start(0, voiceRef.current, true);
  };

  const onReplay = () => {
    enableSound();
    if (reducedRef.current) {
      genRef.current += 1;
      presentedRef.current = false;
      skipGateRef.current = false;
      haltClip();
      voiceRef.current = false;
      pausedRef.current = false;
      approvedRef.current = true;
      setSpeaking(false);
      setForced(true);
      setPulsing(false);
      reveal(LAST);
      setPhase("done");
      return;
    }
    start(0, voiceRef.current, true);
  };

  const onApprove = () => {
    if (stepRef.current < OWNER || approvedRef.current) return;
    approvedRef.current = true;
    setForced(true);
  };

  const seekLine = (target: number) => {
    const step = STEPS[target];
    if (!step || step.kind !== "line") return;

    if (reducedRef.current) {
      genRef.current += 1;
      presentedRef.current = false;
      skipGateRef.current = false;
      startedRef.current = true;
      pausedRef.current = true;
      approvedRef.current = false;
      speechDoneRef.current = true;
      haltClip();
      setSpeaking(false);
      setForced(false);
      setPulsing(false);
      reveal(target);
      setPhase("paused");
      return;
    }

    const gen = ++genRef.current;
    const keepPaused = pausedRef.current;
    startedRef.current = true;
    presentedRef.current = false;
    skipGateRef.current = false;
    approvedRef.current = false;
    speechDoneRef.current = true;
    setSpeaking(false);
    setForced(false);
    setPulsing(false);
    haltClip();

    if (keepPaused) {
      pausedRef.current = true;
      reveal(target);
      if (voiceRef.current) {
        // Stay paused: the line is shown, and play resumes its voice from the start.
        speechDoneRef.current = false;
      }
      presentedRef.current = true;
      void run(gen, target);
      return;
    }

    pausedRef.current = false;
    setPhase("playing");
    void run(gen, target);
  };

  const enterPipeline = () => {
    if (reducedRef.current) {
      genRef.current += 1;
      presentedRef.current = false;
      skipGateRef.current = false;
      startedRef.current = true;
      pausedRef.current = false;
      approvedRef.current = true;
      speechDoneRef.current = true;
      haltClip();
      setSpeaking(false);
      setForced(true);
      setPulsing(false);
      reveal(LAST);
      setPhase("done");
      return;
    }

    const gen = ++genRef.current;
    startedRef.current = true;
    presentedRef.current = false;
    skipGateRef.current = true;
    pausedRef.current = false;
    approvedRef.current = false;
    speechDoneRef.current = true;
    setSpeaking(false);
    setForced(false);
    setPulsing(false);
    setPhase("playing");
    haltClip();
    void run(gen, INTAKE);
  };

  const onBack = () => {
    enableSound();
    const cursor = lineCursor(stepRef.current);
    if (cursor <= 0) return;
    seekLine(cursor > LAST_LINE ? LAST_LINE : cursor - 1);
  };

  const onForward = () => {
    enableSound();
    const cursor = lineCursor(stepRef.current);
    if (cursor > LAST_LINE) return;
    if (cursor === LAST_LINE) {
      enterPipeline();
      return;
    }
    seekLine(cursor + 1);
  };

  const lines = STEPS.filter(
    (step, index): step is LineStep | WrapStep =>
      index <= stepIndex && (step.kind === "line" || step.kind === "wrap"),
  );
  const itemCount = STEPS.filter((step, index) => step.kind === "item" && index <= stepIndex).length;
  const showQuote = stepIndex >= INTAKE;
  const showTotal = stepIndex >= TOTAL;
  const showOwner = stepIndex >= OWNER;
  const showApproved = forced || stepIndex >= APPROVED;
  const showMessenger = stepIndex >= MESSENGER;
  const showDelivered = stepIndex >= DELIVERED;
  const playing = phase === "playing";
  const cursor = lineCursor(stepIndex);
  const canBack = cursor > 0;
  const canForward = cursor <= LAST_LINE;
  const caption = lines[lines.length - 1];
  const card = showMessenger ? "booking" : showOwner ? "approval" : showQuote ? "estimate" : caption ? "caption" : "idle";

  return (
    <div id="live-call" className="live-call" role="region" aria-labelledby="live-call-heading" data-testid="mock-call" data-call-phase={phase}>
      <h2 id="live-call-heading" className="sr-only">
        Live FaceTime AI visual intake call
      </h2>
      <div className="call-housing">
        <div className="call-housing-glow" aria-hidden="true" />
        <div
          className="phone"
          ref={phoneRef}
          data-testid="phone"
          data-call-card={card}
          data-sound={soundOn ? "on" : "off"}
          onClick={onTapCall}
        >
          <img className="phone-feed" src="/assets/frozen-ac-condenser.jpg" alt="" fetchPriority="high" decoding="async" />
          <div className="phone-scrim" aria-hidden="true" />
          <div className="ft-top">
            <p className="ft-caller" data-testid="facetime-badge">
              Jet AI Agent
            </p>
            <p className="call-timer" data-testid="call-timer">
              {formatClock(seconds)}
            </p>
          </div>
          <div
            className={speaking ? "ft-pip is-speaking" : "ft-pip"}
            data-testid="call-avatar"
            data-speaking={speaking}
            aria-hidden="true"
          >
            <span className="avatar-ring" />
            <span className="avatar-ring" />
            <span className="avatar-ring" />
            <span className="avatar-core">J</span>
          </div>
          <div className="call-transcript sr-only" aria-live="polite" data-testid="call-transcript">
            {lines.length === 0 ? (
              <div className="bubble is-agent transcript-standby">
                <p className="bubble-role">Jet AI</p>
                <p className="bubble-text">Press play for the sample intake.</p>
              </div>
            ) : (
              lines.map((line) => (
                <div
                  key={line.id}
                  className={line.who === "agent" ? "bubble is-agent" : "bubble is-customer"}
                  data-testid={`call-line-${line.id}`}
                >
                  <p className="bubble-role">{line.who === "agent" ? "Jet AI" : "Customer"}</p>
                  <p className="bubble-text">{line.text}</p>
                </div>
              ))
            )}
          </div>
          <div className="call-overlay" ref={pipelineRef} data-testid="pipeline">
            {card === "idle" ? (
              <p className="call-caption" data-testid="call-caption">
                <span>Jet AI</span>
                Press play for the sample intake.
              </p>
            ) : null}
            {card === "caption" && caption ? (
              <p className="call-caption" data-testid="call-caption">
                <span>{caption.who === "agent" ? "Jet AI" : "Customer"}</span>
                {caption.text}
              </p>
            ) : null}
            {card === "estimate" ? (
              <article className="stage stage-estimate" data-testid="quote-stage" aria-labelledby="quote-heading">
                <p className="stage-kicker">AI Agent</p>
                <p className="estimate-badge">Free Estimate</p>
                <h3 id="quote-heading">{showTotal ? "Itemized pricing" : "Pricing the job"}</h3>
                <p className="signals">Frosted suction line · Fan motor seized</p>
                {showTotal ? (
                  <p className="estimate-hero-total" data-testid="estimate-total">
                    <span>Estimate</span>
                    <strong>$485 – $620</strong>
                  </p>
                ) : null}
                <ul className="quote-items">
                  {ITEMS.slice(0, itemCount).map(([name, price]) => (
                    <li key={name} className="quote-item">
                      <span>{name}</span>
                      <span>{price}</span>
                    </li>
                  ))}
                </ul>
                {showTotal ? (
                  <div className="estimate" data-testid="estimate">
                    <p className="estimate-name">Free estimate · Capacitor & fan motor</p>
                    <p className="estimate-price">$485 – $620</p>
                    <p className="stage-status">Free estimate. The owner still approves the official quote.</p>
                  </div>
                ) : (
                  <p className="stage-status">Pricing the job live from the intake.</p>
                )}
              </article>
            ) : null}
            {card === "approval" ? (
              <article className="stage stage-approval" data-testid="owner-stage" aria-labelledby="owner-heading">
                <p className="stage-kicker">Owner desk</p>
                <h3 id="owner-heading">{showApproved ? "Approved" : "Waiting for owner approval"}</h3>
                <p className="estimate-name">Free estimate · Capacitor & fan motor</p>
                <p className="estimate-price estimate-price-sm">$485 – $620</p>
                {showApproved ? (
                  <p className="approved" data-testid="owner-approved">
                    <CheckIcon />
                    Owner approved the official quote
                  </p>
                ) : (
                  <>
                    <p className="stage-status">Approving · waiting on the owner’s desk</p>
                    <div className="approve-meter" aria-hidden="true">
                      <span />
                    </div>
                    <button type="button" className="approve" data-testid="approve-quote" onClick={onApprove}>
                      Approve official quote
                    </button>
                  </>
                )}
              </article>
            ) : null}
            {card === "booking" ? (
              <article
                className={pulsing ? "stage stage-booking is-live" : "stage stage-booking"}
                data-testid="messenger-stage"
                aria-labelledby="messenger-heading"
              >
                <p className="stage-kicker">Official approved quote</p>
                <h3 id="messenger-heading">Quote & booking link sent</h3>
                <p className="estimate-price estimate-price-sm">$485 – $620</p>
                <p className="message" data-testid="call-sms">
                  Official quote approved — $485 to $620. Booking link sent straight to the homeowner’s phone.
                </p>
                <p className="booking-link">Booking link · on their phone</p>
                <p className={showDelivered ? "receipt is-in" : "receipt"} data-testid="delivery-receipt">
                  {showDelivered ? "Texted · Delivered" : "Texting the quote"}
                </p>
              </article>
            ) : null}
          </div>
          {!soundOn && !reduced ? (
            <button
              type="button"
              className="ft-sound-cue"
              data-testid="tap-to-hear"
              onClick={(event) => {
                event.stopPropagation();
                onTapCall();
              }}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4Z" fill="currentColor" />
                <path d="M15.5 9a4 4 0 0 1 0 6M18 6.8a7.2 7.2 0 0 1 0 10.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              Tap to hear
            </button>
          ) : null}
          <div className="call-controls" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="ft-btn"
              data-testid="call-prev"
              aria-label="Previous step"
              disabled={!canBack}
              onClick={onBack}
            >
              <IconPrevious />
            </button>
            <button
              type="button"
              className="ft-btn ft-btn-play"
              data-testid="call-play"
              aria-label={playing ? "Pause" : "Play"}
              aria-pressed={playing}
              onClick={onPlay}
            >
              {playing ? <IconPause /> : <IconPlay />}
            </button>
            <button
              type="button"
              className="ft-btn"
              data-testid="call-next"
              aria-label="Next step"
              disabled={!canForward}
              onClick={onForward}
            >
              <IconNext />
            </button>
            <button type="button" className="ft-btn" data-testid="call-replay" aria-label="Replay" onClick={onReplay}>
              <IconReplay />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
