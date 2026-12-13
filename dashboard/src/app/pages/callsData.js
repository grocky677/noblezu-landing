/* ------------------------------------------------------------------
   Calls (ported from v22): Daniel Reed's sales call log, upcoming
   calls and the last seven days of call minutes. Contacts come from
   messagesData so both pages talk about the same people.
   ------------------------------------------------------------------ */
import { ago } from './messagesData'

/* Upcoming calls. `in` is minutes from now (the first one drives the
   “Starts in 5 min” stage); later ones sit on a fixed weekday + time.
   `points` are the talking points ticked off on the stage during the call. */
export const UPCOMING = [
  { id: 'u1', in: 5, type: 'Negotiation', title: 'Renewal terms walkthrough', contact: 'marcus', team: ['ava'], video: true, points: ['Confirm the 15-seat mid-term expansion', 'Walk through the legal redline', 'Agree a Friday signature date'] },
  { id: 'u2', in: 95, type: 'Negotiation', title: 'Payment milestones', contact: 'priya', team: ['ava', 'sam'], video: true, points: ['Phase 1 payment milestones', 'Sign-off owner on their side', 'Kick-off date for the build'] },
  { id: 'u3', in: 200, type: 'Demo', title: 'Product demo for the ops team', contact: 'tobias', team: ['omar'], video: true, points: ['Demo the migration dashboard', 'Share the migration timeline', 'Book the procurement review'] },
  { id: 'u4', day: 1, at: [10, 0], type: 'Discovery', title: 'API integration discovery', contact: 'hannah', team: ['leo', 'omar'], video: true, points: ['Current stack and webhooks', 'Integration scope and owners', 'Decision timeline and budget'] },
  { id: 'u5', day: 2, at: [11, 30], type: 'Check-in', title: 'Post-onboarding check-in', contact: 'ellen', team: ['nina'], video: false, points: ['How onboarding went for ops', 'Ask for a case study', 'Expansion to the clinics team'] },
]

/* Call log, newest first. `dur` is in seconds (0 for missed). */
export const RECENT = [
  { id: 'r1', contact: 'priya', dir: 'in', when: 'Today, 9:12 AM', dur: 1122, note: 'Phase 1 scope agreed' },
  { id: 'r2', contact: 'marcus', dir: 'out', when: 'Today, 8:40 AM', dur: 365, note: 'Renewal pricing' },
  { id: 'r3', contact: 'james', dir: 'missed', when: 'Yesterday, 4:02 PM', dur: 0, note: 'Left a voicemail' },
  { id: 'r4', contact: 'lena', dir: 'out', when: 'Yesterday, 2:15 PM', dur: 1930, note: 'Demo follow-up' },
  { id: 'r5', contact: 'ava', dir: 'in', when: 'Yesterday, 11:20 AM', dur: 420, note: 'Helios prep' },
  { id: 'r6', contact: 'olivia', dir: 'missed', when: `${ago(2)}, 6:48 PM`, dur: 0, note: 'Multi-year discount' },
  { id: 'r7', contact: 'tobias', dir: 'out', when: `${ago(2)}, 10:05 AM`, dur: 747, note: 'Migration timeline' },
  { id: 'r8', contact: 'ryan', dir: 'in', when: `${ago(3)}, 3:30 PM`, dur: 1308, note: 'QBR prep' },
]

/* Minutes on calls by weekday (Sun → Sat); today only counts the morning so far. */
const BY_WEEKDAY = [8, 84, 126, 152, 104, 118, 22]
const CALLS_BY_WEEKDAY = [1, 13, 18, 21, 15, 17, 3]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** The last seven days, oldest first, ending with today. */
export function lastSevenDays() {
  const today = new Date().getDay()
  return Array.from({ length: 7 }, (_, k) => {
    const back = 6 - k
    const wd = (today - back + 7) % 7
    const part = back === 0 ? 0.45 : 1
    return { key: `d${back}`, label: back === 0 ? 'Today' : WEEKDAYS[wd], mins: Math.round(BY_WEEKDAY[wd] * part), calls: Math.max(1, Math.round(CALLS_BY_WEEKDAY[wd] * part)), today: back === 0 }
  })
}

/** Minutes on calls in the seven days before that, for the trend badge. */
export const PREVIOUS_WEEK_MINS = 498

/** Keypad: digit + letters, like a phone. */
export const KEYS = [
  ['1', ''],
  ['2', 'ABC'],
  ['3', 'DEF'],
  ['4', 'GHI'],
  ['5', 'JKL'],
  ['6', 'MNO'],
  ['7', 'PQRS'],
  ['8', 'TUV'],
  ['9', 'WXYZ'],
  ['*', ''],
  ['0', '+'],
  ['#', ''],
]

/** Speed-dial faces under the dialer. */
export const FAVOURITES = ['marcus', 'priya', 'hannah', 'ava']
