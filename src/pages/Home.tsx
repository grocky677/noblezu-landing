import { ChapterTransition } from "../components/ChapterTransition";
import { Close } from "../components/Close";
import { Engine } from "../components/Engine";
import { Faq } from "../components/Faq";
import { Numbers } from "../components/Numbers";
import { Package } from "../components/Package";
import { BestFit } from "../components/BestFit";

export function Home() {
  return (
    <>
      <ChapterTransition />
      <BestFit />
      <Engine />
      <Numbers />
      <Package />
      <Faq />
      <Close />
    </>
  );
}
