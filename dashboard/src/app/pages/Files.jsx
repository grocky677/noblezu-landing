import { useState } from 'react'
import Icon from '../../components/Icon'
import { CountUp, Empty, PageHead } from '../../components/ui'
import { useApp } from '../../lib/store'
import { burstFrom } from '../../lib/burst'
import { useCrm } from '../store'
import { Face } from '../Marks'
import { dayLabel } from '../crm'
import { Odometer } from './art'
import { FILES, FOLDERS, KINDS, STORAGE, STORAGE_TOTAL, UPLOADS } from './filesData'
import { BRAND } from '../../config'

/* Port of v22's Cloud storage page: a storage ring you can hover, folders,
   and a file table with an upload queue. */

const fileSize = (gb) => (gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.max(1, Math.round(gb * 1024))} MB`)
const gb1 = (n) => `${n.toFixed(1)} GB`
const folderOf = (id) => FOLDERS.find((f) => f.id === id)

/* round caps add a stroke width to each arc, so it comes off the dash length */
const R = 62
const STROKE = 16
const GAP = 3

/** Storage donut: one arc per file type, laid end to end. Hover an arc (or its legend row) and the centre answers. */
function StorageRing({ parts, total, hot, onHot }) {
  const c = 2 * Math.PI * R
  const lens = parts.map((p) => (p.gb / total) * c)
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((s, l) => s + l, 0))
  return (
    <svg className="files-ring" viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r={R} className="files-ring-track" />
      {parts.map((p, i) => (
        <circle
          key={p.key}
          cx="80"
          cy="80"
          r={R}
          className={`files-seg ${p.tone} ${hot === p.key ? 'hot' : ''} ${hot && hot !== p.key ? 'dim' : ''}`}
          strokeDasharray={`${Math.max(lens[i] - STROKE - GAP, 0.1)} ${c}`}
          strokeDashoffset={-(starts[i] + STROKE / 2 + GAP / 2)}
          style={{ '--i': i }}
          transform="rotate(-90 80 80)"
          onPointerEnter={() => onHot(p.key)}
          onPointerLeave={() => onHot(null)}
        />
      ))}
    </svg>
  )
}

export default function Files() {
  const { toast } = useApp()
  const { log } = useCrm()
  const [files, setFiles] = useState(FILES)
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState(null)
  const [hot, setHot] = useState(null)

  /* finished uploads grow the ring, the legend and their folder */
  const done = files.filter((f) => f.fresh && !f.uploading)
  const parts = STORAGE.map((p) => ({ ...p, gb: p.gb + done.filter((f) => f.kind === p.key).reduce((s, f) => s + f.size, 0) }))
  const folders = FOLDERS.map((f) => {
    const mine = done.filter((x) => x.folder === f.id)
    return { ...f, files: f.files + mine.length, gb: f.gb + mine.reduce((s, x) => s + x.size, 0) }
  })
  const used = parts.reduce((s, p) => s + p.gb, 0)
  const hotPart = parts.find((p) => p.key === hot)
  const queued = UPLOADS.filter((u) => !files.some((f) => f.id === u.id)).length
  const q = query.trim().toLowerCase()
  // uploads always stay visible, so their progress can finish
  const shown = files.filter((f) => f.uploading || ((!folder || f.folder === folder) && (!q || f.name.toLowerCase().includes(q))))
  const active = folders.find((f) => f.id === folder)

  const upload = () => {
    const next = UPLOADS.find((u) => !files.some((f) => f.id === u.id))
    if (!next) {
      toast('Nothing left to upload', 'Your upload queue is empty.', { icon: 'upload' })
      return
    }
    const now = new Date().toTimeString().slice(0, 5)
    setFiles((list) => [{ ...next, day: 0, time: now, shared: [], uploading: true, fresh: true }, ...list])
  }

  const finish = (e, f) => {
    if (e.animationName !== 'filesUpload') return
    setFiles((list) => list.map((x) => (x.id === f.id ? { ...x, uploading: false } : x)))
    toast('Upload complete', `${f.name} · ${fileSize(f.size)}`, { icon: 'check' })
    log({ icon: 'upload', text: `uploaded ${f.name} to ${folderOf(f.folder)?.name ?? 'Files'}` })
  }

  return (
    <div className="files-page">
      <PageHead title="Files" sub="Contracts, proposals and call recordings — organised and backed up for the whole team.">
        <button type="button" className="btn solid lg files-upload" onClick={upload}>
          <Icon name="upload" size={18} />
          Upload file
          {queued ? <em aria-label={`${queued} in the queue`}>{queued}</em> : null}
        </button>
      </PageHead>

      <div className="files-top">
        <section className="card fx-card files-storage" style={{ '--d': '60ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Storage</h2>
              <small className="fx-muted">Shared across the sales team</small>
            </div>
            <span className="fx-pill orange">{Math.round((used / STORAGE_TOTAL) * 100)}% used</span>
          </header>
          <div className="files-storage-body">
            <div className="files-ring-wrap rv" style={{ '--i': 1 }}>
              <StorageRing parts={parts} total={STORAGE_TOTAL} hot={hot} onHot={setHot} />
              <div className="files-ring-center">
                <strong>
                  <Odometer value={hotPart ? hotPart.gb : used} format={(n) => n.toFixed(1)} delay={600} />
                </strong>
                <small key={hot ?? 'all'}>{hotPart ? `GB of ${hotPart.label.toLowerCase()}` : `of ${STORAGE_TOTAL} GB used`}</small>
              </div>
            </div>
            <ul className={`files-legend ${hot ? 'has-hot' : ''}`}>
              {parts.map((p, i) => (
                <li
                  key={p.key}
                  tabIndex={0}
                  className={`rv ${p.tone} ${hot === p.key ? 'hot' : ''}`}
                  style={{ '--i': i + 2 }}
                  onPointerEnter={() => setHot(p.key)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(p.key)}
                  onBlur={() => setHot(null)}
                >
                  <i />
                  <span>{p.label}</span>
                  <b>
                    <Odometer value={p.gb} format={gb1} delay={700 + i * 80} />
                  </b>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="files-pro rv"
            style={{ '--i': 8 }}
            onClick={(e) => {
              burstFrom(e)
              toast('Storage upgraded', 'Your team now has 1 TB for recordings and contracts.', { icon: 'bolt' })
            }}
          >
            <Icon name="bolt" size={16} />
            Get 1 TB with {BRAND.short} Pro
          </button>
        </section>

        <section className="files-folders" style={{ '--d': '140ms' }}>
          <header className="files-sec-head rv" style={{ '--i': 0 }}>
            <h2 className="fx-title">Folders</h2>
            {folder ? (
              <button type="button" className="btn tiny" onClick={() => setFolder(null)}>
                Show all
              </button>
            ) : (
              <span className="fx-muted">{folders.length} folders</span>
            )}
          </header>
          <div className="files-folder-grid">
            {folders.map((f, i) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={folder === f.id}
                className={`card files-folder folder ${f.tone} ${folder === f.id ? 'on' : ''}`}
                style={{ '--d': `${180 + i * 50}ms` }}
                onClick={() => setFolder((cur) => (cur === f.id ? null : f.id))}
              >
                <span className="files-folder-top rv" style={{ '--i': 0 }}>
                  <span className="files-folder-ic">
                    <Icon name="folder" size={22} />
                  </span>
                  <span className="fx-faces">
                    {f.people.map((p) => (
                      <Face key={p} id={p} size={26} />
                    ))}
                  </span>
                </span>
                <b className="rv" style={{ '--i': 1 }}>
                  {f.name}
                </b>
                <small className="rv" style={{ '--i': 2 }}>
                  {f.files} files · {gb1(f.gb)}
                </small>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="card fx-card files-table" style={{ '--d': '260ms' }}>
        <header className="files-table-head rv" style={{ '--i': 0 }}>
          <div className="fx-title-row">
            <h2 className="fx-title">Recent files</h2>
            {active ? (
              <button type="button" className="fx-pill orange files-filter" onClick={() => setFolder(null)} aria-label={`Clear the ${active.name} filter`}>
                {active.name}
                <Icon name="close" size={13} stroke={2} />
              </button>
            ) : null}
          </div>
          <label className="fx-input files-search">
            <Icon name="search" size={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search files" aria-label="Search files" />
          </label>
        </header>
        <div className="files-row files-th">
          <span>Name</span>
          <span>Size</span>
          <span className="files-col-mod">Modified</span>
          <span className="files-col-share">Shared with</span>
          <span />
        </div>
        <ul className="files-list">
          {shown.map((f, i) => {
            const k = KINDS[f.kind] ?? KINDS.doc
            return (
              <li key={f.id} className={`files-row ${f.uploading ? 'uploading' : ''}`} style={{ '--r': i }}>
                <span className="files-name">
                  <span className={`files-ic ${k.tone}`}>
                    <Icon name={k.icon} size={17} />
                  </span>
                  <span>
                    <b title={f.name}>{f.name}</b>
                    <small>{folderOf(f.folder)?.name}</small>
                  </span>
                </span>
                <span className="mono">{fileSize(f.size)}</span>
                <span className="files-col-mod">
                  {f.uploading ? (
                    <span className="files-pct">
                      Uploading <CountUp value={100} duration={2400} format={(n) => `${Math.round(n)}%`} />
                    </span>
                  ) : (
                    `${dayLabel(f.day)}${f.time ? `, ${f.time}` : ''}`
                  )}
                </span>
                <span className="files-col-share">
                  {f.shared.length ? (
                    <span className="fx-faces">
                      {f.shared.map((p) => (
                        <Face key={p} id={p} size={30} />
                      ))}
                    </span>
                  ) : (
                    <small className="fx-muted">Only you</small>
                  )}
                </span>
                <span className="files-act">
                  <button
                    type="button"
                    className="fx-round soft sm"
                    disabled={f.uploading}
                    onClick={() => toast('Downloading', f.name, { icon: 'download' })}
                    aria-label={`Download ${f.name}`}
                  >
                    <Icon name="download" size={15} />
                  </button>
                </span>
                {f.uploading ? (
                  <span className="files-progress">
                    <i onAnimationEnd={(e) => finish(e, f)} />
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
        {!shown.length ? <Empty icon="search" title="No files found" body={q ? `Nothing matches “${query}”.` : 'This folder is empty.'} /> : null}
      </section>
    </div>
  )
}
