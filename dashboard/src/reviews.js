/** Still frames and recorded walkthroughs for the owner review drawer. */

const media = (file) => `${import.meta.env.BASE_URL}media/${file}`

function shot(set, frames) {
  return {
    duration: set.duration,
    video: media(set.video),
    poster: media(set.poster),
    frames: frames.map((frame) => ({
      t: frame.t,
      title: frame.title,
      image: media(frame.image),
      customer: Boolean(frame.customer),
    })),
  }
}

const AC = {
  duration: 25,
  video: 'ac-condenser.mp4',
  poster: 'ac-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'ac-wide.jpg', customer: true },
    { t: 8, title: 'Ice buildup on suction line', image: 'ac-ice.jpg' },
    { t: 16, title: 'Nameplate & model tag', image: 'ac-tag.jpg' },
    { t: 22, title: 'Fan grille and cabinet', image: 'ac-fan.jpg' },
  ],
}

const FURNACE = {
  duration: 42,
  video: 'furnace.mp4',
  poster: 'fur-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'fur-wide.jpg', customer: true },
    { t: 12, title: 'Burner door and ignitor', image: 'fur-door.jpg' },
    { t: 24, title: 'Flue and inducer', image: 'fur-flue.jpg' },
    { t: 36, title: 'Gas line at the cabinet', image: 'fur-pipe.jpg' },
  ],
}

const TANK = {
  duration: 38,
  video: 'tankless.mp4',
  poster: 'tank-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'tank-wide.jpg', customer: true },
    { t: 10, title: 'Drip at the heat exchanger', image: 'tank-drip.jpg' },
    { t: 22, title: 'Isolation valves', image: 'tank-valves.jpg' },
    { t: 32, title: 'Pressure gauge', image: 'tank-gauge.jpg' },
  ],
}

const ROOF = {
  duration: 28,
  video: 'roof.mp4',
  poster: 'roof-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'roof-wide.jpg', customer: true },
    { t: 8, title: 'Lifted step flashing', image: 'roof-flash.jpg' },
    { t: 16, title: 'Water stain below the cricket', image: 'roof-stain.jpg' },
    { t: 24, title: 'Pan and counterflashing', image: 'roof-pan.jpg' },
  ],
}

const PAINT = {
  duration: 24,
  video: 'detail.mp4',
  poster: 'paint-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'paint-wide.jpg', customer: true },
    { t: 8, title: 'Wash marring in the clearcoat', image: 'paint-swirl.jpg' },
    { t: 18, title: 'Hood edge and panel gap', image: 'paint-edge.jpg' },
  ],
}

const FILTER = {
  duration: 20,
  video: 'filter.mp4',
  poster: 'filter-wide.jpg',
  frames: [
    { t: 0, title: 'Customer photo', image: 'filter-wide.jpg', customer: true },
    { t: 7, title: 'Drip into the pan', image: 'filter-drip.jpg' },
    { t: 14, title: 'Bypass valve', image: 'filter-valve.jpg' },
  ],
}

const ELECTRICAL = 'Electrical burn or blown fuse. Lockout/tagout and power off before any board or wiring work.'

export const REVIEW_DETAILS = {
  'q-ac': {
    ...shot(AC, AC.frames),
    urgency: 'urgent',
    summary: 'Ice has locked the condenser and the fan motor is not turning. Oil at the service valve points to a slow leak.',
    problem: 'The outdoor unit stopped spinning, and ice is building on the line.',
    spotted: 'A sheet of ice on the suction line, a fan that does not turn, and an oily service valve.',
    equipment: { brand: 'Trane', model: 'XR14 3-Ton', location: 'South side yard' },
    needs: ['Fan motor', 'R-410A', 'Contactor'],
    safety: null,
    scope: {
      diagnosis: 'The condenser is iced solid and the fan motor is seized. Recover, weigh in a fresh charge, and replace the motor, contactor, and capacitor before the coil is asked to run again.',
      steps: [
        'Pull the disconnect and confirm zero voltage at the contactor.',
        'Recover the remaining charge and replace the fan motor.',
        'Replace the contactor and capacitor.',
        'Weigh in R-410A to the nameplate and confirm the fan amps.',
      ],
      parts: ['Condenser fan motor', 'R-410A refrigerant, 4 lb', 'Contactor and capacitor'],
      safety: 'Lock out the outdoor disconnect. Do not chip ice off the coil.',
      duration: '2.5 hours on site',
    },
  },
  'q-furnace': {
    ...shot(FURNACE, FURNACE.frames),
    urgency: 'emergency',
    summary: 'The furnace lights, then drops out, with a burning smell and a spark at the board.',
    problem: 'Burning, smoke, or sparking when the furnace tries to start.',
    spotted: 'A dull ignitor, an oxidized flame sensor, soot at the burner, and a rattling inducer.',
    equipment: { brand: 'American Standard', model: 'Upflow gas furnace', location: 'Basement mechanical room' },
    needs: ['Ignitor', 'Flame sensor', 'Inducer'],
    safety: ELECTRICAL,
    scope: {
      diagnosis: 'The burner proves flame and then drops. The ignitor is weak, the sensor is coated, and the inducer bearing is noisy. Treat the cabinet as an electrical and gas hazard until it is locked out.',
      steps: [
        'Kill power at the switch and the breaker. Lock and tag both.',
        'Shut the gas cock and confirm the burners are cold.',
        'Replace the hot-surface ignitor and flame sensor.',
        'Replace the inducer, restore gas, and watch a full heat cycle.',
      ],
      parts: ['Hot-surface ignitor', 'Flame sensor', 'Inducer motor'],
      safety: ELECTRICAL,
      duration: '3 hours on site',
    },
  },
  'q-tankless': {
    ...shot(TANK, TANK.frames),
    urgency: 'urgent',
    summary: 'A steady drip at the heat-exchanger joint while the Rheem is still firing. Both isolation valves are weeping.',
    problem: 'Water is leaking from the tankless heater onto the wall.',
    spotted: 'An active drip under the cabinet, wet isolation valves, and a clear exhaust.',
    equipment: { brand: 'Rheem', model: 'Tankless 199K BTU', location: 'Utility closet' },
    needs: ['Gasket kit', 'Filter screen', 'Isolation valves'],
    safety: 'Active water leak at the heat exchanger. Shut the isolation valves and kill the gas before any cabinet work.',
    scope: {
      diagnosis: 'The heat-exchanger joint is leaking under pressure and the original isolation valves no longer seal. The unit can stay in service only until the valves are closed.',
      steps: [
        'Close both isolation valves and the gas cock.',
        'Relieve pressure and open the cabinet.',
        'Replace the heat-exchanger gasket and the inlet screen.',
        'Install new isolation valves, refill, and fire the unit.',
      ],
      parts: ['Heat-exchanger gasket kit', 'Inlet filter screen', 'Isolation valves'],
      safety: 'Isolate water and gas before the cabinet comes off. Keep a pan under the drip until the valves are shut.',
      duration: '2.5 hours on site',
    },
  },
  'q-flashing': {
    ...shot(ROOF, ROOF.frames),
    urgency: null,
    summary: 'Water is entering at the chimney. Step flashing is lifted and the counterflashing was face-nailed through the pan.',
    problem: 'A stain showed up on the ceiling after rain, starting near the chimney.',
    spotted: 'Lifted step flashing, a wet cricket, and nail holes through the pan.',
    equipment: { brand: 'Standing seam', model: 'Chimney flashing', location: 'Upper roof, chimney' },
    needs: ['Step flashing', 'Counterflashing', 'Sealant'],
    safety: null,
    scope: {
      diagnosis: 'The leak path starts at the chimney cricket. The step flashing is lifted and the counterflashing is face-nailed, so water runs under the pan.',
      steps: [
        'Stage the roof and check the deck for soft spots.',
        'Pull the failed step flashing and counterflashing.',
        'Set new step flashing and a soldered counterflashing.',
        'Seal the cricket and water-test the pan.',
      ],
      parts: ['Step flashing', 'Counterflashing', 'High-temp sealant'],
      safety: 'Tie off on the upper roof. Do not walk the wet seam.',
      duration: '4 hours on site',
    },
  },
  'q-filter': {
    ...shot(FILTER, FILTER.frames),
    urgency: null,
    summary: 'The bypass valve drips into the pan whenever the softener regenerates. The housing o-rings are flat.',
    problem: 'Water collects under the filter housing after the softener runs.',
    spotted: 'A drip at the bypass, a cloudy canister, and flattened o-rings.',
    equipment: { brand: 'Whole-home filter', model: 'Bypass housing', location: 'Basement mechanical room' },
    needs: ['Bypass valve', 'O-rings'],
    safety: 'Active drip at the bypass. Shut the valve before the housing is opened.',
    scope: {
      diagnosis: 'The bypass no longer seals during regeneration, and the canister o-rings are compressed. The pan is doing the work the valve should do.',
      steps: [
        'Shut the bypass and relieve housing pressure.',
        'Replace the bypass valve and the housing o-rings.',
        'Seat a new canister and open the valve slowly.',
        'Run a regeneration and confirm the pan stays dry.',
      ],
      parts: ['Bypass valve', 'Housing o-rings'],
      safety: 'Isolate the bypass before the sump comes off.',
      duration: '1.5 hours on site',
    },
  },
  'q-navien': {
    ...shot(TANK, [
      { t: 0, title: 'Customer photo', image: 'tank-wide.jpg', customer: true },
      { t: 12, title: 'Inlet screen and scale', image: 'tank-gauge.jpg' },
      { t: 26, title: 'Isolation valves', image: 'tank-valves.jpg' },
    ]),
    urgency: null,
    summary: 'The Navien locks out on error 003 when a second fixture opens. The inlet screen is packed and the flow sensor reads low.',
    problem: 'Hot water dies as soon as a second tap opens, and the unit shows error 003.',
    spotted: 'Scale on the inlet screen and a flow reading that falls off under demand.',
    equipment: { brand: 'Navien', model: 'NPE-240A', location: 'Mechanical closet' },
    needs: ['Descale kit', 'Flow sensor'],
    safety: null,
    scope: {
      diagnosis: 'Error 003 is a flow fault. The inlet screen is scaled shut and the sensor cannot see a full fixture draw.',
      steps: [
        'Close the isolation valves and pull the inlet screen.',
        'Descale the heat exchanger.',
        'Replace the flow sensor.',
        'Open two fixtures and confirm the unit stays lit.',
      ],
      parts: ['Descale kit', 'Flow sensor'],
      safety: 'Shut gas and water before the sensor comes out.',
      duration: '2 hours on site',
    },
  },
  'q-heatpump': {
    ...shot(AC, [
      { t: 0, title: 'Customer photo', image: 'ac-wide.jpg', customer: true },
      { t: 8, title: 'Outdoor coil and fan', image: 'ac-fan.jpg' },
      { t: 16, title: 'Cabinet and sensor', image: 'ac-tag.jpg' },
    ]),
    urgency: null,
    summary: 'The heat pump short-cycles in heat. The defrost board never shifts the reversing valve.',
    problem: 'The outdoor unit starts, runs a minute, and shuts off while the house is still cold.',
    spotted: 'An outdoor sensor that reads open and a reversing valve that never energizes.',
    equipment: { brand: 'Lennox', model: 'XC21 4-Ton', location: 'Rear yard' },
    needs: ['Defrost board', 'Outdoor sensor'],
    safety: null,
    scope: {
      diagnosis: 'Short-cycling in heat is the defrost board and an open outdoor sensor. The reversing valve never gets the signal to shift.',
      steps: [
        'Lock out the outdoor disconnect.',
        'Replace the outdoor sensor and confirm the ohm reading.',
        'Replace the defrost board.',
        'Run a forced defrost and watch a full heat cycle.',
      ],
      parts: ['Defrost control board', 'Outdoor sensor'],
      safety: 'Lock out the disconnect before the board is touched.',
      duration: '2 hours on site',
    },
  },
  'q-tesla': {
    ...shot(PAINT, PAINT.frames),
    urgency: null,
    summary: 'Hood and quarter panels show wash marring and rail dust. The paint meters healthy for a one-step and ceramic.',
    problem: 'The paint looks dull and scratched after a tunnel wash.',
    spotted: 'Swirl marks in the clearcoat and rail dust along the hood, with sound paint underneath.',
    equipment: { brand: 'Tesla', model: '2022 Model Y', location: 'Driveway' },
    needs: ['Ceramic kit', 'Iron remover'],
    safety: null,
    scope: {
      diagnosis: 'The clearcoat is marred, not burned through. A one-step correction and ceramic coat will hold.',
      steps: [
        'Wash, iron-decontaminate, and clay the panels.',
        'One-step the hood, quarters, and bumper.',
        'Panel-wipe and lay the ceramic coat.',
        'Cure under cover and walk the owner through the wash rules.',
      ],
      parts: ['Ceramic coating kit', 'Iron remover and clay'],
      safety: 'Keep compounds off the glass and the camera housings.',
      duration: '6 hours on site',
    },
  },
  'q-roof': {
    ...shot(ROOF, [
      { t: 0, title: 'Customer photo', image: 'roof-wide.jpg', customer: true },
      { t: 9, title: 'Lifted course at the eave', image: 'roof-flash.jpg' },
      { t: 18, title: 'Torn underlayment', image: 'roof-stain.jpg' },
    ]),
    urgency: null,
    summary: 'Wind lifted a run of shingles on the north eave. Underlayment is torn and the deck is still dry.',
    problem: 'Shingles lifted in the storm along the north edge of the roof.',
    spotted: 'A lifted course, torn underlayment about six squares back, and dry decking.',
    equipment: { brand: 'Architectural shingles', model: 'North slope', location: 'North eave' },
    needs: ['Shingles', 'Ice and water', 'Ridge cap'],
    safety: null,
    scope: {
      diagnosis: 'The north eave took the wind. Underlayment is torn but the deck has not taken water yet, so this is a repair and not a replacement.',
      steps: [
        'Strip the damaged course and check the deck.',
        'Set ice and water shield on the eave.',
        'Install six squares and a new ridge cap.',
        'Seal the nail line and photograph the finished eave.',
      ],
      parts: ['Architectural shingles, 6 squares', 'Ice and water shield', 'Ridge cap'],
      safety: 'Anchor at the ridge. Do not stage on the torn underlayment.',
      duration: '5 hours on site',
    },
  },
  'q-heater': {
    ...shot(TANK, [
      { t: 0, title: 'Customer photo', image: 'tank-wide.jpg', customer: true },
      { t: 10, title: 'Connections and draft', image: 'tank-valves.jpg' },
      { t: 24, title: 'Valve group', image: 'tank-gauge.jpg' },
    ]),
    urgency: null,
    summary: 'Rotten-egg odor at the hot taps and a six-year-old anode. The tank itself is not leaking.',
    problem: 'Hot water smells like sulfur, and the heater has never had an expansion tank.',
    spotted: 'A tired anode, clear fittings, and no expansion tank on the cold inlet.',
    equipment: { brand: 'Bradford White', model: '50-gal gas', location: 'Garage' },
    needs: ['Anode rod', 'Expansion tank'],
    safety: 'Gas smell at the hot taps. Ventilate, and do not cycle the burner until the draft is confirmed.',
    scope: {
      diagnosis: 'The odor is a spent anode, not a tank leak. The install also never received an expansion tank.',
      steps: [
        'Ventilate the garage and confirm the draft hood.',
        'Shut gas and water, then flush the tank.',
        'Replace the anode rod.',
        'Add the expansion tank and relight.',
      ],
      parts: ['Anode rod', 'Expansion tank'],
      safety: 'Ventilate before relighting. Confirm draft with a smoke test.',
      duration: '2 hours on site',
    },
  },
  'q-porsche': {
    ...shot(PAINT, [
      { t: 0, title: 'Customer photo', image: 'paint-wide.jpg', customer: true },
      { t: 8, title: 'Driver bolster', image: 'paint-edge.jpg' },
      { t: 16, title: 'Clearcoat condition', image: 'paint-swirl.jpg' },
    ]),
    urgency: null,
    summary: 'Sand and pet hair through the carpets. The driver bolster is dry, not cracked. The cabin wants a full interior detail and ceramic.',
    problem: 'The interior is full of sand and the leather on the driver seat looks dull.',
    spotted: 'Sand in the carpets, pet hair in the bolsters, and dry leather that has not cracked.',
    equipment: { brand: 'Porsche', model: '2019 Cayenne', location: 'Garage' },
    needs: ['Interior ceramic', 'Leather kit'],
    safety: null,
    scope: {
      diagnosis: 'This is an interior job. The leather is dry but intact, and the carpets will come back with a full extraction.',
      steps: [
        'Vacuum, blow out the tracks, and extract the carpets.',
        'Clean and feed the leather.',
        'Dress the plastics and lay interior ceramic.',
        'Reset the cabin filter reminder with the owner.',
      ],
      parts: ['Interior ceramic kit', 'Leather cleaner and dye'],
      safety: 'Disconnect the battery maintainer before wet extraction near the seats.',
      duration: '5 hours on site',
    },
  },
  'q-vent': {
    ...shot(FURNACE, [
      { t: 0, title: 'Customer photo', image: 'fur-wide.jpg', customer: true },
      { t: 14, title: 'Crushed vent run', image: 'fur-pipe.jpg' },
      { t: 30, title: 'Mechanical room', image: 'fur-flue.jpg' },
    ]),
    urgency: null,
    summary: 'The dryer takes two cycles. The vent is crushed behind the unit and the attic is about R-19 with open eaves.',
    problem: 'Clothes take two cycles to dry, and the laundry room runs hot.',
    spotted: 'A crushed vent behind the dryer and thin, gapped attic insulation.',
    equipment: { brand: 'Dryer vent', model: 'Attic insulation', location: 'Laundry and attic' },
    needs: ['Vent kit', 'Insulation'],
    safety: null,
    scope: {
      diagnosis: 'The long dry time is a crushed vent, not the dryer. The attic is under-insulated at the eaves, which is a separate scope on the same visit.',
      steps: [
        'Pull the dryer and photograph the crushed run.',
        'Replace the vent with a smooth metal run.',
        'Air-seal the eaves and blow the attic to spec.',
        'Confirm airflow at the exterior hood.',
      ],
      parts: ['Dryer vent kit', 'Attic insulation, 12 bags'],
      safety: 'Kill the dryer breaker before the unit is pulled. Watch footing in the attic.',
      duration: '5 hours on site',
    },
  },
}

const liveDetails = new Map()

/** Review drawers for live /quote intakes. Seeded records stay in REVIEW_DETAILS. */
export function registerLiveDetails(details) {
  liveDetails.clear()
  for (const [id, detail] of details) liveDetails.set(id, detail)
}

export function detailFor(id) {
  return REVIEW_DETAILS[id] ?? liveDetails.get(id) ?? null
}

export function clockLabel(seconds) {
  const whole = Math.max(0, Math.round(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
