/** Demo data for the Jet owner dashboard — residential trade work only. */

export const OWNER = {
  name: 'Jayver',
  role: 'Owner',
}

export function timeGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export const STATUS_LABEL = {
  pending: 'Pending Owner Approval',
  sent: 'Approved & Sent',
  booked: 'Booked',
}

export function quoteMoney(quote) {
  const parts = quote.parts.reduce((sum, line) => sum + line.amount, 0)
  const labor = quote.labor.reduce((sum, line) => sum + line.amount, 0)
  return { parts, labor, total: parts + labor }
}

export const QUOTES = [
  {
    id: 'Q-1842',
    homeowner: 'Maria Alvarez',
    trade: 'HVAC',
    issue: 'Frozen AC Condenser — 3-Ton Trane',
    address: '418 Maple Ridge Dr',
    status: 'pending',
    parts: [
      { name: 'Condenser fan motor', amount: 285 },
      { name: 'R-410A refrigerant, 3 lb', amount: 186 },
      { name: 'Filter drier and contactor', amount: 169 },
    ],
    labor: [{ name: 'Recover, replace the fan, and recharge', amount: 420 }],
  },
  {
    id: 'Q-1841',
    homeowner: 'James Okonkwo',
    trade: 'HVAC',
    issue: 'Upflow Gas Furnace Burner Fault',
    address: '77 Kiln Street',
    status: 'pending',
    parts: [
      { name: 'Flame sensor', amount: 48 },
      { name: 'Hot surface igniter', amount: 92 },
    ],
    labor: [{ name: 'Pull and replace the burner parts', amount: 285 }],
  },
  {
    id: 'Q-1840',
    homeowner: 'Priya Nandakumar',
    trade: 'Plumbing',
    issue: 'Tankless Water Heater Leak',
    address: '12 Sycamore Court',
    status: 'pending',
    parts: [
      { name: 'Navien heat exchanger', amount: 890 },
      { name: 'Isolation valves', amount: 64 },
    ],
    labor: [{ name: 'Swap the exchanger and pressure-test', amount: 420 }],
  },
  {
    id: 'Q-1837',
    homeowner: 'Elena Vasquez',
    trade: 'Auto Detailing',
    issue: 'Paint correction and ceramic coat',
    address: '14 Lantern Way',
    status: 'sent',
    parts: [
      { name: 'Compound and polish', amount: 85 },
      { name: 'Ceramic coating kit', amount: 220 },
    ],
    labor: [{ name: 'Correction and coat, 6 hours', amount: 480 }],
  },
  {
    id: 'Q-1835',
    homeowner: 'Marcus Hale',
    trade: 'HVAC',
    issue: 'Heat pump short-cycling',
    address: '301 Harbor Street',
    status: 'sent',
    parts: [
      { name: 'Defrost control board', amount: 210 },
      { name: 'Run capacitor', amount: 42 },
    ],
    labor: [{ name: 'Diagnose and replace the board', amount: 240 }],
  },
  {
    id: 'Q-1833',
    homeowner: 'Derek Hollis',
    trade: 'Roofing',
    issue: 'Wind-lifted architectural shingles',
    address: '90 Birch Lane',
    status: 'booked',
    parts: [
      { name: 'Architectural shingles, 8 squares', amount: 640 },
      { name: 'Underlayment and ridge cap', amount: 180 },
    ],
    labor: [{ name: 'Tear-off and relay the south slope', amount: 720 }],
  },
  {
    id: 'Q-1831',
    homeowner: 'Tom Brennan',
    trade: 'Home Services',
    issue: 'Pre-listing deep clean',
    address: '22 Cedar Court',
    status: 'booked',
    parts: [{ name: 'Cleaners and floor pads', amount: 65 }],
    labor: [{ name: 'Kitchen, baths, and floors, 5 hours', amount: 375 }],
  },
]

export const CALLS = [
  {
    id: 'c1',
    caller: 'Maria Alvarez',
    trade: 'HVAC',
    issue: 'Upstairs rooms are warm. The outdoor condenser is a block of ice.',
    duration: '4:12',
    when: 'Today, 8:14 AM',
    outcome: 'Walkthrough Sent',
    day: 0,
  },
  {
    id: 'c2',
    caller: 'James Okonkwo',
    trade: 'HVAC',
    issue: 'Furnace clicks, then nothing. No heat on the main floor.',
    duration: '6:40',
    when: 'Today, 9:02 AM',
    outcome: 'Estimate Built',
    day: 0,
  },
  {
    id: 'c3',
    caller: 'Priya Nandakumar',
    trade: 'Plumbing',
    issue: 'Tankless heater is dripping onto the garage floor.',
    duration: '5:05',
    when: 'Today, 10:18 AM',
    outcome: 'Walkthrough Sent',
    day: 0,
  },
  {
    id: 'c4',
    caller: 'Derek Hollis',
    trade: 'Roofing',
    issue: 'Shingles lifted on the south slope after last night’s wind.',
    duration: '3:48',
    when: 'Today, 7:40 AM',
    outcome: 'Booked',
    day: 0,
  },
  {
    id: 'c5',
    caller: 'Elena Vasquez',
    trade: 'Auto Detailing',
    issue: 'Swirl marks on a black Model Y. Wants a ceramic coat.',
    duration: '7:22',
    when: 'Yesterday, 4:40 PM',
    outcome: 'Booked',
    day: -1,
  },
  {
    id: 'c6',
    caller: 'Tom Brennan',
    trade: 'Home Services',
    issue: 'Whole-house clean before listing photos on Friday.',
    duration: '4:55',
    when: 'Yesterday, 2:15 PM',
    outcome: 'Booked',
    day: -1,
  },
  {
    id: 'c7',
    caller: 'Alicia Nguyen',
    trade: 'Plumbing',
    issue: 'Kitchen sink is slow and the line gurgles when the washer drains.',
    duration: '3:10',
    when: 'Yesterday, 11:02 AM',
    outcome: 'Walkthrough Sent',
    day: -1,
  },
  {
    id: 'c8',
    caller: 'Marcus Hale',
    trade: 'HVAC',
    issue: 'Heat pump short-cycles after sunset. Ice on the outdoor coil.',
    duration: '5:33',
    when: 'Monday, 3:48 PM',
    outcome: 'Booked',
    day: -3,
  },
]

export const WALKTHROUGHS = [
  {
    id: 'w1',
    quoteId: 'Q-1842',
    homeowner: 'Maria Alvarez',
    trade: 'HVAC',
    equipment: '3-ton Trane condenser',
    notes: 'Coil is frozen solid. Outdoor fan is not spinning. Suction line is sweating back to the compressor — low charge plus a seized fan motor.',
    parts: 640,
    labor: 420,
    duration: '2:14',
    status: 'Needs review',
    when: 'Today, 8:22 AM',
  },
  {
    id: 'w2',
    quoteId: 'Q-1841',
    homeowner: 'James Okonkwo',
    trade: 'HVAC',
    equipment: 'Carrier upflow gas furnace',
    notes: 'Burners will not light. Flame sensor is coated and the hot-surface igniter glows weak. Inducer runs, then the board locks out.',
    parts: 140,
    labor: 285,
    duration: '1:48',
    status: 'Complete',
    when: 'Today, 9:11 AM',
  },
  {
    id: 'w3',
    quoteId: 'Q-1840',
    homeowner: 'Priya Nandakumar',
    trade: 'Plumbing',
    equipment: 'Navien NPE-240A tankless',
    notes: 'Live look at the heat exchanger. Water is weeping at the joint and tracking down the cabinet. Isolation valves are original.',
    parts: 954,
    labor: 420,
    duration: '3:02',
    status: 'Live',
    when: 'Today, 10:26 AM',
  },
  {
    id: 'w4',
    quoteId: 'Q-1837',
    homeowner: 'Elena Vasquez',
    trade: 'Auto Detailing',
    equipment: 'Tesla Model Y, black paint',
    notes: 'Hood and rear quarters show oxidation and circular swirls. Paint has enough clear for a correction, then a ceramic coat.',
    parts: 305,
    labor: 480,
    duration: '4:20',
    status: 'Complete',
    when: 'Yesterday, 4:51 PM',
  },
  {
    id: 'w5',
    quoteId: null,
    homeowner: 'Alicia Nguyen',
    trade: 'Plumbing',
    equipment: 'Kitchen drain, camera at 18 ft',
    notes: 'Camera shows a belly in the line holding grease. No break in the pipe. A spot repair can wait until you see the clip.',
    parts: 0,
    labor: 185,
    duration: '6:05',
    status: 'Needs review',
    when: 'Yesterday, 11:14 AM',
  },
  {
    id: 'w6',
    quoteId: 'Q-1833',
    homeowner: 'Derek Hollis',
    trade: 'Roofing',
    equipment: 'Architectural shingles, south slope',
    notes: 'Tabs are lifted along the eave. Underlayment is exposed at the ridge. About eight squares need to come off and go back down.',
    parts: 820,
    labor: 720,
    duration: '2:36',
    status: 'Complete',
    when: 'Today, 7:52 AM',
  },
]

export const LEADS = [
  { id: 'maria', name: 'Maria Alvarez', trade: 'HVAC', issue: 'Frozen AC condenser', phone: '(512) 555-0148' },
  { id: 'james', name: 'James Okonkwo', trade: 'HVAC', issue: 'Furnace burner fault', phone: '(512) 555-0174' },
  { id: 'priya', name: 'Priya Nandakumar', trade: 'Plumbing', issue: 'Tankless heater leak', phone: '(512) 555-0190' },
  { id: 'elena', name: 'Elena Vasquez', trade: 'Auto Detailing', issue: 'Ceramic coat', phone: '(512) 555-0116' },
  { id: 'derek', name: 'Derek Hollis', trade: 'Roofing', issue: 'Wind-lifted shingles', phone: '(512) 555-0162' },
  { id: 'tom', name: 'Tom Brennan', trade: 'Home Services', issue: 'Pre-listing clean', phone: '(512) 555-0133' },
  { id: 'alicia', name: 'Alicia Nguyen', trade: 'Plumbing', issue: 'Slow kitchen drain', phone: '(512) 555-0188' },
  { id: 'marcus', name: 'Marcus Hale', trade: 'HVAC', issue: 'Heat pump short-cycle', phone: '(512) 555-0104' },
]

export const THREADS = {
  maria: [
    { id: 'maria-1', from: 'jet', time: '8:16 AM', text: 'Hi Maria — this is Jet. I took your call about the AC that stopped cooling. Start a live video walkthrough here: jet.app/w/maria-ac' },
    { id: 'maria-2', from: 'them', time: '8:18 AM', text: 'On it. The outdoor unit is a solid block of ice.' },
    { id: 'maria-3', from: 'jet', time: '8:24 AM', text: 'Walkthrough received. 3-ton Trane condenser, coil frozen solid. I am building the estimate for Jayver to approve.' },
  ],
  james: [
    { id: 'james-1', from: 'jet', time: '9:04 AM', text: 'Hi James — this is Jet. Open a live walkthrough of the furnace so I can see the burner: jet.app/w/james-furnace' },
    { id: 'james-2', from: 'them', time: '9:06 AM', text: 'Pointing the phone at the burner door now.' },
    { id: 'james-3', from: 'jet', time: '9:14 AM', text: 'Got it. Igniter is weak and the flame sensor is coated. Estimate is with Jayver for approval.' },
  ],
  priya: [
    { id: 'priya-1', from: 'jet', time: '10:20 AM', text: 'Hi Priya — this is Jet. Here is the live walkthrough link for the leaking tankless heater: jet.app/w/priya-tankless' },
    { id: 'priya-2', from: 'them', time: '10:22 AM', text: 'Water is coming out of the bottom of the cabinet.' },
    { id: 'priya-3', from: 'jet', time: '10:29 AM', text: 'Watching the Navien now. Heat exchanger is weeping. I will send Jayver the estimate.' },
  ],
  elena: [
    { id: 'elena-1', from: 'jet', time: 'Yesterday', text: 'Hi Elena — this is Jet. Walk the paint with me here: jet.app/w/elena-model-y' },
    { id: 'elena-2', from: 'jet', time: 'Yesterday', text: 'Jayver approved the paint correction and ceramic coat. Total $785. Book a bay: jet.app/book/elena' },
    { id: 'elena-3', from: 'jet', time: 'Yesterday', text: 'You’re booked today at 3:30 PM for the ceramic coat at 14 Lantern Way. We will text when the bay is open.' },
    { id: 'elena-4', from: 'them', time: 'Yesterday', text: 'Thursday was my guess — today at 3:30 works better. Thank you.' },
  ],
  derek: [
    { id: 'derek-1', from: 'jet', time: '7:42 AM', text: 'Hi Derek — this is Jet. Show me the lifted shingles here: jet.app/w/derek-roof' },
    { id: 'derek-2', from: 'jet', time: '7:55 AM', text: 'Jayver approved the south-slope repair. Total $1,540. Your booking link: jet.app/book/derek' },
    { id: 'derek-3', from: 'jet', time: '7:56 AM', text: 'You’re booked today at 8:00 AM for the wind-damaged shingles at 90 Birch Lane. The crew will text when they are on the way.' },
    { id: 'derek-4', from: 'them', time: '7:58 AM', text: 'Gate code is 4419. See you at 8.' },
  ],
  tom: [
    { id: 'tom-1', from: 'jet', time: 'Yesterday', text: 'Hi Tom — this is Jet. Send a walkthrough of the rooms you want cleaned: jet.app/w/tom-listing' },
    { id: 'tom-2', from: 'jet', time: 'Yesterday', text: 'Jayver approved the pre-listing deep clean. Total $440. Book the crew: jet.app/book/tom' },
    { id: 'tom-3', from: 'jet', time: 'Yesterday', text: 'You’re booked today at 10:30 AM at 22 Cedar Court. Kitchen, baths, and floors before Friday’s photos.' },
    { id: 'tom-4', from: 'them', time: 'Yesterday', text: 'Lockbox is on the front handle. Photos are Friday at noon.' },
  ],
  alicia: [
    { id: 'alicia-1', from: 'jet', time: 'Yesterday', text: 'Hi Alicia — this is Jet. Start a camera walkthrough of the kitchen drain: jet.app/w/alicia-drain' },
    { id: 'alicia-2', from: 'them', time: 'Yesterday', text: 'The sink takes a minute to empty, and the washer makes it gurgle.' },
    { id: 'alicia-3', from: 'jet', time: 'Yesterday', text: 'Clip is in. There is a belly in the line at 18 feet. Jayver has it to review before we price a spot repair.' },
  ],
  marcus: [
    { id: 'marcus-1', from: 'jet', time: 'Monday', text: 'Hi Marcus — this is Jet. Walk the outdoor heat pump with me: jet.app/w/marcus-heatpump' },
    { id: 'marcus-2', from: 'jet', time: 'Monday', text: 'Jayver approved the defrost board and capacitor. Total $492. Book the repair: jet.app/book/marcus' },
    { id: 'marcus-3', from: 'jet', time: 'Monday', text: 'You’re booked today at 1:00 PM at 301 Harbor Street for the short-cycling heat pump.' },
    { id: 'marcus-4', from: 'them', time: 'Monday', text: 'Side gate is unlocked. The unit is on the north wall.' },
  ],
}

export const BOOKINGS = [
  { id: 'b1', day: 0, time: '8:00 AM', sort: 8, homeowner: 'Derek Hollis', trade: 'Roofing', service: 'Wind-lifted shingle repair', status: 'En route', address: '90 Birch Lane', notes: 'Eight squares on the south slope. Gate code 4419. Underlayment is exposed at the ridge.' },
  { id: 'b2', day: 0, time: '10:30 AM', sort: 10.5, homeowner: 'Tom Brennan', trade: 'Home Services', service: 'Pre-listing deep clean', status: 'Scheduled', address: '22 Cedar Court', notes: 'Kitchen, baths, and floors. Listing photos are Friday. Lockbox is on the front handle.' },
  { id: 'b3', day: 0, time: '1:00 PM', sort: 13, homeowner: 'Marcus Hale', trade: 'HVAC', service: 'Heat pump repair', status: 'Booked', address: '301 Harbor Street', notes: 'Defrost board and run capacitor. Unit is on the north wall. Side gate is unlocked.' },
  { id: 'b4', day: 0, time: '3:30 PM', sort: 15.5, homeowner: 'Elena Vasquez', trade: 'Auto Detailing', service: 'Ceramic coat', status: 'Scheduled', address: '14 Lantern Way', notes: 'Paint correction first, then ceramic on the black Model Y. Bay time is about six hours.' },
  { id: 'b5', day: -1, time: '11:00 AM', sort: 11, homeowner: 'Marcus Hale', trade: 'HVAC', service: 'Heat pump diagnosis', status: 'Done', address: '301 Harbor Street', notes: 'Found a failed defrost board. Repair is on today’s board.' },
  { id: 'b6', day: -2, time: '2:00 PM', sort: 14, homeowner: 'Tom Brennan', trade: 'Home Services', service: 'Listing walkthrough', status: 'Done', address: '22 Cedar Court', notes: 'Scoped the rooms for Friday’s photos. Deep clean is booked for today.' },
  { id: 'b7', day: 1, time: '9:00 AM', sort: 9, homeowner: 'Alicia Nguyen', trade: 'Plumbing', service: 'Kitchen drain camera', status: 'Scheduled', address: '705 Westover Ave', notes: 'Belly in the line at 18 feet. Confirm the spot before pricing a repair.' },
  { id: 'b8', day: 2, time: '11:30 AM', sort: 11.5, homeowner: 'Derek Hollis', trade: 'Roofing', service: 'Ridge-cap touch up', status: 'Scheduled', address: '90 Birch Lane', notes: 'Follow-up after today’s slope repair. Check the ridge and the eave.' },
  { id: 'b9', day: -3, time: '9:30 AM', sort: 9.5, homeowner: 'Elena Vasquez', trade: 'Auto Detailing', service: 'Paint inspection', status: 'Done', address: '14 Lantern Way', notes: 'Clear coat can take a correction. Ceramic coat is on today’s board.' },
  { id: 'b10', day: 3, time: '8:30 AM', sort: 8.5, homeowner: 'Tom Brennan', trade: 'Home Services', service: 'Window and baseboard detail', status: 'Scheduled', address: '22 Cedar Court', notes: 'Second pass if Friday’s photos need the edges sharper.' },
]

export const NOTIFICATIONS = [
  { id: 'n1', icon: 'video', tone: 'peach', title: 'Walkthrough ready', body: 'Maria Alvarez · 3-ton Trane condenser', time: '12m', unread: true },
  { id: 'n2', icon: 'receipt', tone: 'sky', title: 'Quote needs approval', body: 'James Okonkwo · furnace burner fault', time: '1h', unread: true },
  { id: 'n3', icon: 'calendar', tone: 'mint', title: 'Crew is booked', body: 'Derek Hollis · shingle repair, today 8:00 AM', time: '2h', unread: false },
]

export function weekDays(anchor = new Date()) {
  const start = new Date(anchor)
  start.setHours(12, 0, 0, 0)
  const weekday = start.getDay()
  const mondayShift = weekday === 0 ? -6 : 1 - weekday
  start.setDate(start.getDate() + mondayShift)
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const noon = new Date(date)
    noon.setHours(12, 0, 0, 0)
    const offset = Math.round((noon - today) / 86400000)
    return {
      offset,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      num: date.getDate(),
      title: date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
    }
  })
}

export function dayTitle(offset) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}
