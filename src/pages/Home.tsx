import { Close } from "../components/Close";
import { Engine } from "../components/Engine";
import { Faq } from "../components/Faq";
import { ParticleArchive } from "../components/ParticleArchive";
import { Numbers } from "../components/Numbers";
import { Package } from "../components/Package";
import { Showcase } from "../components/Showcase";
import { BestFit } from "../components/BestFit";

export function Home() {
  return (
    <>
      <Showcase />
      <ParticleArchive />
      <BestFit />
      <Engine />
      <Numbers />
      <Package />
      <Faq />
      <Close />
    </>
  );
}
