/* Demo data for the Files page (port of v22's Cloud storage). Day offsets are
   relative to today, so “Modified” always reads naturally. */

export const STORAGE_TOTAL = 100 // GB

/* one ring segment per file type, drawn with the validated chart tokens */
export const STORAGE = [
  { key: 'video', label: 'Call recordings', gb: 31.6, tone: 'c1' },
  { key: 'doc', label: 'Contracts & proposals', gb: 14.2, tone: 'c2' },
  { key: 'deck', label: 'Decks & images', gb: 9.8, tone: 'c3' },
  { key: 'sheet', label: 'Pricing sheets', gb: 4.6, tone: 'c4' },
  { key: 'zip', label: 'Archives', gb: 5.4, tone: 'c5' },
]

export const KINDS = {
  video: { icon: 'video', tone: 'dark' },
  doc: { icon: 'doc', tone: 'peach' },
  deck: { icon: 'image', tone: 'soft' },
  sheet: { icon: 'grid', tone: 'orange' },
  zip: { icon: 'zip', tone: 'soft' },
}

export const FOLDERS = [
  { id: 'contracts', name: 'Contracts', files: 86, gb: 4.2, tone: 'peach', people: ['ava', 'omar'] },
  { id: 'proposals', name: 'Proposals', files: 64, gb: 6.8, tone: 'dark', people: ['leo', 'zoe', 'sam'] },
  { id: 'cases', name: 'Case studies', files: 23, gb: 2.1, tone: 'soft', people: ['nina'] },
  { id: 'calls', name: 'Call recordings', files: 212, gb: 31.6, tone: 'orange', people: ['ava', 'leo', 'omar'] },
  { id: 'pricing', name: 'Pricing sheets', files: 31, gb: 0.9, tone: 'soft', people: ['me'] },
  { id: 'brand', name: 'Brand decks', files: 47, gb: 8.4, tone: 'peach', people: ['zoe', 'nina'] },
]

export const FILES = [
  { id: 'fl1', name: 'vertex-labs_discovery-call.mp4', kind: 'video', folder: 'calls', size: 1.4, day: 0, time: '10:24', shared: ['ava', 'leo'] },
  { id: 'fl2', name: 'Quanta-Systems_proposal_v3.pdf', kind: 'doc', folder: 'proposals', size: 0.012, day: 0, time: '09:02', shared: ['omar'] },
  { id: 'fl3', name: 'Pricing-sheet_Q4.xlsx', kind: 'sheet', folder: 'pricing', size: 0.003, day: -1, shared: ['ava', 'zoe', 'sam'] },
  { id: 'fl4', name: 'Brightline-Media_MSA_signed.pdf', kind: 'doc', folder: 'contracts', size: 0.004, day: -1, shared: ['nina'] },
  { id: 'fl5', name: 'Helios_case-study.pdf', kind: 'doc', folder: 'cases', size: 0.018, day: -3, shared: [] },
  { id: 'fl6', name: 'Jet_brand-deck_2026.pptx', kind: 'deck', folder: 'brand', size: 0.21, day: -5, shared: ['zoe', 'leo'] },
  { id: 'fl7', name: 'Q3_call-recordings.zip', kind: 'zip', folder: 'calls', size: 3.6, day: -9, shared: [] },
  { id: 'fl8', name: 'Mazla_renewal-contract.docx', kind: 'doc', folder: 'contracts', size: 0.001, day: -13, shared: ['sam'] },
]

/* the upload queue: each click on “Upload file” sends the next one */
export const UPLOADS = [
  { id: 'up1', name: 'Northwind_negotiation-call.mp4', kind: 'video', folder: 'calls', size: 0.9 },
  { id: 'up2', name: 'Atlas-Corp_proposal_v1.pdf', kind: 'doc', folder: 'proposals', size: 0.009 },
  { id: 'up3', name: 'Competitor-pricing_teardown.xlsx', kind: 'sheet', folder: 'pricing', size: 0.002 },
  { id: 'up4', name: 'Orbit-Studio_case-study.pdf', kind: 'doc', folder: 'cases', size: 0.016 },
]
