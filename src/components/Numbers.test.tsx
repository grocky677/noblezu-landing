import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Numbers } from "./Numbers";

const ASKS = [
  {
    q: "What does an unpaid estimate trip take off the board?",
    phrase: "before anyone starts the van",
  },
  {
    q: "What happens to a lead at 9:40 p.m.?",
    phrase: "After-hours work",
  },
  {
    q: "How does a video walkthrough change the quote?",
    phrase: "about three times faster",
  },
  {
    q: "How is the package priced?",
    phrase: "Custom pricing",
  },
];

async function openAsk(question: string) {
  const heading = screen.getByRole("heading", { name: question });
  const article = heading.closest("article");
  if (!article) throw new Error(`missing article for ${question}`);
  await userEvent.click(article.querySelector("button")!);
  return article;
}

describe("Numbers highlights", () => {
  it("highlights each phrase once, inside the sentence that contains it", async () => {
    render(<Numbers />);

    for (const ask of ASKS) {
      const article = await openAsk(ask.q);
      const paragraph = article.querySelector("p");
      const marks = [...article.querySelectorAll("mark")];
      expect(marks).toHaveLength(1);
      expect(marks[0]).toHaveTextContent(ask.phrase);
      const text = paragraph?.textContent ?? "";
      expect(text.split(ask.phrase)).toHaveLength(2);
      expect(paragraph?.contains(marks[0])).toBe(true);
    }
  });

  it("highlights Custom pricing in the lead, not after the answer", async () => {
    render(<Numbers />);
    const article = await openAsk("How is the package priced?");
    const mark = article.querySelector("mark");
    const strong = article.querySelector("strong");
    expect(strong?.contains(mark)).toBe(true);
    expect(strong?.textContent).toBe("Custom pricing, tailored to the business.");
    expect(article.querySelector("p")?.textContent).toBe(
      "Custom pricing, tailored to the business. The number depends on the trade, the call volume, and the setup. It is confirmed on a demo, not printed on this site. The package still includes the FaceTime agent, the owner desk, quoting, and follow-up.",
    );
  });
});
