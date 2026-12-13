import { Close } from "../components/Close";
import { Engine } from "../components/Engine";
import { Faq } from "../components/Faq";
import { Hero } from "../components/Hero";
import { LivePreview } from "../components/LivePreview";
import { Numbers } from "../components/Numbers";
import { Plans } from "../components/Plans";
import { Why } from "../components/Why";

export function Home() {
  return (
    <>
      <Hero />
      <LivePreview />
      <Why />
      <Engine />
      <Numbers />
      <Plans />
      <Faq />
      <Close />
    </>
  );
}
