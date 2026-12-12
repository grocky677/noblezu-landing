import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

const SERVICES = [
  {
    id: "intake",
    num: "01",
    label: "Main service",
    title: "FaceTime AI Visual Intake, AI Quoting & Approved Lead Messenger",
    price: "$5,000",
    body: "Live FaceTime AI visual intake agent, automated AI quoting agent, and lead messenger that follows up once you approve.",
  },
  {
    id: "receptionist",
    num: "02",
    label: "",
    title: "AI Receptionist",
    price: "",
    body: "24/7 AI phone receptionist that answers calls, qualifies leads, and books appointments.",
  },
  {
    id: "website",
    num: "03",
    label: "",
    title: "Custom Website + 24/7 Security & Chatbot",
    price: "",
    body: "Custom-built website protected by 24/7 security with an integrated 24/7 website chatbot.",
  },
] as const;

function ServiceCard({
  service,
  index,
  onReveal,
}: {
  service: (typeof SERVICES)[number];
  index: number;
  onReveal: (step: number) => void;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const reveal = () => {
      setShown(true);
      onReveal(index + 1);
    };

    if (reduced) {
      reveal();
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced, index, onReveal]);

  const visible = reduced || shown;
  const lit = index + 1;

  return (
    <li>
      <article
        ref={ref}
        id={service.id}
        className={visible ? "service is-visible" : "service"}
        data-testid={service.price ? "main-service" : `service-${service.id}`}
        data-step={service.num}
      >
        <div className="service-num-row">
          <p className="service-num" aria-hidden="true">
            {service.num}
          </p>
          <span className="service-stack" aria-hidden="true">
            <span className={lit >= 1 ? "on" : ""} />
            <span className={lit >= 2 ? "on" : ""} />
            <span className={lit >= 3 ? "on" : ""} />
          </span>
        </div>
        {service.price ? (
          <div className="service-top">
            <p className="service-kicker">{service.label}</p>
            <p className="service-price" data-testid="service-price">
              {service.price}
            </p>
          </div>
        ) : null}
        <h3>{service.title}</h3>
        <p className="service-body">{service.body}</p>
      </article>
    </li>
  );
}

type Props = {
  onReveal: (step: number) => void;
};

export function Services({ onReveal }: Props) {
  return (
    <section id="services" className="services" aria-labelledby="services-heading" data-testid="services">
      <h2 id="services-heading" className="sr-only">
        Services
      </h2>
      <ol className="services-list">
        {SERVICES.map((service, index) => (
          <ServiceCard key={service.id} service={service} index={index} onReveal={onReveal} />
        ))}
      </ol>
    </section>
  );
}
