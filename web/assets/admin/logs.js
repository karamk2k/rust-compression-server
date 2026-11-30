// Log viewer: parses the raw tracing log embedded in #raw into filterable rows.
// Everything is built with textContent, so log text can never inject HTML.

const rowsEl = document.querySelector('#rows')
const emptyEl = document.querySelector('#empty')
const countsEl = document.querySelector('#counts')
const filterEl = document.querySelector('#filter')
const followEl = document.querySelector('#follow')
const wrapEl = document.querySelector('#wrap')
const jumpEl = document.querySelector('#jump')
const message = document.querySelector('#message')
const clearDialog = document.querySelector('#clear-dialog')

const MAX_ROWS = 5000
const FOLLOW_MS = 4000
// 2026-11-30T21:58:22.022780Z  INFO k2kCloud::websocket::connection: websocket connected ...
// The target is one token ending in ":" + space (it contains "::" itself, so match greedily).
const LINE = /^(\d{4}-\d\d-\d\dT[\d:.]+Z?)\s+(TRACE|DEBUG|INFO|WARN|ERROR)\s+(\S+):\s+(.*)$/
// Some loggers write colour codes into the file; strip them.
const ANSI = /\x1b\[[0-9;]*m/g

let raw = document.querySelector('#raw').textContent
let entries = []
let level = 'all'
let query = ''

function parse(text) {
  const out = []
  for (const original of text.replace(ANSI, '').split('\n')) {
    if (!original.trim()) continue
    const m = LINE.exec(original)
    if (m) {
      out.push({time: m[1], level: m[2], target: m[3], msg: m[4]})
    } else if (out.length && !original.startsWith('...')) {
      // Continuation of a multi-line message (stack traces, wrapped errors).
      out[out.length - 1].msg += `\n${original}`
    } else {
      out.push({note: original})
    }
  }
  return out
}

function shortTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false})
}

function shortTarget(target) {
  return target.replace(/^k2kCloud::/, '')
}

/** Appends text to `parent`, marking matches of the current filter. */
function appendText(parent, text, className) {
  const holder = className ? document.createElement('span') : parent
  if (className) holder.className = className
  if (!query) {
    holder.append(text)
  } else {
    const lower = text.toLowerCase()
    let from = 0
    let at = lower.indexOf(query)
    while (at !== -1) {
      holder.append(text.slice(from, at))
      const mark = document.createElement('mark')
      mark.textContent = text.slice(at, at + query.length)
      holder.append(mark)
      from = at + query.length
      at = lower.indexOf(query, from)
    }
    holder.append(text.slice(from))
  }
  if (className) parent.append(holder)
}

/** Message with key=value pairs dimmed/highlighted. */
function renderMessage(el, msg) {
  const parts = msg.split(/(\s[\w.]+=(?:"[^"]*"|\S+))/g)
  for (const part of parts) {
    const kv = /^(\s)([\w.]+)=(.*)$/s.exec(part)
    if (kv) {
      el.append(kv[1])
      appendText(el, `${kv[2]}=`, 'k')
      appendText(el, kv[3], 'v')
    } else {
      appendText(el, part)
    }
  }
}

function matches(entry) {
  if (level !== 'all') {
    if (entry.note) return false
    if (entry.level !== level) return false
  }
  if (!query) return true
  const hay = entry.note ?? `${entry.level} ${entry.target} ${entry.msg}`
  return hay.toLowerCase().includes(query)
}

function renderCounts() {
  const tally = {ERROR: 0, WARN: 0}
  let total = 0
  for (const e of entries) {
    if (e.note) continue
    total += 1
    if (e.level in tally) tally[e.level] += 1
  }
  countsEl.replaceChildren()
  const make = (cls, label, n) => {
    const span = document.createElement('span')
    span.className = `count ${cls}`
    const b = document.createElement('b')
    b.textContent = n.toLocaleString()
    span.append(b, ` ${label}`)
    countsEl.append(span)
  }
  if (tally.ERROR) make('error', tally.ERROR === 1 ? 'error' : 'errors', tally.ERROR)
  if (tally.WARN) make('warn', tally.WARN === 1 ? 'warning' : 'warnings', tally.WARN)
  make('', 'lines', total)
}

function atBottom() {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80
}

function scrollToBottom() {
  window.scrollTo({top: document.documentElement.scrollHeight})
}

function render({keepScroll = false} = {}) {
  const stick = !keepScroll || atBottom()
  const visible = entries.filter(matches)
  const shown = visible.slice(-MAX_ROWS)
  const fragment = document.createDocumentFragment()

  if (visible.length > shown.length) {
    const note = document.createElement('div')
    note.className = 'row note'
    note.textContent = `Showing the latest ${shown.length.toLocaleString()} of ${visible.length.toLocaleString()} matching lines. Download the file for everything.`
    fragment.append(note)
  }

  for (const e of shown) {
    const row = document.createElement('div')
    if (e.note) {
      row.className = 'row note'
      appendText(row, e.note)
    } else {
      row.className = `row ${e.level === 'ERROR' ? 'error' : e.level === 'WARN' ? 'warn' : ''}`
      const time = document.createElement('span')
      time.className = 'time'
      time.textContent = shortTime(e.time)
      time.title = e.time
      const lvl = document.createElement('span')
      lvl.className = `lvl ${e.level}`
      lvl.textContent = e.level
      const target = document.createElement('span')
      target.className = 'target'
      target.title = e.target
      appendText(target, shortTarget(e.target))
      const msg = document.createElement('span')
      msg.className = 'msg'
      renderMessage(msg, e.msg)
      row.append(time, lvl, target, msg)
    }
    fragment.append(row)
  }

  rowsEl.replaceChildren(fragment)
  renderCounts()

  const nothing = shown.length === 0
  emptyEl.hidden = !nothing
  if (nothing) {
    emptyEl.textContent = entries.length === 0
      ? 'The log is empty. New lines appear here as the server writes them.'
      : 'No lines match these filters.'
  }
  if (stick) scrollToBottom()
  updateJump()
}

function updateJump() {
  jumpEl.hidden = atBottom()
}

function setRaw(text) {
  raw = text
  entries = parse(raw)
}

// Level buttons
document.querySelectorAll('.level').forEach(button => {
  button.addEventListener('click', () => {
    level = button.dataset.level
    document.querySelectorAll('.level').forEach(b => {
      const on = b === button
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    })
    render()
  })
})

// Text filter (debounced)
let filterTimer
filterEl.addEventListener('input', () => {
  clearTimeout(filterTimer)
  filterTimer = setTimeout(() => {
    query = filterEl.value.trim().toLowerCase()
    render()
  }, 120)
})

wrapEl.addEventListener('change', () => rowsEl.classList.toggle('wrap', wrapEl.checked))

// Follow: re-read the log page every few seconds and append what changed.
let followTimer
async function poll() {
  try {
    const response = await fetch(location.pathname, {cache: 'no-store'})
    if (response.redirected && response.url.includes('/admin/login')) {
      location.href = '/admin/login'
      return
    }
    const html = await response.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const next = doc.querySelector('#raw')?.textContent ?? ''
    if (next !== raw) {
      setRaw(next)
      render({keepScroll: true})
    }
    message.textContent = ''
  } catch {
    message.textContent = "Couldn't reach the server. Still trying…"
  }
}

followEl.addEventListener('change', () => {
  clearInterval(followTimer)
  if (followEl.checked) {
    void poll()
    followTimer = setInterval(poll, FOLLOW_MS)
    scrollToBottom()
  }
})

// Clear
document.querySelectorAll('dialog [data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close('cancel'))
})

document.querySelector('#clear').addEventListener('click', () => {
  clearDialog.returnValue = 'cancel'
  clearDialog.addEventListener('close', async () => {
    if (clearDialog.returnValue !== 'ok') return
    try {
      const response = await fetch('/admin/logs/clear', {method: 'POST'})
      if (response.status === 401) {
        location.href = '/admin/login'
        return
      }
      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      setRaw('')
      render()
      message.textContent = 'Logs cleared.'
    } catch (error) {
      message.textContent = `Couldn't clear the logs. ${error.message}`
    }
  }, {once: true})
  clearDialog.showModal()
})

jumpEl.addEventListener('click', scrollToBottom)
window.addEventListener('scroll', updateJump, {passive: true})

// "/" focuses the filter, like most log tools.
document.addEventListener('keydown', event => {
  if (event.key === '/' && document.activeElement !== filterEl && !clearDialog.open) {
    event.preventDefault()
    filterEl.focus()
  }
})

setRaw(raw)
render()
