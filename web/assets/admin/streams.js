const list = document.querySelector('#streams')
const message = document.querySelector('#message')
const template = document.querySelector('#stream-template')
const summary = document.querySelector('#summary')
const empty = document.querySelector('#empty')
const viewerDialog = document.querySelector('#viewer-dialog')
const viewerForm = document.querySelector('#viewer-form')
const rotateDialog = document.querySelector('#rotate-dialog')

const streams = new Map()

async function api(url, options = {}) {
  const response = await fetch(url, options)
  if (response.status === 401) {
    location.href = '/admin/login'
    throw new Error('Unauthorized')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

const jsonOptions = (method, body) => ({
  method,
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify(body),
})

function showError(error) {
  message.textContent = error instanceof Error ? error.message : String(error)
}

/** Copies text; falls back to selecting it when the Clipboard API is unavailable (plain HTTP). */
async function copyText(button, text, selectTarget) {
  try {
    await navigator.clipboard.writeText(text)
    const label = button.textContent
    button.textContent = 'Copied ✓'
    button.classList.add('done')
    setTimeout(() => {
      button.textContent = label
      button.classList.remove('done')
    }, 1600)
  } catch {
    if (selectTarget) {
      const range = document.createRange()
      range.selectNodeContents(selectTarget)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }
    message.textContent = 'Copy failed. The text is selected, so press Ctrl+C.'
  }
}

// Cancel buttons are type="button" so Enter in a field submits "ok", not "cancel".
document.querySelectorAll('dialog [data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close('cancel'))
})

/** Opens a <dialog> and resolves with its return value ('ok' or 'cancel'). */
function ask(dialog) {
  return new Promise(resolve => {
    dialog.returnValue = 'cancel'
    dialog.addEventListener('close', () => resolve(dialog.returnValue), {once: true})
    dialog.showModal()
  })
}

function renderSummary() {
  const all = [...streams.values()]
  const live = all.filter(s => s.is_live).length
  summary.replaceChildren()
  if (live > 0) {
    const pill = document.createElement('span')
    pill.className = 'pill live'
    pill.textContent = `${live} live now`
    summary.append(pill)
  }
  const count = document.createElement('span')
  count.className = 'pill'
  count.textContent = `${all.length} stream${all.length === 1 ? '' : 's'}`
  summary.append(count)
  empty.hidden = all.length > 0
}

function showSecret(card, label, value) {
  const box = card.querySelector('.secret')
  box.hidden = false
  box.querySelector('.secret-label').textContent = label
  const code = box.querySelector('.secret-value')
  code.textContent = value
  const copy = box.querySelector('.copy')
  copy.textContent = 'Copy'
  copy.onclick = () => copyText(copy, value, code)
  box.scrollIntoView({block: 'nearest', behavior: 'smooth'})
}

async function loadViewerKeys(stream, container) {
  container.textContent = 'Loading…'
  const data = await api(`/api/live/streams/${stream.id}/viewer-keys`)
  container.replaceChildren()
  if (!data.viewer_keys.length) {
    container.textContent = 'No viewer links yet.'
    return
  }
  data.viewer_keys.forEach(key => {
    const row = document.createElement('div')
    row.className = 'viewer-key'
    row.classList.toggle('revoked', Boolean(key.revoked_at))
    const text = document.createElement('div')
    const name = document.createElement('strong')
    name.textContent = key.label
    const status = document.createElement('small')
    status.textContent = key.revoked_at
      ? 'Revoked'
      : `Works until ${new Date(`${key.expires_at}Z`).toLocaleString()}`
    text.append(name, status)
    row.append(text)
    if (!key.revoked_at) {
      const revoke = document.createElement('button')
      revoke.type = 'button'
      revoke.textContent = 'Revoke'
      revoke.onclick = async () => {
        revoke.disabled = true
        try {
          await api(`/api/live/viewer-keys/${key.id}/revoke`, {method: 'POST'})
          await loadViewerKeys(stream, container)
        } catch (error) {
          revoke.disabled = false
          showError(error)
        }
      }
      row.append(revoke)
    }
    container.append(row)
  })
}

function renderStream(stream, initialSecret) {
  streams.set(stream.id, stream)
  const card = template.content.firstElementChild.cloneNode(true)
  card.classList.toggle('is-live', Boolean(stream.is_live))
  card.querySelector('.stream-title').textContent = stream.title
  card.querySelector('.public-id').textContent = stream.public_id

  const server = `rtmp://${location.hostname}/live`
  const serverCode = card.querySelector('.obs-server')
  serverCode.textContent = server
  const copyServer = card.querySelector('.copy-server')
  copyServer.onclick = () => copyText(copyServer, server, serverCode)

  const status = card.querySelector('.status')
  status.textContent = stream.is_live ? 'Live now' : 'Offline'
  status.classList.toggle('live', Boolean(stream.is_live))

  const enabled = card.querySelector('.enabled')
  enabled.checked = stream.enabled
  enabled.onchange = async () => {
    message.textContent = ''
    try {
      await api(`/api/live/streams/${stream.id}/enabled`, jsonOptions('PATCH', {enabled: enabled.checked}))
    } catch (error) {
      enabled.checked = !enabled.checked
      showError(error)
    }
  }

  card.querySelector('.rotate').onclick = async () => {
    if ((await ask(rotateDialog)) !== 'ok') return
    try {
      const data = await api(`/api/live/streams/${stream.id}/publish-key`, {method: 'POST'})
      showSecret(card, 'New OBS stream key', data.obs_stream_key)
    } catch (error) {
      showError(error)
    }
  }

  card.querySelector('.viewer').onclick = async () => {
    viewerForm.reset()
    if ((await ask(viewerDialog)) !== 'ok') return
    const label = document.querySelector('#viewer-label').value.trim()
    const hours = Number(new FormData(viewerForm).get('hours') || 168)
    if (!label) return
    try {
      const data = await api(`/api/live/streams/${stream.id}/viewer-keys`, jsonOptions('POST', {
        label,
        expires_hours: hours,
      }))
      showSecret(card, `Viewer link for ${label}`, `${location.origin}${data.watch_path}`)
      const details = card.querySelector('details')
      if (details.open) await loadViewerKeys(stream, card.querySelector('.viewer-keys'))
    } catch (error) {
      showError(error)
    }
  }

  card.querySelector('details').ontoggle = event => {
    if (event.target.open) {
      loadViewerKeys(stream, card.querySelector('.viewer-keys')).catch(showError)
    }
  }

  if (initialSecret) showSecret(card, 'OBS stream key', initialSecret)
  list.prepend(card)
  renderSummary()
}

async function load() {
  const data = await api('/api/live/streams')
  list.replaceChildren()
  streams.clear()
  data.streams.reverse().forEach(stream => renderStream(stream))
  renderSummary()
}

document.querySelector('#create-form').onsubmit = async event => {
  event.preventDefault()
  message.textContent = ''
  const button = event.target.querySelector('button')
  button.disabled = true
  try {
    const data = await api('/api/live/streams', jsonOptions('POST', {title: document.querySelector('#title').value}))
    renderStream(data.stream, data.obs_stream_key)
    event.target.reset()
  } catch (error) {
    showError(error)
  } finally {
    button.disabled = false
  }
}

document.querySelector('#logout').onclick = async () => {
  await fetch('/admin/logout', {method: 'POST'})
  location.href = '/admin/login'
}

load().catch(showError)
