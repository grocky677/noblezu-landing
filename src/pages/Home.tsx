import { Close } from "../components/Close";
import { Engine } from "../components/Engine";
import { Faq } from "../components/Faq";
import { Numbers } from "../components/Numbers";
import { Package } from "../components/Package";
import { BestFit } from "../components/BestFit";
import { Showcase } from "../components/Showcase";

export function Home() {
  return (
    <>
      <Showcase />
      <BestFit />
      <Engine />
      <Numbers />
      <Package />
      <Faq />
      <Close />
    </>
  );
}
