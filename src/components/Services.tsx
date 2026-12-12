import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

const SERVICES = [
  {
    id: "intake",
    label: "Main service",
    title: "FaceTime AI Visual Intake, AI Quoting & Approved Lead Messenger",
    price: "$5,000",
    body: "Live FaceTime AI visual intake agent, automated AI quoting agent, and lead messenger that follows up once you approve.",
  },
  {
    id: "receptionist",
    label: "",
    title: "AI Receptionist",
    price: "",
    body: "24/7 AI phone receptionist that answers calls, qualifies leads, and books appointments.",
  },
  {
    id: "website",
    label: "",
    title: "Custom Website + 24/7 Security & Chatbot",
    price: "",
    body: "Custom-built website protected by 24/7 security with an integrated 24/7 website chatbot.",
  },
] as const;

function ServiceCard({ service }: { service: (typeof SERVICES)[number] }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  const visible = reduced || shown;

  return (
    <article
      ref={ref}
      id={service.id}
      className={visible ? "service is-visible" : "service"}
      data-testid={service.price ? "main-service" : `service-${service.id}`}
    >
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
  );
}

export function Services() {
  return (
    <section id="services" className="services" aria-labelledby="services-heading" data-testid="services">
      <h2 id="services-heading" className="sr-only">
        Services
      </h2>
      <div className="services-list">
        {SERVICES.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </section>
  );
}
