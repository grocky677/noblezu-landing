export function Hero() {
  return (
    <section className="hero" id="top" data-testid="hero">
      <div className="hero-copy">
        <h1>What we sell.</h1>
        <p>Intake, the phone, and the website.</p>
      </div>
      <a className="scroll-cue" href="#services" data-testid="scroll-cue">
        <span>Scroll</span>
        <span className="scroll-line" aria-hidden="true" />
      </a>
    </section>
  );
}
