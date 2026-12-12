const PILLARS = [
  {
    badge: "Core Offer",
    kicker: "Flagship · main service",
    title: "FaceTime AI Agent, AI Quoting Agent, and Lead Messenger",
    points: [
      "Live two-way video walkaround on your website. No app.",
      "Full consented call video and high-resolution photos.",
      "Shop pricebook quotes, exact to the cent.",
      "Owner Approval Gate. The messenger sends only after you approve.",
    ],
    core: true,
  },
  {
    badge: "",
    kicker: "Always on",
    title: "AI Receptionist",
    points: [
      "Answers voice calls through the day and the night.",
      "Qualifies the lead before you ever pick up.",
      "Books the appointment, so a call does not sit in voicemail.",
    ],
    core: false,
  },
  {
    badge: "",
    kicker: "The home of the system",
    title: "Custom website, 24/7 security, and a 24/7 chatbot",
    points: [
      "A site built to turn a visit into a booked job.",
      "Security hardening and monitoring, around the clock.",
      "An AI chatbot on the site, also around the clock.",
    ],
    core: false,
  },
] as const;

export function Offer() {
  return (
    <section id="offer" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24" data-testid="offer" aria-labelledby="offer-heading">
      <p className="eyebrow">What comes in the offer</p>
      <h2 id="offer-heading" className="mt-3 max-w-2xl font-serif text-4xl text-[#F6F1E8] sm:text-5xl">
        Three pieces. One private engagement.
      </h2>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {PILLARS.map((pillar) => (
          <article
            key={pillar.title}
            className={`flex flex-col rounded-3xl p-5 sm:p-6 ${
              pillar.core
                ? "border border-[#C6A15B] bg-[#0D0D12] shadow-gold"
                : "border border-[#F6F1E8]/10 bg-[#0D0D12]"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">{pillar.kicker}</p>
              {pillar.badge ? (
                <span className="rounded-full bg-gradient-to-b from-[#F5E2B8] to-[#C6A15B] px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#1A1408]">
                  {pillar.badge}
                </span>
              ) : null}
            </div>
            <h3 className="mt-4 font-serif text-[1.7rem] leading-tight text-[#F6F1E8]">{pillar.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#C8BBA8]">
              {pillar.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#E6C98A]" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
