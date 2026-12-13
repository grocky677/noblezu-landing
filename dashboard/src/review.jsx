import { useCallback, useEffect, useRef, useState } from 'react'

import { QUOTE_LABEL, clientById, money, parseIso, quoteTotal } from './data'
import Icon from './icons'
import { clockLabel, detailFor } from './reviews'
import { useDash } from './store'

const TABS = [
  ['overview', 'Overview', 'tab-overview'],
  ['media', 'Call Media', 'tab-call-media'],
  ['scope', 'Scope of Work', 'tab-scope'],
  ['estimate', 'Estimate', 'tab-estimate'],
]

const EYEBROW = {
  HVAC: 'HEATING & COOLING',
  Plumbing: 'PLUMBING',
  Roofing: 'ROOFING',
  'Auto Detailing': 'AUTO DETAILING',
  'Home Services': 'HOME SERVICES',
}

function stamp(frame, walk) {
  if (frame.customer && walk) {
    const day = parseIso(walk.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return `${day}, ${walk.time} — ${frame.title}`
  }
  return `Keyframe — ${frame.title}`
}

function activeFrame(frames, time) {
  let index = 0
  frames.forEach((frame, i) => {
    if (time + 0.05 >= frame.t) index = i
  })
  return index
}

function amountOf(raw) {
  if (raw === '') return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.round(n)
}

function VideoPlayer({ src, poster, frames, walk, durationHint = 0 }) {
  const shellRef = useRef(null)
  const videoRef = useRef(null)
  const bindVideo = useCallback((node) => {
    videoRef.current = node
    if (node && !node.dataset.jetBound) {
      node.preload = 'none'
      node.dataset.jetBound = '1'
    }
  }, [])
  const pendingSeek = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const shown = duration || durationHint || frames.at(-1)?.t || 0
  const index = activeFrame(frames, time)
  const caption = frames[index] ? stamp(frames[index], walk) : ''

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    const onTick = () => {
      const now = video.currentTime || 0
      if (pendingSeek.current != null) {
        if (Math.abs(now - pendingSeek.current) > 0.4) return
        pendingSeek.current = null
      }
      setTime(now)
    }
    const onMeta = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0)
      if (pendingSeek.current != null) video.currentTime = pendingSeek.current
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    video.addEventListener('timeupdate', onTick)
    video.addEventListener('seeked', onTick)
    video.addEventListener('loadedmetadata', onMeta)
    video.addEventListener('durationchange', onMeta)
    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    return () => {
      video.removeEventListener('timeupdate', onTick)
      video.removeEventListener('seeked', onTick)
      video.removeEventListener('loadedmetadata', onMeta)
      video.removeEventListener('durationchange', onMeta)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
    }
  }, [src])

  const seek = (value) => {
    const next = Math.max(0, Number(value) || 0)
    pendingSeek.current = next
    setTime(next)
    window.setTimeout(() => {
      if (pendingSeek.current === next) pendingSeek.current = null
    }, 1200)
    const video = videoRef.current
    if (!video) return
    if (video.preload === 'none') video.preload = 'auto'
    if (video.readyState >= 1) video.currentTime = next
    else video.addEventListener('loadeddata', () => {
      if (pendingSeek.current != null) video.currentTime = pendingSeek.current
    }, { once: true })
  }

  const toggle = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      const play = video.play()
      if (play) play.catch(() => setPlaying(false))
    } else {
      video.pause()
    }
  }

  const onVolume = (value) => {
    const video = videoRef.current
    const next = Math.min(1, Math.max(0, Number(value)))
    setVolume(next)
    setMuted(next === 0)
    if (!video) return
    video.volume = next
    video.muted = next === 0
  }

  const toggleMute = () => {
    const video = videoRef.current
    const next = !muted
    setMuted(next)
    if (!video) return
    video.muted = next
    if (!next) {
      const restored = volume || 1
      video.volume = restored
      setVolume(restored)
    }
  }

  const fullscreen = () => {
    const shell = shellRef.current
    if (!shell) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else shell.requestFullscreen?.()
  }

  return (
    <div className="media-top">
    <div className="player" ref={shellRef}>
      <div className="stage">
        <video
          ref={bindVideo}
          data-testid="walkthrough-video"
          src={src}
          poster={poster}
          playsInline
          loop
          onClick={toggle}
        />
        {playing ? null : (
          <button type="button" className="stage-play" aria-label="Play walkthrough" onClick={toggle}>
            <Icon name="play" size={22} />
          </button>
        )}
        <p className="caption">{caption}</p>
      </div>
      <div className="transport">
        <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play'} size={16} />
        </button>
        <span className="timer">
          {clockLabel(time)} / {clockLabel(shown)}
        </span>
        <input
          className="scrub"
          type="range"
          min="0"
          max={shown || 0}
          step="0.1"
          value={Math.min(time, shown || 0)}
          aria-label="Timeline"
          onChange={(event) => seek(event.target.value)}
        />
        <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>
          <Icon name={muted || volume === 0 ? 'mute' : 'volume'} size={16} />
        </button>
        <input
          className="vol"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={muted ? 0 : volume}
          aria-label="Volume"
          onChange={(event) => onVolume(event.target.value)}
        />
        <button type="button" aria-label="Fullscreen" onClick={fullscreen}>
          <Icon name="expand" size={16} />
        </button>
      </div>
    </div>
      <div className="kf-list" data-testid="keyframe-list">
        {frames.map((frame, frameIndex) => (
          <button
            key={`${frame.t}-${frame.title}`}
            type="button"
            className={frameIndex === index ? 'kf on' : 'kf'}
            onClick={() => seek(frame.t)}
          >
            <span>{stamp(frame, walk)}</span>
            <time>{clockLabel(frame.t)}</time>
          </button>
        ))}
      </div>
    </div>
  )
}

function MediaPane({ detail, walk, onPhoto }) {
  const frames = detail.frames ?? []
  return (
    <div className="review-body" role="tabpanel">
      {detail.video ? (
        <VideoPlayer src={detail.video} poster={detail.poster} frames={frames} walk={walk} durationHint={detail.duration} />
      ) : frames.length === 0 ? (
        <p>The homeowner did not attach a photo or video.</p>
      ) : null}
      {frames.length > 0 ? (
        <div className="photo-grid" data-testid="photo-grid">
          {frames.map((frame) => (
            <button key={`${frame.image}-${frame.title}`} type="button" className="photo-card" onClick={() => onPhoto(frame)}>
              <img src={frame.image} alt={frame.title} />
              <span>{frame.title}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function StatusPills({ quote, detail }) {
  return (
    <div className="badge-row">
      {detail.urgency === 'emergency' ? <span className="status emergency">EMERGENCY</span> : null}
      {detail.urgency === 'urgent' ? <span className="status urgent">URGENT</span> : null}
      {quote.hold && quote.status === 'pending' ? <span className="status hold">NEEDS INFO</span> : null}
      {quote.status === 'pending' ? (
        <span className="status pending">PENDING OWNER APPROVAL</span>
      ) : (
        <span className={`status ${quote.status}`}>{QUOTE_LABEL[quote.status]}</span>
      )}
    </div>
  )
}

export function ReviewCard({ quote, variant = 'row' }) {
  const { openReview, sentIds } = useDash()
  const client = clientById(quote.clientId)
  const detail = detailFor(quote.id)
  if (!client || !detail) return null
  return (
    <article className={`review-card ${variant === 'row' ? 'pad' : 'solo'}${variant === 'focus' ? ' focus' : ''}`}>
      <button type="button" className="thumb" onClick={() => openReview(quote.id)} aria-label={`Watch walkthrough for ${client.name}`}>
        <img src={detail.poster} alt="" />
        <span className="play-badge" aria-hidden="true">
          <Icon name="play" size={14} />
        </span>
        <span className="dur">{clockLabel(detail.duration)}</span>
      </button>
      <div className="review-copy">
        <div className="review-top">
          <strong>{client.name}</strong>
          <span className="trade-pill">{quote.trade}</span>
        </div>
        <p className="headline">{quote.issue}</p>
        <StatusPills quote={quote} detail={detail} />
        <p className="summary">{detail.summary}</p>
        <p className="money">
          <b>{money(quoteTotal(quote))}</b>
          <span>Itemized estimate</span>
        </p>
        {sentIds.includes(quote.id) ? <p className="confirm">Quote & booking link texted to customer</p> : null}
        <button type="button" className="approve review-go" data-testid="review-watch" onClick={() => openReview(quote.id)}>
          Review & Watch →
        </button>
      </div>
    </article>
  )
}

export function JobReview({ quoteId, onClose }) {
  const { quotes, walkthroughs, approveQuote, sentIds, updateQuote, updatePart, holdQuote, profile } = useDash()
  const [tab, setTab] = useState('overview')
  const [photo, setPhoto] = useState(null)
  const quote = quotes.find((item) => item.id === quoteId)
  const walk = walkthroughs.find((item) => item.quoteId === quoteId)
  const detail = detailFor(quoteId)
  const client = quote ? clientById(quote.clientId) : null

  useEffect(() => {
    setTab('overview')
    setPhoto(null)
  }, [quoteId])

  useEffect(() => {
    if (!photo) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setPhoto(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [photo])

  if (!quote || !detail || !client) return null
  const pending = quote.status === 'pending'
  const hours = profile.laborRate > 0 ? quote.labor / profile.laborRate : null

  return (
    <>
      <button type="button" className="review-scrim" aria-label="Close review" onClick={onClose} />
      <section className="review" role="dialog" aria-modal="true" aria-label={`${client.name} job review`} data-testid="job-review">
        <header className="review-head">
          <div>
            <p className="kicker">{EYEBROW[quote.trade] ?? quote.trade.toUpperCase()}</p>
            <h2>{client.name}</h2>
            <p className="meta">{client.address}</p>
            <p className="meta">{client.phone}</p>
            <p className="issue">{quote.issue}</p>
            <p className="meta">
              {detail.equipment.brand} · {detail.equipment.model} · {detail.equipment.location}
            </p>
            <StatusPills quote={quote} detail={detail} />
          </div>
          <button type="button" className="close-text" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="review-tabs" role="tablist" aria-label="Job review">
          {TABS.map(([id, label, testId]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} data-testid={testId} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' ? (
          <div className="review-body" role="tabpanel">
            {detail.safety ? (
              <div className="hazard">
                <strong>Safety</strong>
                {detail.safety}
              </div>
            ) : null}
            <h3>AI Call Summary</h3>
            <p>{detail.summary}</p>
            <h3>Problem Reported</h3>
            <p>{detail.problem}</p>
            <p className="meta">Jet spotted: {detail.spotted}</p>
            <h3>Equipment Detected</h3>
            <dl className="equip">
              <div>
                <dt>Brand</dt>
                <dd>{detail.equipment.brand}</dd>
              </div>
              <div>
                <dt>Model</dt>
                <dd>{detail.equipment.model}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{detail.equipment.location}</dd>
              </div>
            </dl>
            <h3>Key Parts / Needs</h3>
            <div className="need-pills">
              {detail.needs.map((need) => (
                <span key={need}>{need}</span>
              ))}
            </div>
            <div className="jumps">
              <button type="button" className="jump" onClick={() => setTab('media')}>
                <b>Call Media</b>
                <span>{detail.video ? `Play the ${clockLabel(detail.duration)} walkthrough` : 'Open the homeowner stills'}</span>
              </button>
              <button type="button" className="jump" onClick={() => setTab('estimate')}>
                <b>Estimate</b>
                <span>{money(quoteTotal(quote))} itemized</span>
              </button>
            </div>
          </div>
        ) : null}

        {tab === 'media' ? <MediaPane detail={detail} walk={walk} onPhoto={setPhoto} /> : null}

        {tab === 'scope' ? (
          <div className="review-body" role="tabpanel">
            <h3>AI Diagnosis</h3>
            <p>{detail.scope.diagnosis}</p>
            <h3>Technician Work Plan</h3>
            <ol className="steps">
              {detail.scope.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <h3>Parts & Materials on the Truck</h3>
            <ul className="steps">
              {detail.scope.parts.map((part) => (
                <li key={part}>{part}</li>
              ))}
            </ul>
            <h3>Safety / Lockout</h3>
            <p>{detail.scope.safety}</p>
            <h3>On-site Duration</h3>
            <p>{detail.scope.duration}</p>
          </div>
        ) : null}

        {tab === 'estimate' ? (
          <div className="review-body" role="tabpanel">
            <p className="meta">
              Shop rate {money(profile.laborRate)}/hr
              {hours != null ? ` · about ${hours.toFixed(1)} hr of labor on this ticket` : ''}
            </p>
            <div className="line-edits">
              {quote.parts.map((part, index) => (
                <label key={part.name} className="line-edit">
                  <span>{part.name}</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    aria-label={`${part.name} price`}
                    value={part.amount}
                    disabled={!pending}
                    onChange={(event) => updatePart(quote.id, index, amountOf(event.target.value))}
                  />
                </label>
              ))}
              <label className="line-edit">
                <span>Labor</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  aria-label="Labor price"
                  value={quote.labor}
                  disabled={!pending}
                  onChange={(event) => updateQuote(quote.id, { labor: amountOf(event.target.value) })}
                />
              </label>
              <div className="line-edit total">
                <span>Total</span>
                <b>{money(quoteTotal(quote))}</b>
              </div>
            </div>
            <label className="note-field">
              <span>Note</span>
              <textarea
                rows={2}
                value={quote.note ?? ''}
                disabled={!pending}
                placeholder="Quick note before you send"
                aria-label="Note for this quote"
                onChange={(event) => updateQuote(quote.id, { note: event.target.value })}
              />
            </label>
            {pending ? (
              <div className="estimate-actions">
                <button type="button" className="approve lg" data-testid="approve-send" onClick={() => approveQuote(quote.id)}>
                  Approve & Send Quote
                </button>
                <button type="button" className={quote.hold ? 'chip on' : 'chip'} onClick={() => holdQuote(quote.id)}>
                  Hold / Needs Info
                </button>
              </div>
            ) : (
              <p className={`status ${quote.status}`}>{QUOTE_LABEL[quote.status]}</p>
            )}
            {sentIds.includes(quote.id) ? (
              <p className="confirm" role="status">
                Quote & booking link texted to customer
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
      {photo ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={photo.title}>
          <button type="button" className="close-text light" onClick={() => setPhoto(null)}>
            Close
          </button>
          <img src={photo.image} alt={photo.title} />
          <p>{stamp(photo, walk)}</p>
        </div>
      ) : null}
    </>
  )
}
