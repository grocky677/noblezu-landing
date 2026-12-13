import { useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { Empty, PageHead, Segmented } from '../../components/ui'
import { useApp } from '../../lib/store'
import { prefersReduced, SPRING } from '../../lib/motion'
import { money } from '../../lib/numbers'
import { useCrm } from '../store'
import { Face } from '../Marks'
import { dayLabel, stageOf } from '../crm'
import { CallArt, Odometer, PlayGlyph } from './art'
import { COLLECTIONS, SAVED, SAVED_TYPES, TYPE_LABEL } from './savedData'

/* Port of v22's Saved for later: filter by type, remove with an undo,
   restore everything, and collections on the side. */

const savedOn = (day) => `Saved ${day === 0 || day === -1 ? dayLabel(day).toLowerCase() : `on ${dayLabel(day)}`}`

/** The two biggest late-stage deals in the pipeline become saved deals. */
function withDeals(deals) {
  const hot = deals
    .filter((d) => d.stage === 'negotiation' || d.stage === 'proposal')
    .sort((a, b) => b.value - a.value)
    .slice(0, 2)
    .map((d, i) => ({
      id: `s-${d.id}`,
      type: 'deal',
      title: `${d.title} — ${d.company}`,
      source: `Pipeline · ${d.id}`,
      day: i === 0 ? 0 : -5,
      value: d.value,
      stage: stageOf(d.stage),
      owner: d.owner,
      to: 'pipeline',
    }))
  const list = [...SAVED]
  if (hot[0]) list.splice(0, 0, hot[0])
  if (hot[1]) list.splice(5, 0, hot[1])
  return list
}

/** FLIP on both axes: cards left behind by a removed one glide into its place. */
function useGridFlip(ref, dep, group) {
  const seen = useRef(new Map())
  const shown = useRef(group)
  useLayoutEffect(() => {
    const grid = ref.current
    if (!grid) return
    // a new filter is a new grid: just record where everything sits
    const fresh = shown.current !== group
    shown.current = group
    const next = new Map()
    grid.querySelectorAll('[data-flip]').forEach((node) => {
      const id = node.dataset.flip
      const at = { x: node.offsetLeft, y: node.offsetTop }
      const was = seen.current.get(id)
      next.set(id, at)
      if (!fresh && was && (was.x !== at.x || was.y !== at.y) && !prefersReduced()) {
        node.animate([{ translate: `${was.x - at.x}px ${was.y - at.y}px` }, { translate: '0 0' }], { duration: 650, easing: SPRING })
      }
    })
    seen.current = next
  }, [ref, dep, group])
}

function Art({ item }) {
  if (item.type === 'rec') {
    return (
      <div className="saved-art">
        <CallArt hue={item.hue} seed={item.seed} />
        <span className="saved-play" aria-hidden="true">
          <PlayGlyph size={15} />
        </span>
        <span className="saved-type">{TYPE_LABEL.rec}</span>
      </div>
    )
  }
  if (item.type === 'deal') {
    return (
      <div className="saved-art saved-deal">
        <span className="saved-type">{TYPE_LABEL.deal}</span>
        <Face id={item.owner} size={30} className="saved-owner" />
        <strong>{money(item.value)}</strong>
        <span className="saved-deal-row">
          <span>{item.stage.label}</span>
          <span>{item.stage.prob}% likely</span>
        </span>
        <span className="saved-deal-track">
          <i style={{ width: `${item.stage.prob}%` }} />
        </span>
      </div>
    )
  }
  return (
    <div className={`saved-art ${item.tone}`}>
      <span className="saved-glyph">
        <Icon name={item.icon} size={28} stroke={1.5} />
      </span>
      <span className="saved-type">{TYPE_LABEL[item.type]}</span>
    </div>
  )
}

export default function Saved() {
  const { toast } = useApp()
  const { deals, go } = useCrm()
  const [initial] = useState(() => withDeals(deals))
  const [items, setItems] = useState(initial)
  const [type, setType] = useState('all')
  const [leaving, setLeaving] = useState([])
  const [undo, setUndo] = useState(null)
  const [collections, setCollections] = useState(COLLECTIONS)
  const grid = useRef(null)
  useGridFlip(grid, items, type)

  const list = type === 'all' ? items : items.filter((s) => s.type === type)
  const count = (key) => (key === 'all' ? items.length : items.filter((s) => s.type === key).length)
  const biggest = Math.max(1, ...collections.map((c) => c.count))

  const unsave = (item) => setLeaving((l) => (l.includes(item.id) ? l : [...l, item.id]))

  /* the card has finished leaving: take it out and offer an undo */
  const gone = (e, item) => {
    if (e.target !== e.currentTarget || e.animationName !== 'savedOut') return
    const index = items.findIndex((s) => s.id === item.id)
    setItems((all) => all.filter((s) => s.id !== item.id))
    setLeaving((l) => l.filter((x) => x !== item.id))
    setUndo({ item, index })
  }

  const restore = () => {
    if (!undo) return
    const { item, index } = undo
    setItems((all) => {
      if (all.some((s) => s.id === item.id)) return all
      const next = [...all]
      next.splice(Math.min(index, next.length), 0, item)
      return next
    })
    setUndo(null)
    toast('Back in saved', item.title, { icon: 'bookmark' })
  }

  const restoreAll = () => {
    setItems(initial)
    setLeaving([])
    setUndo(null)
    toast('Everything restored', `${initial.length} items are back in saved.`, { icon: 'bookmark' })
  }

  const open = (s) => {
    if (s.to) {
      go(s.to)
      return
    }
    toast('Opening link', `${s.title} · ${s.source}`, { icon: 'external' })
  }

  const addCollection = () => {
    const n = collections.length - COLLECTIONS.length + 1
    setCollections((c) => [...c, { id: `new-${n}`, name: n > 1 ? `Untitled collection ${n}` : 'Untitled collection', count: 0, tone: 'soft' }])
    toast('New collection', 'Give it a name to start grouping saves.', { icon: 'folder' })
  }

  return (
    <div className="saved-page">
      <PageHead title="Saved" sub="Deals, proposals, competitor notes and recordings you bookmarked for later.">
        <Segmented label="Type" items={SAVED_TYPES.map((t) => ({ ...t, count: count(t.key) }))} value={type} onChange={setType} />
        <button type="button" className="btn solid lg" onClick={restoreAll} disabled={items.length === initial.length && !leaving.length}>
          <Icon name="refresh" size={17} />
          Restore all
        </button>
      </PageHead>

      <div className="saved-layout">
        <div className="saved-main">
          {undo ? (
            <div className="saved-undo" key={undo.item.id} role="status">
              <Icon name="bookmark" size={17} />
              <span>
                Removed <b>{undo.item.title}</b>
              </span>
              <button type="button" className="saved-undo-btn" onClick={restore}>
                Undo
              </button>
              <button type="button" className="saved-undo-x" onClick={() => setUndo(null)} aria-label="Dismiss">
                <Icon name="close" size={15} stroke={2} />
              </button>
              <i className="saved-undo-timer" onAnimationEnd={(e) => e.animationName === 'savedTimer' && setUndo(null)} />
            </div>
          ) : null}

          {list.length ? (
            <div className="saved-grid" key={type} ref={grid}>
              {list.map((s, i) => (
                <article
                  key={s.id}
                  data-flip={s.id}
                  className={`card saved-card ${leaving.includes(s.id) ? 'leaving' : ''}`}
                  style={{ '--d': `${80 + i * 50}ms` }}
                  onAnimationEnd={(e) => gone(e, s)}
                >
                  <Art item={s} />
                  <h3 className="rv" style={{ '--i': 0 }}>
                    {s.title}
                  </h3>
                  <footer className="rv" style={{ '--i': 1 }}>
                    <span>
                      {s.source}
                      <small>{savedOn(s.day)}</small>
                    </span>
                    <button type="button" className="fx-round soft sm" onClick={() => open(s)} aria-label={`Open ${s.title}`}>
                      <Icon name={s.to ? 'arrowUpRight' : 'external'} size={15} />
                    </button>
                    <button type="button" className="fx-round sm saved-pin" onClick={() => unsave(s)} aria-label={`Remove ${s.title} from saved`}>
                      <Icon name="bookmark" size={15} />
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <section className="card fx-card saved-empty" style={{ '--d': '80ms' }}>
              <Empty icon="bookmark" title="Nothing saved here" body="Bookmark deals, docs, recordings or links and they’ll show up in this list." />
            </section>
          )}
        </div>

        <section className="card fx-card saved-coll" style={{ '--d': '200ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <h2 className="fx-title">Collections</h2>
            <button type="button" className="fx-round soft sm saved-add" onClick={addCollection} aria-label="New collection">
              <Icon name="plus" size={16} stroke={2} />
            </button>
          </header>
          <ul className="saved-coll-list">
            {collections.map((c, i) => (
              <li key={c.id} className={`saved-coll-row ${c.tone}`} style={{ '--r': i }}>
                <span className="saved-coll-ic">
                  <Icon name="folder" size={18} />
                </span>
                <div>
                  <b>{c.name}</b>
                  <small>{c.count} items</small>
                  <span className="fx-track">
                    <i style={{ width: `${(c.count / biggest) * 100}%`, '--delay': `${600 + i * 100}ms` }} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="saved-total rv" style={{ '--i': 6 }}>
            <strong>
              <Odometer value={items.length - leaving.length} delay={500} />
            </strong>
            <span>items saved right now</span>
          </div>
        </section>
      </div>
    </div>
  )
}
