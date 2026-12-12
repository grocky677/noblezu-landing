type Props = {
  onDemo: () => void;
};

export function Close({ onDemo }: Props) {
  return (
    <section id="demo" className="px-4 pb-8 sm:px-6" aria-labelledby="demo-heading">
      <div className="hairline mx-auto max-w-6xl px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="relative z-[1]">
          <p className="eyebrow">A private hour, kept short</p>
          <h2 id="demo-heading" className="mx-auto mt-3 max-w-2xl font-serif text-4xl text-[#F6F1E8] sm:text-5xl">
            Book a private demo.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#C8BBA8] sm:text-base">
            See the intake, the approval gate, and the message on the kind of jobs you already run.
          </p>
          <button type="button" className="gold-button mt-7" onClick={onDemo}>
            Book a Private Demo
          </button>
        </div>
      </div>
    </section>
  );
}
