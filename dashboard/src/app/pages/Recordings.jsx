import { memo, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { PageHead, Segmented, Toggle } from '../../components/ui'
import { useApp } from '../../lib/store'
import { clamp, mmss } from '../../lib/format'
import { useCrm } from '../store'
import { Face } from '../Marks'
import { dayLabel, firstName } from '../crm'
import { CallArt, Odometer, PlayGlyph } from './art'
import { CAT_LABEL, MOMENTS, REC_CATS, RECORDINGS } from './recordingsData'

/* Port of v22's Video library: KPIs, a player with a scrubbable progress bar,
   an up-next queue with autoplay, and the filterable library grid. */

/* the demo plays a whole recording in mins × 6 seconds (v22's pace) */
const PACE = 6
const SPEEDS = [1, 1.5, 2]
const START = Object.fromEntries(RECORDINGS.map((r) => [r.id, r.progress]))
const VIEWS = Object.fromEntries(RECORDINGS.map((r) => [r.id, r.views]))
const seedOf = (r) => RECORDINGS.indexOf(r) * 3 + 2
const TOTAL_MINS = RECORDINGS.reduce((s, r) => s + r.mins, 0)
const TOTAL_COMMENTS = RECORDINGS.reduce((s, r) => s + r.comments, 0)

function Eq({ on }) {
  return (
    <span className={`rec-eq ${on ? 'on' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

/** One library tile. Memoised, so only the playing tile re-renders while the progress runs. */
const LibCard = memo(function LibCard({ rec, i, pos, views, current, playing, onOpen }) {
  const open = () => onOpen(rec.id)
  return (
    <article
      className={`rec rec-card ${current ? 'current' : ''}`}
      style={{ '--i': i }}
      role="button"
      tabIndex={0}
      aria-label={`Play ${rec.title}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }}
    >
      <div className="rec-thumb">
        <CallArt hue={rec.hue} seed={seedOf(rec)} />
        {current ? (
          <span className="rec-now">
            <Eq on={playing} />
            {playing ? 'Playing' : 'Paused'}
          </span>
        ) : null}
        <span className="rec-hover-play" aria-hidden="true">
          <PlayGlyph size={17} />
        </span>
        <em className="rec-dur">{rec.mins} min</em>
        {pos > 0 ? <i className="rec-thumb-progress" style={{ width: `${pos * 100}%` }} /> : null}
      </div>
      <h3>{rec.title}</h3>
      <small className="rec-co">
        {rec.company} · {CAT_LABEL[rec.cat]}
      </small>
      <footer>
        <span>
          <Icon name="calendar" size={14} />
          {dayLabel(rec.day)}
        </span>
        <span>
          <Icon name="eye" size={14} />
          {views}
        </span>
        <span>
          <Icon name="comment" size={14} />
          {rec.comments}
        </span>
      </footer>
    </article>
  )
})

export default function Recordings() {
  const { toast } = useApp()
  const { log, openFx } = useCrm()
  const [cat, setCat] = useState('all')
  const [current, setCurrent] = useState(RECORDINGS[0].id)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [autoplay, setAutoplay] = useState(true)
  const [views, setViews] = useState(VIEWS)
  const [progress, setProgress] = useState(START)
  const prog = useRef(START)
  const bar = useRef(null)

  const now = RECORDINGS.find((r) => r.id === current)
  const pos = progress[now.id] ?? 0
  const at = RECORDINGS.indexOf(now)
  const upNext = [1, 2, 3, 4].map((k) => RECORDINGS[(at + k) % RECORDINGS.length])
  const list = cat === 'all' ? RECORDINGS : RECORDINGS.filter((r) => r.cat === cat)
  const totalViews = Object.values(views).reduce((s, v) => s + v, 0)

  /* progress lives in a ref as well, so the frame loop can read it without re-subscribing */
  const write = useCallback((id, v) => {
    prog.current = { ...prog.current, [id]: v }
    setProgress(prog.current)
  }, [])

  const open = useCallback(
    (id, scroll = true) => {
      if ((prog.current[id] ?? 0) >= 1) write(id, 0)
      setCurrent(id)
      setPlaying(true)
      setViews((v) => ({ ...v, [id]: v[id] + 1 }))
      if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [write],
  )

  const ended = useEffectEvent(() => {
    setPlaying(false)
    const next = upNext[0]
    if (autoplay && next) {
      toast('Up next', next.title, { icon: 'play' })
      open(next.id, false)
    } else {
      toast('Recording finished', now.title, { icon: 'check' })
    }
  })

  /* the playhead: advances every frame while playing */
  useEffect(() => {
    if (!playing) return undefined
    let raf = 0
    let last = performance.now()
    const length = now.mins * PACE
    const tick = (t) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      const v = Math.min(1, (prog.current[now.id] ?? 0) + (dt * speed) / length)
      write(now.id, v)
      if (v >= 1) {
        ended()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, now.id, now.mins, write])

  const toggle = () => {
    if (!playing && pos >= 1) write(now.id, 0)
    setPlaying((p) => !p)
  }

  /* scrubbing: the ratio comes from the bar's own rect, so the shell's CSS zoom cancels out */
  const seek = (clientX) => {
    const r = bar.current.getBoundingClientRect()
    write(now.id, clamp((clientX - r.left) / r.width, 0, 1))
  }
  const onKey = (e) => {
    const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key]
    if (step) write(now.id, clamp(pos + step, 0, 1))
    else if (e.key === 'Home') write(now.id, 0)
    else if (e.key === 'End') write(now.id, 1)
    else if (e.key === ' ' || e.key === 'Enter') toggle()
    else return
    e.preventDefault()
  }

  /* jump to a chapter and keep playing from there */
  const jump = (m) => {
    write(now.id, m.at)
    setPlaying(true)
  }
  const moments = MOMENTS[now.cat] ?? []
  const chapter = [...moments].reverse().find((m) => pos >= m.at)

  const kpis = [
    { icon: 'video', label: 'Recordings', value: RECORDINGS.length, note: '3 new this week', tone: 'orange' },
    { icon: 'clock', label: 'Minutes recorded', value: TOTAL_MINS, note: 'Calls, demos and training' },
    { icon: 'eye', label: 'Total views', value: totalViews, note: '+18% vs last month' },
    { icon: 'comment', label: 'Comments', value: TOTAL_COMMENTS, note: '12 waiting for a reply' },
  ]
  const count = (key) => (key === 'all' ? RECORDINGS.length : RECORDINGS.filter((r) => r.cat === key).length)

  return (
    <div className="rec-page">
      <PageHead title="Recordings" sub="Sales calls, demos and training sessions — and what your team is watching.">
        <Segmented label="Category" items={REC_CATS.map((c) => ({ ...c, count: count(c.key) }))} value={cat} onChange={setCat} />
        <button type="button" className="btn solid lg" onClick={() => toast('Upload started', 'Drop call recordings anywhere to add them to the library.', { icon: 'upload' })}>
          <Icon name="plusCircle" size={18} />
          Upload
        </button>
      </PageHead>

      <div className="rec-kpis">
        {kpis.map((k, i) => (
          <section key={k.label} className={`card fx-card rec-kpi ${k.tone ?? ''}`} style={{ '--d': `${i * 60}ms` }}>
            <span className="rec-kpi-head rv" style={{ '--i': 0 }}>
              <i>
                <Icon name={k.icon} size={18} />
              </i>
              {k.label}
            </span>
            <strong className="rv" style={{ '--i': 1 }}>
              <Odometer value={k.value} delay={300 + i * 60} />
            </strong>
            <small className="rv" style={{ '--i': 2 }}>
              {k.note}
            </small>
          </section>
        ))}
      </div>

      <div className="rec-top">
        <section className="card fx-card rec-player" style={{ '--d': '220ms' }}>
          <div className="rec-screen rv" style={{ '--i': 0 }} key={now.id}>
            <CallArt hue={now.hue} seed={seedOf(now)} progress={pos} live={playing} />
            <span className="rec-chip">
              <Eq on={playing} />
              {now.company}
            </span>
            <button type="button" className={`rec-play ${playing ? 'on' : ''}`} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
              <PlayGlyph playing={playing} size={24} />
            </button>
            <em className="rec-dur big">{now.mins} min</em>
          </div>

          <div className="rec-controls rv" style={{ '--i': 1 }}>
            <button type="button" className="fx-round soft sm" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
              <PlayGlyph playing={playing} size={13} />
            </button>
            <span className="rec-time">{mmss(pos * now.mins * 60)}</span>
            <div
              ref={bar}
              className="rec-bar"
              role="slider"
              tabIndex={0}
              aria-label="Playback position"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pos * 100)}
              aria-valuetext={`${mmss(pos * now.mins * 60)} of ${mmss(now.mins * 60)}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                seek(e.clientX)
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e.clientX)
              }}
              onKeyDown={onKey}
            >
              <span className="rec-bar-track">
                <i className="rec-bar-fill" style={{ width: `${pos * 100}%` }} />
                {moments.map((m) => (
                  <i key={m.label} className={`rec-bar-tick ${pos >= m.at ? 'past' : ''}`} style={{ left: `${m.at * 100}%` }} />
                ))}
                <i className="rec-bar-knob" style={{ left: `${pos * 100}%` }} />
              </span>
            </div>
            <span className="rec-time end">{mmss(now.mins * 60)}</span>
            <button
              type="button"
              className="btn tiny rec-speed"
              onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
              aria-label={`Playback speed ${speed}×`}
            >
              {speed}×
            </button>
          </div>

          <div className="rec-meta rv" style={{ '--i': 2 }}>
            <span className="fx-pill orange">{CAT_LABEL[now.cat]}</span>
            <span className="fx-chip">
              <Icon name="calendar" size={13} />
              {dayLabel(now.day)}
            </span>
            <span className="fx-chip">
              <Icon name="eye" size={13} />
              {views[now.id]} views
            </span>
            <span className="fx-chip">
              <Icon name="comment" size={13} />
              {now.comments}
            </span>
          </div>
          <h2 className="fx-title rec-title rv" style={{ '--i': 3 }} key={`t${now.id}`}>
            {now.title}
          </h2>
          <p className="rec-desc rv" style={{ '--i': 4 }}>
            {now.desc}
          </p>
          <footer className="rec-foot rv" style={{ '--i': 5 }}>
            <span className="rec-people">
              <span className="fx-faces">
                {now.people.map((p) => (
                  <Face key={p} id={p} size={32} />
                ))}
              </span>
              <small>{now.people.map(firstName).join(', ')}</small>
            </span>
            <span className="rec-foot-acts">
              <button
                type="button"
                className="fx-round soft sm"
                onClick={() => {
                  toast('Link copied', `${now.title} · ${mmss(pos * now.mins * 60)}`, { icon: 'link' })
                  log({ icon: 'share', text: `shared the ${now.company} recording` })
                }}
                aria-label="Copy link to this moment"
              >
                <Icon name="share" size={15} />
              </button>
              <button type="button" className="btn tiny solid" onClick={() => openFx('task')}>
                <Icon name="plus" size={14} stroke={2} />
                Follow-up task
              </button>
            </span>
          </footer>
        </section>

        <section className="card fx-card rec-next" style={{ '--d': '300ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <h2 className="fx-title">Up next</h2>
            <label className="rec-auto">
              Autoplay
              <Toggle on={autoplay} onChange={setAutoplay} label="Autoplay" />
            </label>
          </header>
          <ul className="rec-next-list">
            {upNext.map((r, i) => (
              <li key={r.id} className="rv" style={{ '--i': i + 1 }}>
                <button type="button" className="rec-next-row" onClick={() => open(r.id)}>
                  <span className="rec-next-thumb">
                    <CallArt hue={r.hue} seed={seedOf(r)} />
                    {progress[r.id] > 0 ? <i className="rec-thumb-progress" style={{ width: `${progress[r.id] * 100}%` }} /> : null}
                  </span>
                  <span className="rec-next-text">
                    <b>{r.title}</b>
                    <small>
                      {r.company} · {r.mins} min
                    </small>
                  </span>
                  {i === 0 && autoplay ? <span className="fx-pill rec-next-tag">Next</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="rec-next-note rv" style={{ '--i': 6 }}>
            <Icon name="replay" size={15} />
            {autoplay ? 'The next recording starts when this one ends.' : 'Autoplay is off — playback stops at the end.'}
          </p>
          <div className="rec-moments rv" style={{ '--i': 7 }}>
            <h3>Key moments</h3>
            <small>{now.title}</small>
            <ul>
              {moments.map((m) => (
                <li key={m.label}>
                  <button type="button" className={`rec-moment ${chapter === m ? 'on' : ''}`} onClick={() => jump(m)}>
                    <span>{m.label}</span>
                    <em>{mmss(m.at * now.mins * 60)}</em>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="rec-lib">
        <header className="rec-sec-head">
          <h2 className="fx-title">{cat === 'all' ? 'All recordings' : REC_CATS.find((c) => c.key === cat)?.label}</h2>
          <span className="fx-muted">{list.length} recordings</span>
        </header>
        <div className="rec-grid" key={cat}>
          {list.map((r, i) => (
            <LibCard key={r.id} rec={r} i={i} pos={progress[r.id] ?? 0} views={views[r.id]} current={r.id === current} playing={playing && r.id === current} onOpen={open} />
          ))}
        </div>
      </section>
    </div>
  )
}
