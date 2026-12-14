/* ------------------------------------------------------------------
   CONFIG — the few things most buyers change first.

   Colours live in src/styles/theme.css, pages in src/app/navigation.js,
   demo data in src/app/data.js and src/app/crm.js (see README).
   ------------------------------------------------------------------ */

import seo from "../../src/seo-pages.json";

const dashboardPage = seo.pages.find((page) => page.path === "/dashboard");

export const BRAND = {
  /** Full product name: boot screen and dialogs. */
  name: "Jet",
  /** Short name used in sentences ("Log out of Jet?"). */
  short: "Jet",
  /** Browser tab title. Kept in sync with the dashboard document head. */
  title: dashboardPage.title,
}

/** Money formatting for every amount in the app. */
export const CURRENCY = {
  code: 'USD', // ISO 4217 code, e.g. 'EUR', 'GBP', 'PKR', 'INR', 'AED'
  locale: 'en-US', // number style, e.g. 'de-DE', 'en-GB', 'ur-PK'
}

/** Keys used to remember preferences in the browser (change them if you ship several builds). */
export const STORAGE_KEYS = {
  theme: 'jet-theme',
  motion: 'v29-motion',
}
