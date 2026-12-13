import { useId, useState } from 'react'
import { compact, niceScale } from '../lib/numbers'

/* ------------------------------------------------------------------
   Chart building blocks for the CRM dashboard.

   Everything is laid out in percentages (SVG in a 0–100 viewBox with
   non-scaling strokes, HTML for dots, labels and tooltips), so the
   charts never measure the DOM. That keeps them exact under the
   shell's CSS zoom and lets them resize with their card for free.

   Colours come from tokens in crm.css: --c1…--c5 for categories
   (fixed order, validated for colour-blind separation in both themes)
   and --o1…--o5 for ordered steps such as funnel stages.
   ------------------------------------------------------------------ */

const pct = (v, max) => (max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0)

/** Monotone cubic curve (Fritsch–Carlson) — smooth, but never overshoots the data. */
function curve(pts) {
  const n = pts.length
  if (n === 0) return ''
  const f = (v) => v.toFixed(2)
  if (n === 1) return `M${f(pts[0][0])},${f(pts[0][1])}`
  const dx = []
  const m = []
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0]
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]
  }
  const t = [m[0]]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2
  t[n - 1] = m[n - 2]
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0
      t[i + 1] = 0
      continue
    }
    const a = t[i] / m[i]
    const b = t[i + 1] / m[i]
    const s = a * a + b * b
    if (s > 9) {
      const k = 3 / Math.sqrt(s)
      t[i] = k * a * m[i]
      t[i + 1] = k * b * m[i]
    }
  }
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${f(pts[i][0] + h)},${f(pts[i][1] + t[i] * h)} ${f(pts[i + 1][0] - h)},${f(pts[i + 1][1] - t[i + 1] * h)} ${f(pts[i + 1][0])},${f(pts[i + 1][1])}`
  }
  return d
}

/* ---------------- shared pieces ---------------- */
function YAxis({ ticks, max, format }) {
  return (
    <div className="ch-yaxis" aria-hidden="true">
      {ticks.map((t) => (
        <span key={t} style={{ bottom: `${pct(t, max)}%` }}>
          {format(t)}
        </span>
      ))}
    </div>
  )
}

function Grid({ ticks, max }) {
  return ticks.map((t) => <i key={t} className={`ch-grid ${t === 0 ? 'base' : ''}`} style={{ bottom: `${pct(t, max)}%` }} aria-hidden="true" />)
}

/** Floating readout: the value leads, the series name follows. Flips to the left of the crosshair past the middle. */
export function Tip({ x, title, rows, top = 4 }) {
  const flip = x > 55
  const pos = flip ? { right: `calc(${100 - x}% + 14px)`, top } : { left: `calc(${x}% + 14px)`, top }
  return (
    <div className={`ch-tip ${flip ? 'flip' : ''}`} style={pos} role="status">
      <small>{title}</small>
      {rows.map((r) => (
        <span key={r.label} className="ch-tip-row">
          <i className={`ch-key ${r.dashed ? 'dashed' : ''}`} style={{ '--c': r.color }} />
          <b>{r.value}</b>
          <em>{r.label}</em>
        </span>
      ))}
    </div>
  )
}

export function Legend({ items, className = '' }) {
  return (
    <div className={`ch-legend ${className}`}>
      {items.map((s) => (
        <span key={s.label}>
          <i className={`ch-swatch ${s.line ? 'line' : ''} ${s.dashed ? 'dashed' : ''}`} style={{ '--c': s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  )
}

/* ---------------- line / area chart ----------------
   A crosshair snaps to the nearest month; the readout lists every
   series. The first series gets a soft area wash and an end dot. */
export function LineChart({ labels, series, format = compact, axisFormat = compact, height = 250 }) {
  const id = useId().replace(/:/g, '')
  const [hot, setHot] = useState(null)
  const n = labels.length
  const peak = Math.max(1, ...series.flatMap((s) => s.values))
  const { max, ticks } = niceScale(peak * 1.05)
  const x = (i) => ((i + 0.5) / n) * 100
  const y = (v) => 100 - pct(v, max)
  const lines = series.map((s) => {
    const pts = s.values.map((v, i) => [x(i), y(v)])
    const d = curve(pts)
    return { ...s, d, area: `${d}L${x(n - 1).toFixed(2)},100L${x(0).toFixed(2)},100Z` }
  })
  const main = series[0]
  const showAt = hot ?? n - 1

  return (
    <div className="ch ch-line" style={{ '--h': `${height}px` }}>
      <YAxis ticks={ticks} max={max} format={axisFormat} />
      <div className="ch-plot" onMouseLeave={() => setHot(null)}>
        <Grid ticks={ticks} max={max} />
        <svg className="ch-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`wash-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={main.color} stopOpacity="0.2" />
              <stop offset="1" stopColor={main.color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="ch-area" d={lines[0].area} fill={`url(#wash-${id})`} />
          {lines.map((s) => (
            <path
              key={s.key}
              className="ch-path"
              d={s.d}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? '5 5' : undefined}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {hot != null ? <i className="ch-cross" style={{ left: `${x(hot)}%` }} aria-hidden="true" /> : null}
        {series.map((s) =>
          hot != null || s === main ? (
            <i key={s.key} className={`ch-dot ${hot == null ? 'end' : ''}`} style={{ left: `${x(showAt)}%`, top: `${y(s.values[showAt])}%`, '--c': s.color }} aria-hidden="true" />
          ) : null,
        )}
        <div className="ch-hits">
          {labels.map((l, i) => (
            <button
              key={i}
              type="button"
              className="ch-hit"
              onMouseEnter={() => setHot(i)}
              onFocus={() => setHot(i)}
              onBlur={() => setHot(null)}
              aria-label={`${l}: ${series.map((s) => `${s.label} ${format(s.values[i])}`).join(', ')}`}
            />
          ))}
        </div>
        {hot != null ? (
          <Tip x={x(hot)} title={labels[hot]} rows={series.map((s) => ({ label: s.label, color: s.color, dashed: s.dashed, value: format(s.values[hot]) }))} />
        ) : null}
      </div>
      <div className="ch-xaxis" aria-hidden="true">
        {labels.map((l, i) => (
          <span key={i} className={hot === i ? 'on' : ''}>
            {l}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ---------------- column chart (vertical bars) ----------------
   Grouped side by side, or stacked with a 2px surface gap between
   segments. Bars are capped at 22px and grow from one baseline. */
export function ColumnChart({ labels, series, stacked = false, format = compact, axisFormat = compact, height = 230, highlightLast = false }) {
  const [hot, setHot] = useState(null)
  const n = labels.length
  const totals = labels.map((_, i) => (stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map((s) => s.values[i]))))
  const { max, ticks } = niceScale(Math.max(1, ...totals))
  const x = (i) => ((i + 0.5) / n) * 100

  return (
    <div className="ch ch-cols" style={{ '--h': `${height}px` }}>
      <YAxis ticks={ticks} max={max} format={axisFormat} />
      <div className="ch-plot" onMouseLeave={() => setHot(null)}>
        <Grid ticks={ticks} max={max} />
        <div className="ch-groups">
          {labels.map((l, i) => (
            <button
              key={i}
              type="button"
              className={`ch-group ${hot === i ? 'on' : ''} ${hot != null && hot !== i ? 'dim' : ''} ${highlightLast && i === n - 1 ? 'last' : ''}`}
              style={{ '--i': i }}
              onMouseEnter={() => setHot(i)}
              onFocus={() => setHot(i)}
              onBlur={() => setHot(null)}
              aria-label={`${l}: ${series.map((s) => `${s.label} ${format(s.values[i])}`).join(', ')}`}
            >
              {stacked ? (
                <span className="ch-stack" style={{ height: `${pct(totals[i], max)}%` }}>
                  {series.map((s) => (s.values[i] > 0 ? <i key={s.key} style={{ flexGrow: s.values[i], '--c': s.color }} /> : null))}
                </span>
              ) : (
                series.map((s) => <span key={s.key} className="ch-col" style={{ height: `${pct(s.values[i], max)}%`, '--c': s.color }} />)
              )}
            </button>
          ))}
        </div>
        {hot != null ? (
          <Tip
            x={x(hot)}
            title={stacked ? `${labels[hot]} · ${format(totals[hot])} total` : labels[hot]}
            rows={series.map((s) => ({ label: s.label, color: s.color, value: format(s.values[hot]) }))}
          />
        ) : null}
      </div>
      <div className="ch-xaxis" aria-hidden="true">
        {labels.map((l, i) => (
          <span key={i} className={hot === i ? 'on' : ''}>
            {l}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ---------------- horizontal bars ----------------
   One series, one colour. The value sits at the end of the row;
   `highlight` keeps one row in colour and greys the rest. */
export function BarList({ rows, format = compact, max: maxProp, highlight, lead = 0, marker, markerLabel }) {
  const max = maxProp ?? Math.max(1, marker ?? 0, ...rows.map((r) => r.value))
  return (
    <ol className="ch-hbars">
      {rows.map((r, i) => (
        <li key={r.key} className={`ch-hbar ${highlight && highlight !== r.key ? 'dim' : ''} ${highlight === r.key ? 'on' : ''}`} style={{ '--r': i }}>
          <span className="ch-hbar-label">
            {r.lead}
            <span>
              {r.label}
              {r.sub ? <small>{r.sub}</small> : null}
            </span>
          </span>
          <span className="ch-hbar-track" title={`${r.label}: ${format(r.value)}`}>
            <i style={{ width: `${pct(r.value, max)}%`, '--c': r.color ?? 'var(--c1)', '--delay': `${lead + i * 70}ms` }} />
            {marker != null ? <em className="ch-marker" style={{ left: `${pct(marker, max)}%` }} title={markerLabel} /> : null}
          </span>
          <b className="ch-hbar-val">{format(r.value)}</b>
          {r.extra ?? null}
        </li>
      ))}
    </ol>
  )
}

/* ---------------- donut ----------------
   Part-to-whole for a handful of parts. Hovering a slice or its legend
   row puts that part in the middle; the legend always shows the numbers. */
export function Donut({ parts, format = compact, centerLabel = 'Total', size = 190 }) {
  const [hot, setHot] = useState(null)
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  const R = 40
  const C = 2 * Math.PI * R
  const GAP = 1.1
  const segs = parts.reduce((out, p, i) => {
    const start = out.length ? out[out.length - 1].end : 0
    const len = (p.value / total) * C
    return [...out, { ...p, dash: Math.max(0, len - GAP), offset: -start, end: start + len, i }]
  }, [])
  const cur = hot != null ? parts.find((p) => p.key === hot) : null

  return (
    <div className="ch-donut-wrap">
      <div className="ch-donut" style={{ width: size, height: size }} onMouseLeave={() => setHot(null)}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--fx-track)" strokeWidth="13" />
          <g transform="rotate(-90 50 50)">
            {segs.map((s) =>
              s.dash > 0 ? (
                <circle
                  key={s.key}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={hot === s.key ? 15 : 13}
                  className={`ch-slice ${hot && hot !== s.key ? 'dim' : ''}`}
                  style={{ strokeDasharray: `${s.dash} ${C}`, strokeDashoffset: s.offset, '--i': s.i }}
                  onMouseEnter={() => setHot(s.key)}
                />
              ) : null,
            )}
          </g>
        </svg>
        <div className="ch-donut-mid">
          <strong>{format(cur ? cur.value : total)}</strong>
          <small>{cur ? `${cur.label} · ${Math.round((cur.value / total) * 100)}%` : centerLabel}</small>
        </div>
      </div>
      <ul className="ch-donut-legend">
        {parts.map((p, i) => (
          <li key={p.key} style={{ '--r': i }}>
            <button
              type="button"
              className={hot && hot !== p.key ? 'dim' : hot === p.key ? 'on' : ''}
              onMouseEnter={() => setHot(p.key)}
              onMouseLeave={() => setHot(null)}
              onFocus={() => setHot(p.key)}
              onBlur={() => setHot(null)}
            >
              <i className="ch-swatch" style={{ '--c': p.color }} />
              <span>{p.label}</span>
              <b>{format(p.value)}</b>
              <em>{Math.round((p.value / total) * 100)}%</em>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------- funnel ----------------
   Ordered stages: centred bars stepping darker as deals move closer to
   a win, with the stage-to-stage conversion on the right. */
export function Funnel({ stages, format = compact, lead = 0 }) {
  const top = stages[0]?.value || 1
  return (
    <ol className="ch-funnel">
      {stages.map((s, i) => {
        const prev = stages[i - 1]
        const conv = prev && prev.value ? Math.round((s.value / prev.value) * 100) : null
        return (
          <li key={s.key} style={{ '--r': i }}>
            <span className="ch-fun-label">
              <b>{format(s.value)}</b>
              <small>{s.label}</small>
            </span>
            <span className="ch-fun-track" title={`${s.label}: ${format(s.value)}`}>
              <i style={{ width: `${Math.max(3, pct(s.value, top))}%`, '--c': `var(--o${i + 1})`, '--delay': `${lead + i * 90}ms` }} />
            </span>
            <span className="ch-fun-conv">{conv == null ? <small>start</small> : <>{conv}%</>}</span>
          </li>
        )
      })}
    </ol>
  )
}

/* ---------------- sparkline ---------------- */
export function Sparkline({ values, color = 'var(--c1)', height = 44 }) {
  const id = useId().replace(/:/g, '')
  const n = values.length
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  const pts = values.map((v, i) => [(i / (n - 1)) * 100, 92 - ((v - lo) / span) * 80])
  const d = curve(pts)
  const last = pts[n - 1]
  return (
    <span className="ch-spark" style={{ height }} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`sp-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${d}L100,100L0,100Z`} fill={`url(#sp-${id})`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <i style={{ left: `${last[0]}%`, top: `${last[1]}%`, '--c': color }} />
    </span>
  )
}

/* ---------------- tall segmented bar ----------------
   One whole split into parts, each share printed inside its block. */
export function SegmentBar({ parts }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  return (
    <div className="ch-segbar" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((p.value / total) * 100)}%`).join(', ')}>
      {parts.map((p, i) =>
        p.value > 0 ? (
          <span key={p.key} className={`ch-seg ${p.tone}`} style={{ flexGrow: p.value, '--i': i }} title={`${p.label}: ${Math.round((p.value / total) * 100)}%`}>
            {p.value / total >= 0.09 ? `${Math.round((p.value / total) * 100)}%` : ''}
          </span>
        ) : null,
      )}
    </div>
  )
}
