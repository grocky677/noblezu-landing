import { writeFileSync } from "node:fs";

const pages = [
  {
    file: "privacy-policy.html",
    title: "Privacy Policy",
    description:
      "How the Noblezu website handles information, including AI visual intake, consented recordings, and New York privacy duties.",
    body: `
      <p class="kicker">Effective date: December 12, 2026</p>
      <h1>Privacy Policy</h1>
      <p class="notice">Template notice: this page is a general, plain-English template for Noblezu. It is not legal advice. The owner should have it reviewed by a qualified New York attorney before relying on it.</p>
      <p>Noblezu (“we”, “us”) publishes this website for owners of service businesses. This policy explains what the site handles. It covers this website. A shop’s own customer work, once you become a client, is also covered by the agreement you sign.</p>
      <h2>The short version</h2>
      <ul>
        <li>This marketing site does not use accounts, analytics, advertising cookies, or tracking pixels.</li>
        <li>The typefaces on the main page are hosted with the site. Your browser does not contact a font service for them.</li>
        <li>The private-demo form prepares a note for your own email app. This site does not store that note on a server.</li>
        <li>We do not sell or share personal information for advertising.</li>
        <li>A live visual intake, when a shop uses it, records only after the customer is asked and agrees.</li>
      </ul>
      <h2>What this website handles</h2>
      <ul>
        <li><strong>Cookie choice.</strong> We keep your choice (<code>nz-consent</code>) in local storage on your device so we do not ask on every visit. See the <a href="/cookie-policy.html">Cookie Policy</a>.</li>
        <li><strong>Private demo request.</strong> If you use the form, the details stay in the page long enough to show a confirmation and to open an email to <a href="mailto:hello@noblezu.com">hello@noblezu.com</a>. They are not transmitted to a Noblezu server by this static site. If you send the email, we receive what you included.</li>
        <li><strong>Server logs.</strong> Our host, Render, may log technical details such as IP address, browser type, and the pages requested, to keep the site secure and running. We do not use those logs to build advertising profiles.</li>
      </ul>
      <h2>Optional third-party content</h2>
      <p>This site does not embed maps, video players, analytics, or advertising. An email link opens your mail app, and that app’s own terms apply. If we add an optional embed later, it will stay off until you choose Accept All or switch that category on in Cookie Settings.</p>
      <h2>AI visual intake and consented recording</h2>
      <p>The flagship service, when a business uses it, is a live two-way video walkaround in the customer’s browser. No app is required.</p>
      <p>Before a recording starts, the intake tells the customer that the call can be recorded and asks for consent. If the customer agrees, the service can save the call video and the high-resolution photos the walkaround captures. Those visuals are used to prepare a quote for the business that invited the call, to show the owner at the approval gate, and to keep a record of the job. They are not sold, and they are not used for advertising.</p>
      <p>The quote is checked against the business’s pricebook and held until the owner approves it. The Lead Messenger sends the quote and booking note only after that approval.</p>
      <p>This marketing website does not open your camera or microphone. Recording laws differ by place. The business using the intake is responsible for using it in line with the laws that apply to its calls, including any notice or consent those laws require. New York law is part of that picture. It is not a substitute for advice about a call that takes place somewhere else.</p>
      <h2>AI receptionist and website chatbot</h2>
      <p>An AI receptionist or a website chatbot is software. It can be wrong. It is not a licensed technician, and it is not emergency services. Do not rely on it for gas, electrical, refrigerant, or other safety decisions. For a gas smell, sparks, smoke, or any emergency, leave the area and contact local emergency services.</p>
      <p>What a person types into a chatbot on a client website is used to answer and to help book. It is not sold for advertising. The client agreement describes how that shop’s messages are kept.</p>
      <h2>Your choices and rights</h2>
      <p>You can change your cookie choice any time with Cookie Settings in the footer, or by clearing this site’s data in your browser. You can ask what we hold about you, ask us to correct it, or ask us to delete it. If you live in a state with a privacy law, you may have rights to know, to delete, and to opt out of sale or sharing. We do not sell or share personal information for advertising.</p>
      <p>To ask, email <a href="mailto:hello@noblezu.com">hello@noblezu.com</a>. Because this marketing site does not track visitors, there is no advertising profile to turn off for a “Do Not Track” or Global Privacy Control signal. We still honor those signals by not loading optional tracking.</p>
      <h2>Security and breach notice (New York)</h2>
      <p>We keep this site small on purpose: no customer accounts and no payment-card numbers on these pages, and the pages are served over HTTPS. That follows the spirit of New York’s SHIELD Act (General Business Law § 899-bb), which asks businesses that hold private information of New York residents to keep reasonable safeguards.</p>
      <p>If we discover a breach of private information of New York residents, we will notify affected people and the required offices as New York law (General Business Law § 899-aa) requires. Recordings and quotes kept once you are a client are protected under the security terms of your agreement.</p>
      <h2>Children</h2>
      <p>This website is for business owners. It is not directed to children under 13, and we do not knowingly collect personal information from them.</p>
      <h2>Changes and contact</h2>
      <p>We may update this policy and will change the effective date when we do. Questions or requests: <a href="mailto:hello@noblezu.com">hello@noblezu.com</a> · Noblezu · New York, United States.</p>
    `,
  },
  {
    file: "terms.html",
    title: "Terms & Conditions",
    description: "Terms for using the Noblezu website and for the intake, receptionist, quoting, and chatbot services.",
    body: `
      <p class="kicker">Effective date: December 12, 2026</p>
      <h1>Terms &amp; Conditions</h1>
      <p class="notice">Template notice: this page is a general, plain-English template for Noblezu. It is not legal advice. The owner should have it reviewed by a qualified New York attorney before relying on it.</p>
      <p>These terms apply to your use of the Noblezu website. By using the site you agree to them. If you do not agree, please do not use the site. If you become a client, the onboarding agreement you sign controls the paid service where it says more than this page.</p>
      <h2>About this website</h2>
      <p>This site explains Noblezu’s offer for service brands: a FaceTime-style visual intake, an AI quoting agent with an owner approval gate, a lead messenger, an AI receptionist, and a custom website with security and a chatbot. It is for information. Details of a particular engagement are confirmed in writing when you onboard. Please email us to confirm anything you will rely on.</p>
      <h2>Noblezu services and onboarding</h2>
      <p>Nothing on this page is a quote for our own fees. Scope, price, and the start date are the ones in your onboarding agreement. The flagship flow is: a customer joins a live video from the business’s website, the intake guides the camera and can save consented video and photos, the quoting agent checks those visuals against the shop’s pricebook, and the result waits at the Owner Approval Gate. The lead messenger sends the quote and booking note only after the owner approves it.</p>
      <p>You are responsible for the pricebook, the promises your shop makes, and for having the right to let us act for the brand. We do not send a customer-facing quote from the flagship messenger until that approval is recorded.</p>
      <h2>AI Receptionist, AI Visual Intake, and AI Chatbot</h2>
      <p>These tools are automated. They can be wrong, incomplete, or out of date. They are not a licensed technician, lawyer, or emergency service. Do not rely on them for gas, electrical, refrigerant, structural, or other safety decisions. A reported gas smell, smoke, or sparking should end in the person leaving the area and contacting local emergency services.</p>
      <p>Visual intake asks the customer for consent before a call is recorded. The business using the service is responsible for the recording and privacy laws that apply to its customers and its location. The chatbot on a website should be identified as automated. A caller or visitor should have a way to reach a person, which on this site is <a href="mailto:hello@noblezu.com">hello@noblezu.com</a>.</p>
      <h2>Reviews and third-party content</h2>
      <p>If this site shows a review, a rating, or a sample job, the sample is an illustration, not a customer’s real job, unless we name a source. Opinions in any third-party review are the author’s, not a promise by Noblezu. Counts and scores change. Names such as FaceTime belong to their owners; we use “FaceTime” here to describe a live video call in the browser, not an Apple product.</p>
      <h2>Intellectual property and trademarks</h2>
      <p>The Noblezu name, monogram, and the text and design of this site belong to Noblezu or its licensors. Please do not copy them for commercial use without asking. Trade names of other companies remain their owners’ property. Fonts shipped with the main page (Cinzel, Cormorant Garamond, and Inter) are used under the SIL Open Font License.</p>
      <h2>Acceptable use</h2>
      <p>Please do not misuse the site: no attempts to break, overload, or probe it, no scraping that harms the service, and no unlawful use. Do not upload or send, through the demo form or a future intake, anything you do not have the right to share.</p>
      <h2>Disclaimers and limits</h2>
      <p>The site is provided “as is” and “as available”. To the extent the law allows, we are not liable for indirect or consequential losses from using the site or relying on its content, and our total responsibility for a claim about the site is limited to the extent New York and federal law allow. Nothing here limits rights that cannot be waived, including rights under a later written agreement.</p>
      <h2>Links</h2>
      <p>We may link to other sites, including your email app. We do not control those services and are not responsible for their content or practices.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of the State of New York and applicable U.S. federal law, without regard to conflict-of-law rules that would send the dispute somewhere else. Disputes about this website will be heard in the state or federal courts located in the State of New York, unless the law requires a different forum. This does not take away a right a consumer has to sue in their home court where that right cannot be waived.</p>
      <h2>Changes and contact</h2>
      <p>We may update these terms and will change the effective date when we do. Questions: <a href="mailto:hello@noblezu.com">hello@noblezu.com</a> · Noblezu · New York, United States. See also the <a href="/privacy-policy.html">Privacy Policy</a> and the <a href="/refund-policy.html">Refund &amp; Cancellation Policy</a>.</p>
    `,
  },
  {
    file: "cookie-policy.html",
    title: "Cookie Policy",
    description: "The cookies and on-device storage used by the Noblezu website, and how to change your choice.",
    body: `
      <p class="kicker">Effective date: December 12, 2026</p>
      <h1>Cookie Policy</h1>
      <p class="notice">Template notice: this page is a general, plain-English template for Noblezu. It is not legal advice. The owner should have it reviewed by a qualified New York attorney before relying on it.</p>
      <p>This page lists the cookies and similar browser storage used on the Noblezu website. We keep it simple: no advertising cookies, no analytics, and no tracking pixels.</p>
      <h2>Plain-English summary</h2>
      <ul>
        <li><strong>Always on (essential):</strong> one small item that remembers your cookie choice. It stays on your device.</li>
        <li><strong>Off until you choose (optional):</strong> nothing in this category loads today. The switch exists so a future embed cannot start unless you allow it.</li>
        <li><strong>Not used:</strong> analytics, advertising, social pixels, and fingerprinting.</li>
      </ul>
      <h2>What we use</h2>
      <table>
        <thead>
          <tr><th>Name</th><th>Type</th><th>Category</th><th>Purpose</th><th>How long</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>nz-consent</code></td>
            <td>localStorage</td>
            <td>Essential</td>
            <td>Remembers Accept All, Essential Only, or your saved settings so we do not ask on every visit.</td>
            <td>Up to 12 months, or until you clear it or change your choice</td>
          </tr>
          <tr>
            <td>Demo form fields</td>
            <td>Page memory</td>
            <td>Essential</td>
            <td>Holds what you type until you see the confirmation or leave the page. It is not saved to a server. It is sent only if you email it.</td>
            <td>Until you leave or reload the page</td>
          </tr>
          <tr>
            <td>Optional embeds</td>
            <td>None today</td>
            <td>Optional</td>
            <td>Reserved. No third-party script, map, or player loads from this choice.</td>
            <td>Not set</td>
          </tr>
        </tbody>
      </table>
      <p>Fonts on the main page (Cinzel, Cormorant Garamond, and Inter, under the SIL Open Font License) are hosted with the site. These policy pages use fonts already on your device. Your browser does not contact Google Fonts.</p>
      <h2>How the cookie notice works</h2>
      <ul>
        <li>On your first visit a notice offers Essential Only, Cookie Settings, and Accept All, in the same size and style.</li>
        <li>Choosing Essential Only is as easy as choosing Accept All. Until you allow optional storage, no optional embed loads. None is built to load today either way.</li>
        <li>We remember your choice for up to 12 months and then ask again.</li>
      </ul>
      <h2>How to change your choice</h2>
      <ul>
        <li>Use <button type="button" class="linkish" data-cookie-settings>Cookie Settings</button> in the footer of any page, or open them from the notice.</li>
        <li>You can also clear this site’s data in your browser. We will ask again on your next visit.</li>
        <li>The same choice is shared by the home page and these policy pages, because they use the same <code>nz-consent</code> item.</li>
      </ul>
      <h2>Contact</h2>
      <p>Questions about this policy: <a href="mailto:hello@noblezu.com">hello@noblezu.com</a> · Noblezu · New York, United States. See also the <a href="/privacy-policy.html">Privacy Policy</a>.</p>
    `,
  },
  {
    file: "accessibility.html",
    title: "Accessibility Statement",
    description: "Noblezu’s commitment to WCAG 2.1 Level AA and how to report a barrier on this website.",
    body: `
      <p class="kicker">Effective date: December 12, 2026</p>
      <h1>Accessibility Statement</h1>
      <p class="notice">Template notice: this page is a general, plain-English template for Noblezu. It is not legal advice. The owner should have it reviewed by a qualified New York attorney before relying on it.</p>
      <p>Noblezu wants people to be able to use this website, including people who use screen readers, keyboards, voice control, magnification, or other assistive technology. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA, and we treat that as part of accessibility under the Americans with Disabilities Act.</p>
      <h2>What we have done</h2>
      <ul>
        <li>A “Skip to content” link on the home page and on these policy pages, and landmarks for the header, main content, and footer.</li>
        <li>The demo form, cookie notice, and cookie settings can be used with a keyboard, with a visible focus style. Dialogs trap focus and close with Escape.</li>
        <li>Text is ivory or champagne on obsidian, checked for contrast. Gold buttons use dark text.</li>
        <li>The 3D studio is marked as decorative for assistive technology and has a text description. If WebGL is unavailable, line drawings and the same labels remain.</li>
        <li>Motion follows the reduce-motion setting on your device: the scroll story becomes selectable stages, the trade spotlight stops auto-cycling, and the marquee stops.</li>
        <li>The cookie notice uses real buttons with names, not color alone, and Essential Only is as easy to choose as Accept All.</li>
      </ul>
      <h2>Known limitations</h2>
      <ul>
        <li>The WebGL studio is a visual aid. The offer is also written in the page, so you do not need the 3D view to understand it.</li>
        <li>Sending a demo request opens your email app, which we do not control.</li>
        <li>We are still checking the site with assistive technology. If something does not work, tell us.</li>
      </ul>
      <h2>Other ways to reach us</h2>
      <p>You do not need this website to ask about Noblezu. Email <a href="mailto:hello@noblezu.com">hello@noblezu.com</a> and we can describe the offer, take a demo request, or send the policies in another format. Noblezu is based in New York, United States.</p>
      <h2>Report a problem</h2>
      <p>If you find a barrier or need information in another format, email <a href="mailto:hello@noblezu.com">hello@noblezu.com</a>. Tell us the page, what you were trying to do, and the assistive technology you use if you are comfortable sharing that. We will review the report and try to fix the issue or give you another way to get the information.</p>
      <h2>Statement date</h2>
      <p>This statement was prepared on December 12, 2026 and will be reviewed when the site changes. See also the <a href="/privacy-policy.html">Privacy Policy</a> and the <a href="/terms.html">Terms &amp; Conditions</a>.</p>
    `,
  },
  {
    file: "refund-policy.html",
    title: "Refund & Cancellation Policy",
    description: "How Noblezu handles onboarding, cancellation, and service issues for its subscriptions and setup.",
    body: `
      <p class="kicker">Effective date: December 12, 2026</p>
      <h1>Refund &amp; Cancellation Policy</h1>
      <p class="notice">Template notice: this page is a general, plain-English template for Noblezu. It is not legal advice. The owner should have it reviewed by a qualified New York attorney before relying on it.</p>
      <p>This page explains, in general terms, how cancellation and service issues work for Noblezu. Fees, billing periods, and notice periods are not set on this page. The ones that apply to you are the ones in the onboarding agreement you sign. This page does not limit rights you have under New York or federal law.</p>
      <h2>Onboarding and subscription terms</h2>
      <p>Noblezu’s offer can include the flagship visual intake, quoting agent, and lead messenger; an AI receptionist; and a custom website with security monitoring and a chatbot. What you buy, what it costs, and when it starts are confirmed in writing before work begins or before a subscription renews. A demo request on this website is not an order and is not a charge.</p>
      <p>Setup work that is underway, and any period you have already paid for and used, is described in that agreement. We do not invent a deposit or a monthly price here.</p>
      <h2>Cancellation notice</h2>
      <p>You may cancel the way the agreement describes, in writing to <a href="mailto:hello@noblezu.com">hello@noblezu.com</a>. The notice period is the one written in your agreement. We confirm cancellation by email. If an agreement does not state a notice period, either party may end the service at the close of the billing period already paid, and fees for work already done stay earned. Access to the intake, receptionist, and site tooling ends when the agreement says it ends.</p>
      <h2>Service issues and resolution</h2>
      <p>If the service does not start as agreed, or a part of it fails in a way that blocks the intake, the approval gate, or the messenger, email us and tell us what happened. We will look at it and work with you to make it right. Where we offer a remedy, it may be re-performance or a refund of the unused portion, as the agreement describes. A refund, when one is due, goes back by the original payment method. This does not limit a right you have that the law does not let us limit.</p>
      <h2>Your consent</h2>
      <p>Booking a private demo on this site does not start a subscription and does not charge a card. By signing an onboarding agreement, or by paying an invoice that refers to that agreement, you agree to the commercial terms in it and you acknowledge this policy. Recording consent for a customer’s visual-intake call is separate: that customer is asked before a recording begins, as described in the <a href="/privacy-policy.html">Privacy Policy</a> and the <a href="/terms.html">Terms &amp; Conditions</a>.</p>
      <h2>Contact</h2>
      <p><a href="mailto:hello@noblezu.com">hello@noblezu.com</a> · Noblezu · New York, United States.</p>
    `,
  },
];

const links = [
  ["Home", "/"],
  ["Privacy Policy", "/privacy-policy.html"],
  ["Terms & Conditions", "/terms.html"],
  ["Cookie Policy", "/cookie-policy.html"],
  ["Accessibility", "/accessibility.html"],
  ["Refund & Cancellation", "/refund-policy.html"],
];

function nav(current) {
  return links
    .map(([label, href]) =>
      href.endsWith(current)
        ? `<span aria-current="page">${label}</span>`
        : `<a href="${href}">${label}</a>`,
    )
    .join("\n          ");
}

for (const page of pages) {
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#07070A" />
    <meta name="color-scheme" content="dark" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <title>${page.title} · Noblezu</title>
    <meta name="description" content="${page.description}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/policies.css" />
  </head>
  <body>
    <a class="skip" href="#main">Skip to content</a>
    <header class="top">
      <div class="wrap">
        <a class="brand" href="/">NOBLEZU</a>
        <a href="/">Back to home</a>
      </div>
    </header>
    <main id="main">
      <article class="wrap">
        ${page.body.trim()}
      </article>
    </main>
    <footer class="site">
      <div class="wrap">
        <p>© ${new Date().getFullYear()} Noblezu · New York, United States · <a href="mailto:hello@noblezu.com">hello@noblezu.com</a></p>
        <nav aria-label="Policies">
          ${nav(page.file)}
          <button type="button" class="linkish" data-cookie-settings>Cookie Settings</button>
        </nav>
        <p>Policy pages are general templates, not legal advice, and are pending review by the owner.</p>
      </div>
    </footer>
    <script src="/consent.js" defer></script>
  </body>
</html>
`;
  writeFileSync(new URL(`../public/${page.file}`, import.meta.url), html);
  console.log(page.file);
}
