import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

type SpokenStep = {
  type: "agent" | "customer";
  id: string;
  text: string;
  clip: string;
  min: number;
  max: number;
};
type AgentStep = SpokenStep & { type: "agent" };
type CustomerStep = SpokenStep & { type: "customer" };
type QuoteStep = { type: "quote"; phase: "estimate" | "sent" | "approved"; min: number };
type SmsStep = { type: "sms"; min: number };
type Step = AgentStep | CustomerStep | QuoteStep | SmsStep;

const STEPS: readonly Step[] = [
  {
    type: "agent",
    id: "agent-1",
    clip: "/audio/agent-1.mp3",
    text: "Hey, I'm Noblezu's intake agent. Point your camera at the unit and tell me what's going on.",
    min: 3400,
    max: 12000,
  },
  {
    type: "customer",
    id: "customer",
    clip: "/audio/customer-1.mp3",
    text: "My AC outside stopped spinning and there's ice building up on the line.",
    min: 2400,
    max: 11000,
  },
  {
    type: "agent",
    id: "agent-2",
    clip: "/audio/agent-2.mp3",
    text: "Got it — I can see the frosted suction line and the fan motor isn't turning. Give me two seconds to price that out for you.",
    min: 4600,
    max: 14000,
  },
  { type: "quote", phase: "estimate", min: 1300 },
  { type: "quote", phase: "sent", min: 1200 },
  { type: "quote", phase: "approved", min: 1400 },
  {
    type: "agent",
    id: "agent-3",
    clip: "/audio/agent-3.mp3",
    text: "You're all set. The owner just approved your quote and I texted it straight to your phone so you can book a time.",
    min: 4800,
    max: 14000,
  },
  { type: "sms", min: 700 },
];

const LAST = STEPS.length - 1;
const CLIPS = STEPS.filter((step): step is SpokenStep => step.type === "agent" || step.type === "customer").map(
  (step) => step.clip,
);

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

type Props = {
  onSeen?: () => void;
};

export function MockCall({ onSeen }: Props) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const reducedRef = useRef(reduced);
  const voiceRef = useRef(false);
  const pausedRef = useRef(false);
  const genRef = useRef(0);
  const startedRef = useRef(false);
  const stepRef = useRef(-1);
  const speechDoneRef = useRef(true);
  const onSeenRef = useRef(onSeen);
  reducedRef.current = reduced;
  onSeenRef.current = onSeen;

  const [phase, setPhase] = useState<Phase>("idle");
  const [voiceOn, setVoiceOn] = useState(false);
  const [stepIndex, setStepIndex] = useState(-1);
  const [speaking, setSpeaking] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const reveal = (index: number) => {
    stepRef.current = index;
    setStepIndex(index);
  };

  const waitStep = async (gen: number, min: number, max: number) => {
    let elapsed = 0;
    while (genRef.current === gen) {
      if (pausedRef.current) {
        await delay(40);
        continue;
      }
      const speechDone = speechDoneRef.current || !voiceRef.current;
      if ((speechDone && elapsed >= min) || elapsed >= max) return true;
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
    for (let index = from; index < STEPS.length; index += 1) {
      if (genRef.current !== gen) return;
      while (pausedRef.current && genRef.current === gen) await delay(40);
      if (genRef.current !== gen) return;

      const step = STEPS[index];
      reveal(index);
      const min = reducedRef.current ? 0 : "min" in step ? step.min : 0;
      const max =
        step.type === "agent" || step.type === "customer"
          ? Math.max(min, reducedRef.current ? 22000 : step.max)
          : min;

      if (step.type === "agent" || step.type === "customer") {
        if (voiceRef.current) {
          setSpeaking(step.type === "agent");
          speechDoneRef.current = false;
          playSoon(gen, step.clip);
        } else {
          setSpeaking(false);
          speechDoneRef.current = true;
        }
      } else {
        setSpeaking(false);
        speechDoneRef.current = true;
      }

      const ok = await waitStep(gen, min, max);
      if (!ok) return;
    }
    if (genRef.current !== gen) return;
    setSpeaking(false);
    setPhase("done");
  };

  const start = (from: number, voice: boolean, resetTimer: boolean) => {
    const gen = ++genRef.current;
    startedRef.current = true;
    voiceRef.current = voice;
    pausedRef.current = false;
    setVoiceOn(voice);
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
        reveal(LAST);
        setPhase("done");
      }
      onSeenRef.current?.();
      return;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      onSeenRef.current?.();
      if (!startedRef.current) start(0, false, true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        onSeenRef.current?.();
        if (!startedRef.current) start(0, false, true);
      },
      { threshold: 0.28 },
    );
    observer.observe(node);
    return () => observer.disconnect();
    // start is recreated each render and only touches refs plus setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const onPlay = () => {
    if (phase === "playing" && voiceRef.current) {
      pausedRef.current = true;
      setPhase("paused");
      setSpeaking(false);
      pauseClip();
      return;
    }
    if (phase === "paused") {
      pausedRef.current = false;
      voiceRef.current = true;
      setVoiceOn(true);
      setPhase("playing");
      const step = STEPS[stepRef.current];
      if ((step?.type === "agent" || step?.type === "customer") && !speechDoneRef.current) {
        setSpeaking(step.type === "agent");
        if (clipIsOpen()) {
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
    start(0, true, true);
  };

  const onVoice = () => {
    if (voiceRef.current) {
      voiceRef.current = false;
      setVoiceOn(false);
      setSpeaking(false);
      speechDoneRef.current = true;
      haltClip();
      return;
    }
    if (phase === "paused") {
      voiceRef.current = true;
      setVoiceOn(true);
      return;
    }
    start(0, true, true);
  };

  const onReplay = () => {
    start(0, voiceRef.current, true);
  };

  const lines = STEPS.filter(
    (step): step is AgentStep | CustomerStep =>
      (step.type === "agent" || step.type === "customer") && STEPS.indexOf(step) <= stepIndex,
  );
  const quotePhase =
    stepIndex >= 5 ? "approved" : stepIndex >= 4 ? "sent" : stepIndex >= 3 ? "estimate" : null;
  const showSms = stepIndex >= 7;
  const playLabel = phase === "playing" && voiceOn ? "Pause" : "Play live call";
  const live = phase === "playing" || phase === "paused" || phase === "done";

  return (
    <section
      ref={sectionRef}
      id="live-call"
      className="live-call"
      aria-labelledby="live-call-heading"
      data-testid="mock-call"
      data-call-phase={phase}
    >
      <h2 id="live-call-heading" className="sr-only">
        Live FaceTime AI visual intake call
      </h2>
      <div className="phone" data-testid="phone">
        <div className="call-head">
          <span className={live ? "live-dot is-live" : "live-dot"} data-testid="call-dot" />
          <p className="call-name">NOBLEZU AI</p>
          <p className="call-timer" data-testid="call-timer">
            {formatClock(seconds)}
          </p>
        </div>
        <div className="finder" aria-hidden="true">
          <span className="br br-tl" />
          <span className="br br-tr" />
          <span className="br br-bl" />
          <span className="br br-br" />
          <p className="finder-label">VISUAL INTAKE · LIVE</p>
          <div className={speaking ? "wave is-speaking" : "wave"} data-testid="call-wave" data-speaking={speaking}>
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="transcript" aria-live="polite" data-testid="call-transcript">
          {lines.map((line) => (
            <div key={line.id} className="call-line" data-testid={`call-line-${line.id}`}>
              <p className="line-role">{line.type === "agent" ? "Noblezu AI Agent" : "Customer"}</p>
              <p className={line.type === "agent" ? "line-text" : "line-text is-customer"}>{line.text}</p>
            </div>
          ))}
          {quotePhase ? (
            <div className="quote-card" data-testid="call-quote" data-quote-phase={quotePhase}>
              <p className="line-role">Estimate</p>
              <p className="quote-title">Capacitor & Fan Motor Service — $485 to $620</p>
              {quotePhase !== "estimate" ? <p className="quote-status">Sent to Owner</p> : null}
              {quotePhase === "approved" ? <p className="quote-status is-approved">Owner Approved ✓</p> : null}
            </div>
          ) : null}
          {showSms ? (
            <div className="sms" data-testid="call-sms">
              <p className="line-role">Text · Lead Messenger</p>
              <p className="line-text">
                Capacitor & Fan Motor Service — $485 to $620. Approved. Reply to book a time.
              </p>
            </div>
          ) : null}
        </div>
        <div className="call-controls">
          <button type="button" data-testid="call-play" onClick={onPlay}>
            {playLabel}
          </button>
          <button
            type="button"
            data-testid="call-voice"
            aria-pressed={voiceOn}
            aria-label={voiceOn ? "Mute" : "Listen with voice"}
            onClick={onVoice}
          >
            {voiceOn ? "Mute" : "Voice on"}
          </button>
          {phase === "done" ? (
            <button type="button" data-testid="call-replay" onClick={onReplay}>
              Replay
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
