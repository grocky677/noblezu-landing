import { useEffect, useState } from 'react'
import { ownerApi, ownerCsrf } from '../../../src/ownerSession.ts'

const STARTERS = [
  'How is my CRM looking right now?',
  'What should I improve to close more quotes?',
  'Summarize my pending approvals',
  'Give me a game plan for this week',
]

const OFFLINE =
  'The advisor is not available yet. The chat service may still be deploying, so this message was not answered. Your customer calls, quotes, and notifications were not changed.'

function storageKey(ownerId) {
  return `jet_owner_ai_chat_${ownerId || 'demo'}`
}

function readHistory(ownerId) {
  try {
    const raw = localStorage.getItem(storageKey(ownerId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((entry) => {
      if (!entry || (entry.role !== 'user' && entry.role !== 'assistant')) return []
      if (typeof entry.content !== 'string' || !entry.content.trim()) return []
      const actions = Array.isArray(entry.actions)
        ? entry.actions.flatMap((action) => {
            if (!action || typeof action.summary !== 'string' || !action.summary.trim()) return []
            return [
              {
                type: typeof action.type === 'string' ? action.type : '',
                summary: action.summary.trim(),
                ...(typeof action.estimateId === 'string' ? { estimateId: action.estimateId } : {}),
                ...(typeof action.status === 'string' ? { status: action.status } : {}),
              },
            ]
          })
        : []
      return [
        {
          role: entry.role,
          content: entry.content.trim(),
          ...(actions.length ? { actions } : {}),
          ...(entry.refreshed ? { refreshed: true } : {}),
        },
      ]
    })
  } catch {
    return []
  }
}

function writeHistory(ownerId, messages) {
  try {
    localStorage.setItem(storageKey(ownerId), JSON.stringify(messages))
  } catch {
    /* private mode or a full disk — the open thread still stands */
  }
}

function safeActions(actions) {
  if (!Array.isArray(actions)) return []
  return actions.flatMap((action) => {
    if (!action || typeof action !== 'object') return []
    const type = typeof action.type === 'string' ? action.type : ''
    const summary = typeof action.summary === 'string' ? action.summary.trim() : ''
    if (!summary) return []
    const estimateId = typeof action.estimateId === 'string' ? action.estimateId : ''
    const looksSafe = Boolean(estimateId) || /status|approve|finish|complete|hold|note/i.test(type)
    if (!looksSafe) return []
    return [
      {
        type,
        summary,
        ...(estimateId ? { estimateId } : {}),
        ...(typeof action.status === 'string' ? { status: action.status } : {}),
        ...(typeof action.note === 'string' ? { note: action.note } : {}),
      },
    ]
  })
}

export async function postOwnerAdvisor(ownerId, history, ownerName, snapshot, fetchImpl = fetch) {
  const headers = { 'Content-Type': 'application/json' }
  const csrf = ownerCsrf()
  if (csrf) headers['X-Jet-CSRF'] = csrf
  return fetchImpl(`${ownerApi('/api/dashboard/ai-agent/chat')}?ownerId=${encodeURIComponent(ownerId || 'demo')}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({
      messages: history.map((item) => ({ role: item.role, content: item.content })),
      ownerName: ownerName?.trim() || '',
      dashboardSnapshot: snapshot,
    }),
  })
}

export default function OwnerAgent({ ownerId, ownerName, businessName, snapshot, onActions }) {
  const [messages, setMessages] = useState(() => readHistory(ownerId))
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const name = ownerName?.trim() || 'there'
  const shop = businessName?.trim()

  useEffect(() => {
    setMessages(readHistory(ownerId))
    setDraft('')
    setError('')
  }, [ownerId])

  const persist = (next) => {
    setMessages(next)
    writeHistory(ownerId, next)
  }

  const clear = () => {
    try {
      localStorage.removeItem(storageKey(ownerId))
    } catch {
      /* ignore */
    }
    setMessages([])
    setDraft('')
    setError('')
  }

  const send = async (text) => {
    const content = text.trim()
    if (!content || pending) return
    const history = [...messages, { role: 'user', content }]
    persist(history)
    setDraft('')
    setError('')
    setPending(true)
    try {
      const response = await postOwnerAdvisor(ownerId, history, ownerName, snapshot)
      if (!response.ok) {
        setError(OFFLINE)
        return
      }
      const data = await response.json().catch(() => null)
      const reply = data && typeof data.reply === 'string' ? data.reply.trim() : ''
      if (!data || data.ok === false || !reply) {
        setError('The advisor returned an empty reply. Try the question again.')
        return
      }
      const actions = safeActions(data.actions)
      let refreshed = false
      if (actions.length && onActions) {
        try {
          refreshed = Boolean(await onActions(actions))
        } catch {
          refreshed = false
        }
      }
      persist([
        ...history,
        {
          role: 'assistant',
          content: reply,
          ...(actions.length ? { actions: actions.map(({ type, summary, estimateId, status }) => ({ type, summary, ...(estimateId ? { estimateId } : {}), ...(status ? { status } : {}) })) } : {}),
          ...(refreshed ? { refreshed: true } : {}),
        },
      ])
    } catch {
      setError(OFFLINE)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="od-agent" data-testid="owner-agent" aria-label="Private owner advisor">
      <header className="od-agent-head">
        <div>
          <p className="od-label">Standalone advisor</p>
          <h2>Private Owner Advisor</h2>
          <p data-testid="agent-subtitle">
            Private and standalone. Isolated strictly to {shop ? shop : 'this signed-in owner'} and never connected to FaceTime intake, quoting, or customer messaging agents.
          </p>
        </div>
        <button type="button" className="od-clear" data-testid="agent-clear" onClick={clear} disabled={pending || messages.length === 0}>
          Clear chat
        </button>
      </header>

      <div className="od-thread" data-testid="agent-thread">
        {messages.length === 0 ? (
          <article className="od-agent-intro" data-testid="agent-intro">
            <p className="od-label">Welcome</p>
            <h3>Welcome, {name}.</h3>
            <p>
              {shop ? `${shop} is the only business this advisor can see. ` : ''}
              This is a private desk for the signed-in owner. It reads your dashboard and can update a lead when you ask it to. It does not join customer calls, write quotes to homeowners, or send customer email or SMS.
            </p>
            <ol className="od-capabilities">
              <li>
                <strong>Track CRM & Dashboard Activity</strong>
                <span>Monitor leads, pending approvals, booked work, quoted revenue, and saved call recordings.</span>
              </li>
              <li>
                <strong>Operational & Growth Recommendations</strong>
                <span>Identify bottlenecks, follow-up opportunities, and practical ways to improve close rates.</span>
              </li>
              <li>
                <strong>General Business Guidance</strong>
                <span>Answer questions on pricing, scheduling, customer communication, and operations.</span>
              </li>
              <li>
                <strong>Direct Dashboard Commands</strong>
                <span>Update lead statuses (approve, mark finished) or add internal owner notes directly from chat.</span>
              </li>
            </ol>
          </article>
        ) : null}

        {messages.map((message, index) => (
          <article key={`${message.role}-${index}`} className={message.role === 'user' ? 'od-bubble is-owner' : 'od-bubble is-advisor'}>
            <p className="od-role">{message.role === 'user' ? 'You' : 'Advisor'}</p>
            <p>{message.content}</p>
            {message.actions?.length ? (
              <div className="od-action-pills">
                {message.actions.map((action) => (
                  <p key={action.summary} className="od-action-pill" data-testid="agent-action-pill">
                    {action.summary}
                  </p>
                ))}
                {message.refreshed ? (
                  <p className="od-action-pill" data-testid="agent-refreshed">
                    Dashboard estimates refreshed.
                  </p>
                ) : null}
              </div>
            ) : null}
          </article>
        ))}

        {pending ? (
          <article className="od-bubble is-advisor" aria-live="polite">
            <p className="od-role">Advisor</p>
            <p>Reviewing your dashboard…</p>
          </article>
        ) : null}

        {error ? (
          <p className="od-agent-error" role="status" data-testid="agent-error">
            {error}
          </p>
        ) : null}
      </div>

      {messages.length === 0 ? (
        <div className="od-starters" aria-label="Suggested questions">
          {STARTERS.map((prompt) => (
            <button key={prompt} type="button" data-testid="agent-starter" disabled={pending} onClick={() => send(prompt)}>
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="od-composer"
        onSubmit={(event) => {
          event.preventDefault()
          void send(draft)
        }}
      >
        <label className="od-sr" htmlFor="agent-draft">
          Message your advisor
        </label>
        <textarea
          id="agent-draft"
          data-testid="agent-input"
          rows={2}
          maxLength={4000}
          value={draft}
          placeholder="Ask about the pipeline, this week, or a lead status."
          disabled={pending}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void send(draft)
            }
          }}
        />
        <button type="submit" className="od-approve" data-testid="agent-send" disabled={pending || !draft.trim()}>
          Send
        </button>
      </form>
    </section>
  )
}
