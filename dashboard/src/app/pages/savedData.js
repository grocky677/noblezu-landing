/* Demo data for the Saved page (port of v22's Saved for later). Two saved deals
   are taken from the live pipeline when the page opens; these are the rest.
   `day` is an offset from today. */

export const SAVED_TYPES = [
  { key: 'all', label: 'All' },
  { key: 'deal', label: 'Deals' },
  { key: 'doc', label: 'Docs' },
  { key: 'rec', label: 'Recordings' },
  { key: 'link', label: 'Links' },
]

export const TYPE_LABEL = { deal: 'Deal', doc: 'Doc', rec: 'Recording', link: 'Link' }

export const SAVED = [
  { id: 's-doc1', type: 'doc', title: 'Quanta Systems — proposal v3', source: 'Files · Proposals', day: -1, tone: 'peach', icon: 'doc', to: 'files' },
  { id: 's-link1', type: 'link', title: 'Pricing playbook 2026', source: 'wiki.jet.team', day: -2, tone: 'dark', icon: 'globe' },
  { id: 's-rec1', type: 'rec', title: 'Negotiation — Brightline Media', source: 'Recordings · 28 min', day: -3, hue: 'dusk', seed: 8, to: 'videos' },
  { id: 's-doc2', type: 'doc', title: 'Competitor notes: where Corvo CRM wins on price', source: 'Notes · Leo Fischer', day: -4, tone: 'soft', icon: 'edit', to: 'notes' },
  { id: 's-link2', type: 'link', title: 'Objection handling cheat sheet', source: 'enablement.jet.team', day: -6, tone: 'peach', icon: 'link' },
  { id: 's-rec2', type: 'rec', title: 'Sales training: handling pricing objections', source: 'Recordings · 24 min', day: -7, hue: 'sand', seed: 14, to: 'videos' },
  { id: 's-doc3', type: 'doc', title: 'Helios case study — 40 seats live in 3 weeks', source: 'Files · Case studies', day: -9, tone: 'dark', icon: 'doc', to: 'files' },
]

export const COLLECTIONS = [
  { id: 'c1', name: 'Q4 closing deals', count: 12, tone: 'orange' },
  { id: 'c2', name: 'Competitor intel', count: 18, tone: 'dark' },
  { id: 'c3', name: 'Proposal templates', count: 9, tone: 'peach' },
  { id: 'c4', name: 'Call highlights', count: 24, tone: 'soft' },
]
