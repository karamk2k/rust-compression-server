import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import './live.css'

const element = document.querySelector<HTMLVideoElement>('#live-player')
const status = document.querySelector<HTMLElement>('#player-status')
const badge = document.querySelector<HTMLElement>('#live-badge')

type LiveState = 'connecting' | 'live' | 'waiting' | 'offline'

const BADGE_TEXT: Record<LiveState, string> = {
  connecting: 'Connecting',
  live: 'Live',
  waiting: 'Buffering',
  offline: 'Offline',
}

const frame = document.querySelector<HTMLElement>('.player-frame')

function setState(state: LiveState, text: string) {
  if (status) status.textContent = text
  if (frame) frame.dataset.state = state
  if (badge) {
    badge.dataset.state = state
    const label = badge.querySelector('.live-text')
    if (label) label.textContent = BADGE_TEXT[state]
  }
}

if (element) {
  const streamId = element.dataset.streamId
  const player = videojs(element, {
    autoplay: false,
    controls: true,
    fluid: true,
    liveui: true,
    responsive: true,
    html5: { vhs: { withCredentials: true } },
    sources: [{ src: `/hls/${streamId}.m3u8`, type: 'application/x-mpegURL' }],
  })
  player.on('loadedmetadata', () => setState('live', 'The stream is live. Press play to watch.'))
  player.on('playing', () => setState('live', 'Watching live.'))
  player.on('waiting', () => setState('waiting', 'Waiting for video…'))
  player.on('error', () =>
    setState(
      'offline',
      'The stream is offline right now. Leave this page open and refresh when it starts.',
    ),
  )
}
