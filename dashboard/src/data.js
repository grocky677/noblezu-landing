/** Trade-service records for the Jet owner desk. Dates are relative to today. */

export const OWNER = 'Jayver'

export const TRADES = ['HVAC', 'Plumbing', 'Roofing', 'Auto Detailing', 'Home Services']

export const PAGES = [
  { id: 'overview', label: 'Overview', icon: 'overview', hint: 'Approvals waiting on a walkthrough, and today’s schedule' },
  { id: 'reviews', label: 'Reviews & Quotes', icon: 'reviews', hint: 'Walkthrough, scope, and estimate in one place' },
  { id: 'clients', label: 'Clients', icon: 'users', hint: 'Homeowners, equipment, and properties' },
  { id: 'messages', label: 'Messages', icon: 'chat', hint: 'Intake links, quotes, and booking texts' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', hint: 'Booked trade jobs this week' },
]

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date, n) {
  const d = startOfDay(date)
  d.setDate(d.getDate() + n)
  return d
}

function toIso(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseIso(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const todayDate = startOfDay(new Date())
export const TODAY = toIso(todayDate)

function mondayOf(date) {
  const d = startOfDay(date)
  const weekday = d.getDay()
  const delta = weekday === 0 ? -6 : 1 - weekday
  return addDays(d, delta)
}

const monday = mondayOf(todayDate)
export const WEEK = Array.from({ length: 7 }, (_, i) => toIso(addDays(monday, i)))
const todayIndex = Math.max(0, WEEK.indexOf(TODAY))

function offsetDate(days) {
  return toIso(addDays(todayDate, days))
}

export function money(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function quoteParts(quote) {
  return quote.parts.reduce((sum, part) => sum + part.amount, 0)
}

export function quoteTotal(quote) {
  return quoteParts(quote) + quote.labor
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function formatDay(iso) {
  if (iso === TODAY) return 'Today'
  if (iso === offsetDate(-1)) return 'Yesterday'
  if (iso === offsetDate(1)) return 'Tomorrow'
  return parseIso(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatFull(iso) {
  return parseIso(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export function formatWeekday(iso) {
  return parseIso(iso).toLocaleDateString('en-US', { weekday: 'short' })
}

export function formatMonthDay(iso) {
  return parseIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function clock(date = new Date()) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function inThisWeek(iso) {
  return WEEK.includes(iso)
}

export function minutes(label) {
  const match = String(label).match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!match) return 0
  let hour = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hour += 12
  return hour * 60 + Number(match[2])
}

export const QUOTE_LABEL = {
  pending: 'Pending Approval',
  approved: 'Approved & Sent',
  booked: 'Booked',
}

export const WALK_LABEL = {
  pending: 'Quote Pending',
  approved: 'Approved',
  booked: 'Booked',
}

export const CLIENTS = [
  {
    id: 'marcus',
    name: 'Marcus Hale',
    phone: '(512) 555-0148',
    address: '1842 Willow Creek Rd, Austin, TX',
    trade: 'HVAC',
    equipment: ['Trane XR14 3-Ton AC'],
  },
  {
    id: 'elena',
    name: 'Elena Vasquez',
    phone: '(303) 555-0172',
    address: '908 Spruce St, Denver, CO',
    trade: 'HVAC',
    equipment: ['American Standard upflow gas furnace'],
  },
  {
    id: 'priya',
    name: 'Priya Nandakumar',
    phone: '(480) 555-0194',
    address: '441 Desert Bloom Ln, Scottsdale, AZ',
    trade: 'Plumbing',
    equipment: ['Rheem Tankless 199K BTU'],
  },
  {
    id: 'owen',
    name: 'Owen Briggs',
    phone: '(615) 555-0116',
    address: '77 Magnolia Ct, Nashville, TN',
    trade: 'Roofing',
    equipment: ['Architectural shingle roof, 28 squares'],
  },
  {
    id: 'camille',
    name: 'Camille Brooks',
    phone: '(214) 555-0160',
    address: '15 Knox St, Dallas, TX',
    trade: 'Auto Detailing',
    equipment: ['2022 Tesla Model Y'],
  },
  {
    id: 'jonah',
    name: 'Jonah Ellis',
    phone: '(206) 555-0133',
    address: '390 Cedar Ave, Seattle, WA',
    trade: 'Home Services',
    equipment: ['Whole-home filter and water softener'],
  },
  {
    id: 'sofia',
    name: 'Sofia Alvarez',
    phone: '(305) 555-0188',
    address: '220 Palm Dr, Miami, FL',
    trade: 'HVAC',
    equipment: ['Lennox XC21 4-Ton heat pump'],
  },
  {
    id: 'nate',
    name: 'Nate Okonkwo',
    phone: '(404) 555-0127',
    address: '88 Peachtree Pl, Atlanta, GA',
    trade: 'Plumbing',
    equipment: ['Bradford White 50-gal gas water heater'],
  },
  {
    id: 'harper',
    name: 'Harper Quinn',
    phone: '(503) 555-0155',
    address: '1402 Division St, Portland, OR',
    trade: 'Roofing',
    equipment: ['Standing-seam metal roof, 18 squares'],
  },
  {
    id: 'lila',
    name: 'Lila Chen',
    phone: '(415) 555-0190',
    address: '64 Marina Blvd, San Francisco, CA',
    trade: 'Auto Detailing',
    equipment: ['2019 Porsche Cayenne'],
  },
  {
    id: 'andre',
    name: 'Andre Williams',
    phone: '(312) 555-0104',
    address: '519 Wrightwood Ave, Chicago, IL',
    trade: 'Home Services',
    equipment: ['Dryer vent run and attic insulation'],
  },
  {
    id: 'grace',
    name: 'Grace Petrov',
    phone: '(617) 555-0177',
    address: '23 Beacon Hill Rd, Boston, MA',
    trade: 'Plumbing',
    equipment: ['Navien NPE-240A tankless'],
  },
]

export const QUOTES = [
  {
    id: 'q-ac',
    clientId: 'marcus',
    trade: 'HVAC',
    issue: 'Frozen AC Condenser — 3-Ton Trane',
    status: 'pending',
    parts: [
      { name: 'Condenser fan motor', amount: 286 },
      { name: 'R-410A refrigerant, 4 lb', amount: 168 },
      { name: 'Contactor and capacitor', amount: 94 },
    ],
    labor: 420,
  },
  {
    id: 'q-furnace',
    clientId: 'elena',
    trade: 'HVAC',
    issue: 'Burning, smoke, or sparking — American Standard',
    status: 'pending',
    parts: [
      { name: 'Hot-surface ignitor', amount: 78 },
      { name: 'Flame sensor', amount: 42 },
      { name: 'Inducer motor', amount: 214 },
    ],
    labor: 385,
  },
  {
    id: 'q-tankless',
    clientId: 'priya',
    trade: 'Plumbing',
    issue: 'Tankless Water Heater Leak — Rheem 199K',
    status: 'pending',
    parts: [
      { name: 'Heat-exchanger gasket kit', amount: 164 },
      { name: 'Inlet filter screen', amount: 28 },
      { name: 'Isolation valves', amount: 86 },
    ],
    labor: 340,
  },
  {
    id: 'q-flashing',
    clientId: 'harper',
    trade: 'Roofing',
    issue: 'Chimney flashing leak',
    status: 'pending',
    parts: [
      { name: 'Step flashing', amount: 140 },
      { name: 'Counterflashing', amount: 96 },
      { name: 'High-temp sealant', amount: 22 },
    ],
    labor: 480,
  },
  {
    id: 'q-filter',
    clientId: 'jonah',
    trade: 'Home Services',
    issue: 'Whole-home filter bypass leak',
    status: 'pending',
    parts: [
      { name: 'Bypass valve', amount: 118 },
      { name: 'Housing o-rings', amount: 24 },
    ],
    labor: 190,
  },
  {
    id: 'q-navien',
    clientId: 'grace',
    trade: 'Plumbing',
    issue: 'Navien error 003 — scale and flow sensor',
    status: 'pending',
    parts: [
      { name: 'Descale kit', amount: 64 },
      { name: 'Flow sensor', amount: 129 },
    ],
    labor: 260,
  },
  {
    id: 'q-heatpump',
    clientId: 'sofia',
    trade: 'HVAC',
    issue: 'Heat pump short-cycling',
    status: 'approved',
    parts: [
      { name: 'Defrost control board', amount: 190 },
      { name: 'Outdoor sensor', amount: 46 },
    ],
    labor: 275,
  },
  {
    id: 'q-tesla',
    clientId: 'camille',
    trade: 'Auto Detailing',
    issue: 'Paint correction and ceramic coat',
    status: 'approved',
    parts: [
      { name: 'Ceramic coating kit', amount: 220 },
      { name: 'Iron remover and clay', amount: 48 },
    ],
    labor: 480,
  },
  {
    id: 'q-roof',
    clientId: 'owen',
    trade: 'Roofing',
    issue: 'Storm-lifted shingle repair',
    status: 'booked',
    parts: [
      { name: 'Architectural shingles, 6 squares', amount: 312 },
      { name: 'Ice and water shield', amount: 96 },
      { name: 'Ridge cap', amount: 54 },
    ],
    labor: 640,
  },
  {
    id: 'q-heater',
    clientId: 'nate',
    trade: 'Plumbing',
    issue: 'Water heater anode and flush',
    status: 'booked',
    parts: [
      { name: 'Anode rod', amount: 64 },
      { name: 'Expansion tank', amount: 78 },
    ],
    labor: 210,
  },
  {
    id: 'q-porsche',
    clientId: 'lila',
    trade: 'Auto Detailing',
    issue: 'Interior detail and ceramic coat',
    status: 'booked',
    parts: [
      { name: 'Interior ceramic kit', amount: 180 },
      { name: 'Leather cleaner and dye', amount: 64 },
    ],
    labor: 420,
  },
  {
    id: 'q-vent',
    clientId: 'andre',
    trade: 'Home Services',
    issue: 'Dryer vent cleaning and attic insulation',
    status: 'booked',
    parts: [
      { name: 'Dryer vent kit', amount: 85 },
      { name: 'Attic insulation, 12 bags', amount: 216 },
    ],
    labor: 540,
  },
]

export const WALKTHROUGHS = [
  {
    id: 'w-marcus',
    clientId: 'marcus',
    quoteId: 'q-ac',
    kind: 'video',
    trade: 'HVAC',
    equipment: 'Trane XR14 3-Ton condenser',
    diagnosis:
      'The condenser coil is a solid sheet of ice and the fan motor is not turning. The service valve is oily from a slow leak. Recommend a new motor, a weighed-in charge, and a contactor.',
    duration: '6 min',
    date: TODAY,
    time: '8:10 AM',
    status: 'pending',
  },
  {
    id: 'w-elena',
    clientId: 'elena',
    quoteId: 'q-furnace',
    kind: 'call',
    trade: 'HVAC',
    equipment: 'American Standard upflow gas furnace',
    diagnosis:
      'Burning smell and a spark when the furnace starts. The flame sensor is oxidized, the ignitor glows dull orange, and the inducer rattles.',
    duration: '4 min',
    date: TODAY,
    time: '9:05 AM',
    status: 'pending',
  },
  {
    id: 'w-priya',
    clientId: 'priya',
    quoteId: 'q-tankless',
    kind: 'video',
    trade: 'Plumbing',
    equipment: 'Rheem Tankless 199K BTU',
    diagnosis:
      'Active drip at the heat-exchanger joint. The original isolation valves are weeping. The unit is still firing and the exhaust is clear.',
    duration: '8 min',
    date: TODAY,
    time: '10:30 AM',
    status: 'pending',
  },
  {
    id: 'w-grace',
    clientId: 'grace',
    quoteId: 'q-navien',
    kind: 'call',
    trade: 'Plumbing',
    equipment: 'Navien NPE-240A',
    diagnosis:
      'The unit locks out on error 003 when a second fixture opens. Inlet screen is packed with scale and the flow sensor reads low.',
    duration: '5 min',
    date: TODAY,
    time: '1:15 PM',
    status: 'pending',
  },
  {
    id: 'w-harper',
    clientId: 'harper',
    quoteId: 'q-flashing',
    kind: 'video',
    trade: 'Roofing',
    equipment: 'Standing-seam metal, chimney',
    diagnosis:
      'Water stains start at the chimney cricket. Step flashing is lifted and the counterflashing was face-nailed through the pan.',
    duration: '7 min',
    date: offsetDate(-1),
    time: '4:40 PM',
    status: 'pending',
  },
  {
    id: 'w-jonah',
    clientId: 'jonah',
    quoteId: 'q-filter',
    kind: 'video',
    trade: 'Home Services',
    equipment: 'Whole-home filter housing',
    diagnosis:
      'The bypass valve drips onto the pan when the softener regenerates. Housing o-rings are flattened and the canister is cloudy.',
    duration: '5 min',
    date: offsetDate(-1),
    time: '11:20 AM',
    status: 'pending',
  },
  {
    id: 'w-sofia',
    clientId: 'sofia',
    quoteId: 'q-heatpump',
    kind: 'video',
    trade: 'HVAC',
    equipment: 'Lennox XC21 4-Ton heat pump',
    diagnosis:
      'Outdoor unit short-cycles in heat. Defrost board never energizes the reversing valve and the outdoor sensor reads open.',
    duration: '9 min',
    date: offsetDate(-1),
    time: '2:10 PM',
    status: 'approved',
  },
  {
    id: 'w-camille',
    clientId: 'camille',
    quoteId: 'q-tesla',
    kind: 'call',
    trade: 'Auto Detailing',
    equipment: '2022 Tesla Model Y',
    diagnosis:
      'Hood and rear quarter show wash marring and rail dust. Paint meters healthy. A one-step correction and ceramic coat will hold.',
    duration: '11 min',
    date: offsetDate(-2),
    time: '3:30 PM',
    status: 'approved',
  },
  {
    id: 'w-owen',
    clientId: 'owen',
    quoteId: 'q-roof',
    kind: 'video',
    trade: 'Roofing',
    equipment: 'Architectural shingles, north slope',
    diagnosis:
      'Wind lifted a run of shingles at the north eave. Underlayment is torn back about six squares. Decking is dry.',
    duration: '6 min',
    date: offsetDate(-2),
    time: '9:50 AM',
    status: 'booked',
  },
  {
    id: 'w-nate',
    clientId: 'nate',
    quoteId: 'q-heater',
    kind: 'video',
    trade: 'Plumbing',
    equipment: 'Bradford White 50-gal gas',
    diagnosis:
      'Rotten-egg odor at the hot taps and a six-year-old anode. Tank is not leaking. Flush and a new anode, plus an expansion tank the install never got.',
    duration: '4 min',
    date: offsetDate(-3),
    time: '8:45 AM',
    status: 'booked',
  },
  {
    id: 'w-lila',
    clientId: 'lila',
    quoteId: 'q-porsche',
    kind: 'video',
    trade: 'Auto Detailing',
    equipment: '2019 Porsche Cayenne',
    diagnosis:
      'Interior is sand and pet hair through the carpets. Leather on the driver bolster is dry, not cracked. Cabin is a candidate for a full interior detail and ceramic.',
    duration: '8 min',
    date: offsetDate(-2),
    time: '5:15 PM',
    status: 'booked',
  },
  {
    id: 'w-andre',
    clientId: 'andre',
    quoteId: 'q-vent',
    kind: 'call',
    trade: 'Home Services',
    equipment: 'Dryer vent and attic',
    diagnosis:
      'The dryer takes two cycles. The vent run is crushed behind the unit and the attic is at about R-19 with gaps at the eaves.',
    duration: '7 min',
    date: offsetDate(-3),
    time: '1:05 PM',
    status: 'booked',
  },
]

const HISTORY = [
  { clientId: 'marcus', service: 'Spring condenser wash', trade: 'HVAC', time: '10:00 AM', end: '11:30 AM' },
  { clientId: 'elena', service: 'Thermostat replacement', trade: 'HVAC', time: '9:00 AM', end: '10:00 AM' },
  { clientId: 'priya', service: 'Kitchen faucet cartridge', trade: 'Plumbing', time: '1:00 PM', end: '2:30 PM' },
  { clientId: 'harper', service: 'Pipe-boot reseal', trade: 'Roofing', time: '8:30 AM', end: '11:00 AM' },
  { clientId: 'jonah', service: 'Softener salt and resin check', trade: 'Home Services', time: '11:00 AM', end: '12:30 PM' },
  { clientId: 'grace', service: 'Recirc pump swap', trade: 'Plumbing', time: '3:00 PM', end: '4:30 PM' },
]

const historyBookings = WEEK.slice(0, todayIndex).map((date, index) => {
  const job = HISTORY[index]
  if (!job) return null
  return { id: `b-past-${index}`, ...job, date, status: 'Completed', quoteId: null }
}).filter(Boolean)

export const BOOKINGS = [
  ...historyBookings,
  {
    id: 'b-owen',
    clientId: 'owen',
    quoteId: 'q-roof',
    date: TODAY,
    time: '9:00 AM',
    end: '11:00 AM',
    service: 'Storm-lifted shingle repair',
    trade: 'Roofing',
    status: 'On site',
  },
  {
    id: 'b-nate',
    clientId: 'nate',
    quoteId: 'q-heater',
    date: TODAY,
    time: '11:30 AM',
    end: '1:00 PM',
    service: 'Water heater anode and flush',
    trade: 'Plumbing',
    status: 'En route',
  },
  {
    id: 'b-andre',
    clientId: 'andre',
    quoteId: 'q-vent',
    date: TODAY,
    time: '2:00 PM',
    end: '4:30 PM',
    service: 'Dryer vent and attic insulation',
    trade: 'Home Services',
    status: 'Booked',
  },
  {
    id: 'b-lila',
    clientId: 'lila',
    quoteId: 'q-porsche',
    date: TODAY,
    time: '4:15 PM',
    end: '6:30 PM',
    service: 'Interior detail and ceramic coat',
    trade: 'Auto Detailing',
    status: 'Booked',
  },
]

const clientMap = Object.fromEntries(CLIENTS.map((client) => [client.id, client]))
const liveClientMap = new Map()

/** Homeowner intakes from /quote register here so cards can resolve a name. */
export function registerLiveClients(clients) {
  liveClientMap.clear()
  for (const client of clients) liveClientMap.set(client.id, client)
}

export function clientById(id) {
  return clientMap[id] || liveClientMap.get(id)
}

function intakeText(client) {
  const slug = client.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/(^-|-$)/g, '')
  return `Jet: your visual intake is ready. Film the equipment when you are in front of it — https://jet.example/intake/${slug}`
}

function approvedText(quote) {
  return `Jet: your quote for ${quote.issue} is approved at ${money(quoteTotal(quote))}. Book a time: https://jet.example/book/${quote.id}`
}

function bookingForQuote(quoteId) {
  return BOOKINGS.find((booking) => booking.quoteId === quoteId)
}

function bookedText(quote) {
  const booking = bookingForQuote(quote.id)
  const client = clientById(quote.clientId)
  if (!booking) return approvedText(quote)
  return `Jet: you’re booked ${formatDay(booking.date)} at ${booking.time} for ${booking.service} at ${client.address}. Reply here if you need to move it.`
}

function threadFor(client) {
  const quote = QUOTES.find((item) => item.clientId === client.id)
  const messages = [
    { id: `${client.id}-in`, from: 'jet', text: intakeText(client), time: '7:42 AM', day: 'Earlier' },
  ]
  if (quote?.status === 'pending') {
    messages.push(
      { id: `${client.id}-them`, from: 'them', text: 'Got it. I sent the walkthrough from the equipment.', time: '8:05 AM', day: 'Today' },
      { id: `${client.id}-build`, from: 'jet', text: 'Received. Jet is pricing the job from the walkthrough and will hold the estimate for your approval.', time: '8:06 AM', day: 'Today' },
    )
  } else if (quote?.status === 'approved') {
    messages.push(
      { id: `${client.id}-them`, from: 'them', text: 'Video is in. Happy to book once the number looks right.', time: '9:12 AM', day: 'Yesterday' },
      { id: `${client.id}-ok`, from: 'jet', text: approvedText(quote), time: '9:40 AM', day: 'Yesterday' },
    )
  } else if (quote?.status === 'booked') {
    messages.push(
      { id: `${client.id}-ok`, from: 'jet', text: approvedText(quote), time: '4:10 PM', day: 'Earlier' },
      { id: `${client.id}-them`, from: 'them', text: 'Approved. That arrival window works.', time: '4:22 PM', day: 'Earlier' },
      { id: `${client.id}-book`, from: 'jet', text: bookedText(quote), time: '4:23 PM', day: 'Today' },
    )
  }
  return { clientId: client.id, messages }
}

export const THREADS = CLIENTS.map(threadFor)

export function countPhrase(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}
