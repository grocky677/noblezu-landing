# Jet — Owner Dashboard

The owner view for a trade business: calls Jet answered, video walkthroughs, quotes waiting on approval, homeowner texts, and the job calendar.

```bash
npm install
npm run dev      # http://localhost:5173/dashboard/
npm run build    # production files in ../dist/dashboard
```

Open it from the Jet site after signing in. The session lives in `jet_owner_session`.

## Pages

- **Overview** — today’s calls, walkthroughs, quotes waiting for approval, and the schedule.
- **Calls** — intake calls with the outcome (walkthrough sent, estimate built, or booked).
- **Video Walkthroughs** — camera inspections, what was found, and the linked quote.
- **Quotes** — pending, approved, and booked estimates. Approve & Send texts the booking link.
- **Leads & Messages** — homeowner threads.
- **Calendar** — booked jobs and service visits.
- **Settings** — profile, theme, and notifications. Open it from the gear in the top bar.

Light and dark mode, reduced motion, and the ⌘K palette stay on every page. Press `?` for shortcuts.
