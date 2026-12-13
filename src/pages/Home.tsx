import { Close } from "../components/Close";
import { Engine } from "../components/Engine";
import { Faq } from "../components/Faq";
import { LivePreview } from "../components/LivePreview";
import { ParticleArchive } from "../components/ParticleArchive";
import { Numbers } from "../components/Numbers";
import { Package } from "../components/Package";
import { Showcase } from "../components/Showcase";
import { BestFit } from "../components/BestFit";
import { Why } from "../components/Why";

export function Home() {
  return (
    <>
      <Showcase />
      <ParticleArchive />
      <LivePreview />
      <Why />
      <BestFit />
      <Engine />
      <Numbers />
      <Package />
      <Faq />
      <Close />
    </>
  );
}
