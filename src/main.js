import './style.css'
import './series.css'
import {
  createIcons,
  Volume2,
  VolumeX,
  House,
  Maximize,
  Minimize,
  Headphones,
  MapPin,
  ChevronRight,
  CloudRain,
  ScanEye,
  Smartphone,
  Signal,
  Wifi,
  BatteryFull,
  FolderOpen,
  NotebookText,
  X,
} from 'lucide'
import { record, found, openArchive } from './archive.js'
import { night1 } from './night1.js'
import { nightSwim } from './swim.js'
import { loadNight, mountNight } from './controller.js'
import { nights, label, background } from './chapters.js'
import { sound } from './sound.js'
import { explore } from './explore.js'

const $ = (id) => document.getElementById(id)
const icons = {
  Volume2,
  VolumeX,
  House,
  Maximize,
  Minimize,
  Headphones,
  MapPin,
  ChevronRight,
  CloudRain,
  ScanEye,
  Smartphone,
  Signal,
  Wifi,
  BatteryFull,
  FolderOpen,
  NotebookText,
  X,
}
createIcons({ icons })
function tool(id, icon, labelText) {
  const button = $(id)
  button.setAttribute('aria-label', labelText)
  button.title = labelText
  button.innerHTML = '<i data-lucide="' + icon + '"></i>'
  createIcons({ icons, attrs: { 'aria-hidden': true } })
}

let audioEnabled = false,
  audioDecided = false
function toggleSound(enabled) {
  audioEnabled = enabled
  if (enabled) sound.unlock()
  sound.mute(!enabled)
  tool('audio', enabled ? 'volume-2' : 'volume-x', enabled ? '静音' : '开启声音')
}
$('audio').onclick = () => {
  audioDecided = true
  toggleSound(!audioEnabled)
}
const unlockOnGesture = () => {
  if (audioEnabled) sound.unlock()
}
addEventListener('pointerdown', unlockOnGesture, { passive: true })
addEventListener('touchstart', unlockOnGesture, { passive: true })
addEventListener('keydown', unlockOnGesture, { passive: true })
document.addEventListener('visibilitychange', () => {
  sound.mute(document.hidden || !audioEnabled)
  if (!document.hidden && audioEnabled) sound.unlock()
})
if (!document.fullscreenEnabled) $('full').style.display = 'none'
$('full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.onfullscreenchange = () =>
  tool(
    'full',
    document.fullscreenElement ? 'minimize' : 'maximize',
    document.fullscreenElement ? '退出全屏' : '全屏',
  )

function coverRain() {
  const canvas = $('rain')
  const ctx = canvas.getContext('2d')
  const drops = Array.from({ length: 420 }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: Math.random() ** 3,
  }))
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let previous = 0
  function animate(time) {
    requestAnimationFrame(animate)
    if (document.body.dataset.view !== 'cover' || reduce.matches || time - previous < 32) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    ctx.clearRect(0, 0, w, h)
    const dt = Math.min(70, time - previous)
    previous = time
    const imgW = Math.max(w, 1.5 * h),
      imgH = imgW / 1.5
    const x = (w - imgW) * (w <= h ? 0.73 : 0.64),
      y = (h - imgH) * (w <= h ? 0.5 : 0.37)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(imgW, imgH)
    ctx.beginPath()
    ctx.moveTo(0.29, 0)
    for (const [u, v] of [
      [0.9, 0],
      [0.95, 0.74],
      [0.785, 0.76],
      [0.81, 0.39],
      [0.8, 0.35],
      [0.755, 0.286],
      [0.779, 0.25],
      [0.773, 0.15],
      [0.705, 0.14],
      [0.69, 0.255],
      [0.59, 0.36],
      [0.575, 0.73],
      [0.29, 0.76],
    ])
      ctx.lineTo(u, v)
    ctx.closePath()
    ctx.clip()
    for (const drop of drops) {
      drop.y = (drop.y + dt * (0.000018 + 0.0008 * drop.speed)) % 1
      ctx.fillStyle = 'rgba(158,224,255,' + (0.13 + drop.speed * 0.18) + ')'
      ctx.fillRect(drop.x, drop.y, 0.00072, 0.002 + 0.031 * drop.speed)
    }
    ctx.restore()
  }
  $('cover').onpointermove = (e) => {
    if (!reduce.matches && e.pointerType === 'mouse') {
      const dx = (0.5 - e.clientX / innerWidth) * 1.4,
        dy = (0.5 - e.clientY / innerHeight) * 1.4
      $('art').style.transform = 'translate(' + dx + '%,' + dy + '%)'
    }
  }
  requestAnimationFrame(animate)
}
coverRain()

let world,
  delay,
  tipTimer,
  lastMeter,
  currentChapter,
  typeTimer,
  autoTimer,
  sfxTimers = [],
  miniCleanup = null,
  chatTimers = [],
  chapterModule,
  vnAutoMode = false,
  vnUnsubVoice = null,
  vnUnsubMusic = null,
  opening = 0

function clearSfxTimers() {
  sfxTimers.forEach((t) => clearTimeout(t))
  sfxTimers = []
}

function vnAtmosphereLoop() {
  const canvas = $('vnAtmosphere')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const streaks = Array.from({ length: 64 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 0.03 + Math.random() * 0.075,
    speed: 0.42 + Math.random() * 0.72,
    alpha: 0.08 + Math.random() * 0.16,
  }))
  const bokeh = Array.from({ length: 14 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 18 + Math.random() * 48,
    dx: (Math.random() - 0.5) * 0.000018,
    dy: (Math.random() - 0.5) * 0.000014,
    phase: Math.random() * Math.PI * 2,
  }))
  let prev = 0
  function draw(now) {
    requestAnimationFrame(draw)
    if (document.body.dataset.view !== 'cinema' || reduce.matches || now - prev < 33) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const dt = Math.min(60, now - prev)
    prev = now
    ctx.clearRect(0, 0, w, h)

    const mood = $('vnStage')?.dataset.mood || 'cold'
    const isRain = Number(document.body.dataset.chapter) === 1
    if (!isRain) return

    for (const b of bokeh) {
      b.x = (b.x + b.dx * dt + 1) % 1
      b.y = (b.y + b.dy * dt + 1) % 1
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.0014 + b.phase)
      const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r)
      if (mood === 'warm') {
        g.addColorStop(0, `rgba(255, 86, 98, ${(0.095 * pulse).toFixed(3)})`)
        g.addColorStop(0.55, `rgba(255, 168, 108, ${(0.035 * pulse).toFixed(3)})`)
      } else if (mood === 'danger') {
        g.addColorStop(0, `rgba(255, 52, 68, ${(0.12 * pulse).toFixed(3)})`)
        g.addColorStop(0.55, `rgba(140, 26, 46, ${(0.045 * pulse).toFixed(3)})`)
      } else if (mood === 'dawn') {
        g.addColorStop(0, `rgba(176, 224, 245, ${(0.08 * pulse).toFixed(3)})`)
        g.addColorStop(0.55, `rgba(128, 186, 214, ${(0.03 * pulse).toFixed(3)})`)
      } else {
        g.addColorStop(0, `rgba(116, 206, 232, ${(0.075 * pulse).toFixed(3)})`)
        g.addColorStop(0.55, `rgba(60, 118, 148, ${(0.028 * pulse).toFixed(3)})`)
      }
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(b.x * w - b.r, b.y * h - b.r, b.r * 2, b.r * 2)
    }

    const rainAlphaScale = mood === 'dawn' ? 0.14 : mood === 'warm' ? 0.52 : mood === 'danger' ? 1.15 : 0.78
    ctx.lineWidth = 1
    ctx.strokeStyle =
      mood === 'warm'
        ? `rgba(255, 214, 210, ${(0.22 * rainAlphaScale).toFixed(3)})`
        : `rgba(168, 226, 248, ${(0.24 * rainAlphaScale).toFixed(3)})`
    ctx.beginPath()
    for (const s of streaks) {
      s.y = (s.y + dt * 0.00055 * s.speed) % 1.15
      s.x = (s.x - dt * 0.00009 * s.speed + 1.1) % 1.1
      const sx = s.x * w
      const sy = (s.y - 0.1) * h
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - s.len * h * 0.16, sy + s.len * h)
    }
    ctx.stroke()
  }
  requestAnimationFrame(draw)
}
vnAtmosphereLoop()

function clearChatTimers() {
  chatTimers.forEach((t) => clearTimeout(t))
  chatTimers = []
}
function setMiniCleanup(fn) {
  miniCleanup = fn
}
function closeMini() {
  if (miniCleanup) {
    const fn = miniCleanup
    miniCleanup = null
    fn()
  }
  const el = $('miniOverlay')
  if (el) {
    el.querySelectorAll('video').forEach((v) => {
      v.pause()
      v.removeAttribute('src')
      v.load()
    })
    el.className = ''
    el.hidden = true
    el.replaceChildren()
  }
}
function stopThreatClock() {
  const el = $('n1Threat')
  if (el) {
    el.hidden = true
    el.classList.remove('urgent')
  }
}
function setStoryClock(timeStr, labelText, urgent = false) {
  const el = $('n1Threat')
  const clk = $('n1ThreatClock')
  const lbl = $('n1ClockLabel')
  if (!el || !clk) return
  const active = document.body.dataset.view === 'room'
  el.hidden = !active
  clk.textContent = timeStr || '00:45'
  if (lbl) lbl.textContent = labelText || '兰庭公寓 704'
  el.classList.toggle('urgent', Boolean(urgent))
}
function stopCinema() {
  clearTimeout(typeTimer)
  typeTimer = null
  clearTimeout(autoTimer)
  autoTimer = null
  clearSfxTimers()
  vnUnsubVoice?.()
  vnUnsubVoice = null
  vnUnsubMusic?.()
  vnUnsubMusic = null
  sound.stopVoice()
  const videoEl = $('vnVideo')
  if (videoEl) {
    videoEl.pause()
    videoEl.classList.remove('active', 'darkened', 'blur-end')
    videoEl.removeAttribute('src')
    videoEl.load()
  }
  const stage = $('vnStage')
  if (stage) {
    stage.onclick = null
    stage.classList.remove(
      'has-video',
      'peek-video',
      'vn-layout-cinema',
      'vn-layout-impact',
      'vn-layout-whisper',
      'vn-layout-dialogue',
      'voice-playing',
      'fx-muffle',
    )
    delete stage.dataset.mood
  }
  const peekEl = $('vnPeek')
  if (peekEl) {
    peekEl.onclick = null
    peekEl.textContent = '纯享画面'
  }
  const autoEl = $('vnAuto')
  if (autoEl) autoEl.onclick = null
  const logBtn = $('vnLogBtn')
  if (logBtn) logBtn.onclick = null
  const logEl = $('vnLog')
  if (logEl) logEl.hidden = true
  const voiceBtn = $('vnVoiceBtn')
  if (voiceBtn) {
    voiceBtn.hidden = true
    voiceBtn.onclick = null
  }
  const musicPill = $('vnMusicPill')
  if (musicPill) {
    musicPill.hidden = true
    musicPill.onclick = null
    musicPill.classList.remove('playing')
  }
  const impactEl = $('vnImpact')
  if (impactEl) {
    impactEl.hidden = true
    impactEl.onclick = null
  }
  const insEl = $('vnInsert')
  if (insEl) {
    insEl.hidden = true
    insEl.replaceChildren()
  }
  const bgEl = $('vnBg')
  if (bgEl) bgEl.className = ''
  $('vnBox').onclick = null
  $('vnBox').onkeydown = null
  $('vnChoices').replaceChildren()
  $('vnChoices').style.removeProperty('bottom')
  $('vnChoices').style.removeProperty('max-height')
  $('vnCard').classList.remove('open')
}
function view(screen) {
  document.body.dataset.view = screen
  if (screen !== 'ending') document.body.classList.remove('has-ending-cg')
  document.body.classList.remove('scanning')
  if (currentChapter) {
    if (!currentChapter.keepClock) stopThreatClock()
    world?.mode(screen === 'room', currentChapter.target?.() ?? null, false)
    currentChapter.onView?.(screen)
    return
  }
  stopThreatClock()
  world?.mode(false, null, false)
}
function distance(meters) {
  const txt = typeof meters === 'string' ? meters : Math.max(0.1, meters).toFixed(1) + ' m'
  if (txt === lastMeter) return
  lastMeter = txt
  document.querySelectorAll('.dist').forEach((el) => {
    el.textContent = txt
    const wrap = el.closest('em, #mobile')
    if (wrap) {
      wrap.classList.remove('dist-alert')
      void wrap.offsetWidth
      wrap.classList.add('dist-alert')
    }
  })
}
function room(hint) {
  sound.stopVoice()
  if (currentChapter) {
    const id = currentChapter.target?.()
    $('objective').textContent =
      currentChapter.objective?.() || '调查' + (chapterModule?.area?.spots?.[id]?.name || '现场')
  }
  view('room')
  clearTimeout(tipTimer)
  $('tips').textContent = hint || ''
  if (hint) tipTimer = setTimeout(() => ($('tips').textContent = ''), 4300)
}
function buttons(container, choices) {
  container.replaceChildren()
  for (const [labelText, action] of choices) {
    const button = document.createElement('button')
    button.textContent = labelText
    button.setAttribute('aria-label', labelText)
    button.onclick = () => {
      sound.play('click')
      action()
    }
    container.append(button)
  }
}
const autoNames = /(林澈|阿澈|许川|周野|周凛|江述|沈川|陆沉|顾言|陈屿|江临)/g
function appendPlain(parent, text) {
  let cursor = 0
  for (const match of text.matchAll(autoNames)) {
    if (match.index > cursor) parent.append(document.createTextNode(text.slice(cursor, match.index)))
    const span = document.createElement('span')
    span.className = match[0] === '林澈' || match[0] === '阿澈' ? 'hl-me' : 'hl-name'
    span.textContent = match[0]
    parent.append(span)
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)))
}
function renderLine(raw) {
  const p = document.createElement('p')
  let text = raw
  if (text.startsWith('@ ')) {
    p.className = 'verdict'
    const body = text.slice(2)
    const sep = body.indexOf('｜')
    if (sep > 0) {
      const strong = document.createElement('strong')
      strong.textContent = body.slice(0, sep).trim()
      const span = document.createElement('span')
      span.textContent = body.slice(sep + 1).trim()
      p.append(strong, span)
      return p
    }
    text = body
  } else if (text.startsWith('> ')) {
    p.className = 'speech'
    text = text.slice(2)
  } else if (text.startsWith('! ')) {
    p.className = 'doc'
    text = text.slice(2)
  } else if (text.startsWith('? ')) {
    p.className = 'lie'
    text = text.slice(2)
  }
  const token = /\{(name|me|who|clue|warn|code|em|red|soft|sfx):([^}]+)\}/g
  let cursor = 0
  for (const match of text.matchAll(token)) {
    if (match.index > cursor) appendPlain(p, text.slice(cursor, match.index))
    const span = document.createElement('span')
    span.className = 'hl-' + match[1]
    span.textContent = match[2]
    p.append(span)
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) appendPlain(p, text.slice(cursor))
  return p
}
function shakeStory() {
  const el = $('story')
  el.classList.remove('shake')
  void el.offsetWidth
  el.classList.add('shake')
}
function panel(type, tag, title, lines, choices, photo = false) {
  $('tag').textContent = tag
  $('subject').textContent = title
  $('text').replaceChildren()
  if (photo) {
    const src = photo === true ? 'night.webp' : photo.includes('.') ? photo : photo + '.webp'
    const still = new Image()
    still.src = src
    still.alt = title
    if (type === 'ending') {
      still.className = 'ending-cg'
      document.body.classList.add('has-ending-cg')
      document.body.style.setProperty('--ending-cg', `url("${new URL(src, document.baseURI).href}")`)
    } else {
      still.classList.toggle('clue', photo !== true)
    }
    $('text').append(still)
  } else if (type === 'ending') {
    document.body.classList.remove('has-ending-cg')
  }
  for (const line of lines) $('text').append(renderLine(line))
  buttons($('options'), choices)
  view(type)
  $('story').scrollTop = 0
}
function inspect(tag, title, lines, choices = [['继续', () => room()]], photo = false) {
  panel('read', tag, title, lines, choices, photo)
}

function setPhoneTime(t) {
  const el = $('phoneTime')
  if (el) el.textContent = t
}
function scrollMessagesBottom() {
  const box = $('messages')
  if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
}
function message(item, side = '') {
  const isObj = item && typeof item === 'object'
  const text = isObj ? item.text : item
  const finalSide = isObj && item.side ? item.side : side
  if (finalSide === 'stamp' || finalSide === 'timeskip') {
    const line = document.createElement('div')
    line.className = finalSide === 'timeskip' ? 'stamp timeskip-stamp' : 'stamp'
    line.textContent = text
    $('messages').append(line)
    scrollMessagesBottom()
    return
  }
  if (finalSide === 'os') {
    const os = document.createElement('div')
    os.className = 'chat-os'
    os.innerHTML = '<em>林澈</em>'
    os.append(document.createTextNode(text))
    $('messages').append(os)
    scrollMessagesBottom()
    return
  }
  const row = document.createElement('div')
  row.className = 'msg-row' + (finalSide ? ' ' + finalSide : '')
  const av = new Image()
  av.className = 'msg-av'
  av.src = finalSide === 'me' ? 'linche.jpg' : 'avatar.webp'
  av.alt = finalSide === 'me' ? '林澈' : 'C.'
  const line = document.createElement('div')
  line.className = 'bubble ' + finalSide
  if (text === 'photo' || (isObj && item.photo)) {
    const img = new Image()
    img.className = 'chat-sent-photo'
    img.src = isObj && item.photo ? item.photo : 'night.webp'
    img.alt = (isObj && item.alt) || '照片'
    img.width = 300
    img.height = 200
    img.style.height = 'auto'
    img.onload = scrollMessagesBottom
    line.append(img)
    if (isObj && item.caption) {
      const cap = document.createElement('span')
      cap.className = 'chat-photo-cap'
      cap.textContent = item.caption
      line.append(cap)
    }
  } else {
    line.textContent = text
  }
  if (isObj && item.recall) {
    line.classList.add('recall-watch')
    const bar = document.createElement('span')
    bar.className = 'recall-bar'
    const holdMs = item.recallMs || 4200
    bar.style.animationDuration = holdMs + 'ms'
    line.append(bar)
    row.append(av, line)
    $('messages').append(row)
    scrollMessagesBottom()
    const t = setTimeout(() => {
      if (!row.isConnected) return
      sound.play('recall')
      row.className = 'stamp recalled-msg'
      row.replaceChildren(document.createTextNode((item.sender || 'C.') + ' 撤回了一条消息'))
      scrollMessagesBottom()
    }, holdMs)
    chatTimers.push(t)
    return
  }
  row.append(av, line)
  $('messages').append(row)
  scrollMessagesBottom()
}
function chat(lines, choices, { immediateChoices = false } = {}) {
  clearTimeout(delay)
  clearChatTimers()
  view('chat')
  $('replies').replaceChildren()
  let index = 0

  function renderChoices() {
    if (typeof choices === 'function') {
      choices($('replies'))
      scrollMessagesBottom()
      return
    }
    if (!choices || !choices.length) return
    if (immediateChoices || choices.length === 1) {
      buttons($('replies'), choices)
      scrollMessagesBottom()
      return
    }
    // Non-blocking reply trigger so choices never cover unread bubbles
    const revealBtn = document.createElement('button')
    revealBtn.type = 'button'
    revealBtn.className = 'reply-reveal-btn'
    revealBtn.textContent = '看完了，点击回复 ▾'
    revealBtn.onclick = () => {
      sound.play('click')
      buttons($('replies'), choices)
      setTimeout(scrollMessagesBottom, 40)
    }
    $('replies').replaceChildren(revealBtn)
    scrollMessagesBottom()
  }

  function showTyping(ms, nextFn) {
    const tRow = document.createElement('div')
    tRow.className = 'typing-row'
    tRow.innerHTML = '<span class="typing-dots"><i></i><i></i><i></i></span><span>对方正在输入…</span>'
    $('messages').append(tRow)
    scrollMessagesBottom()
    delay = setTimeout(() => {
      tRow.remove()
      nextFn()
    }, ms)
  }

  function receive() {
    if (index >= lines.length) {
      delay = setTimeout(renderChoices, 950)
      return
    }
    const nextItem = lines[index++]
    const isObj = nextItem && typeof nextItem === 'object'
    const side = isObj ? nextItem.side || '' : ''
    const isIncoming = !side || side === 'them'
    const text = isObj ? nextItem.text || '' : String(nextItem)

    const deliver = () => {
      if (isObj && nextItem.onShow) nextItem.onShow()
      message(nextItem)
      if (isObj && nextItem.distWarn) sound.play(nextItem.distWarn)
      if (isObj && nextItem.sfx) sound.play(nextItem.sfx)
      else if (isIncoming) sound.play('notify')

      let waitMs
      if (isObj && nextItem.recall) {
        waitMs = (nextItem.recallMs || 4200) + 1400
      } else if (isObj && nextItem.waitMs) {
        waitMs = nextItem.waitMs
      } else if (side === 'timeskip' || side === 'stamp') {
        waitMs = 1150
      } else if (side === 'os') {
        waitMs = Math.max(1450, 850 + text.length * 46)
      } else {
        waitMs = Math.max(1350, 750 + text.length * 48)
      }
      delay = setTimeout(receive, waitMs)
    }

    if (isIncoming && !(isObj && nextItem.noTyping)) {
      showTyping(isObj && nextItem.typingMs ? nextItem.typingMs : 820, deliver)
    } else {
      deliver()
    }
  }
  receive()
}
function respond(labelText, action) {
  return [
    labelText,
    () => {
      message(labelText, 'me')
      sound.play('send')
      $('replies').replaceChildren()
      delay = setTimeout(action, 580)
    },
  ]
}

function playCinema({ tag, title, subtitle, steps, actions, onDone, portrait, cardMusic }) {
  stopCinema()
  view('cinema')
  const queue = steps.map((s) => ({ ...s }))
  const historyLog = []
  let index = 0
  let typing = false
  let completeType = null
  let currentBg = ''
  let currentVideo = ''
  let currentVoiceDone = true
  let stepCharMs = 24
  let currentStepRef = null
  const stage = $('vnStage')
  const bgEl = $('vnBg')
  const videoEl = $('vnVideo')
  const peekEl = $('vnPeek')
  const autoEl = $('vnAuto')
  const logBtn = $('vnLogBtn')
  const logEl = $('vnLog')
  const logClose = $('vnLogClose')
  const logList = $('vnLogList')
  const insertEl = $('vnInsert')
  const impactEl = $('vnImpact')
  const impactTagEl = $('vnImpactTag')
  const impactLineEl = $('vnImpactLine')
  const impactNextEl = $('vnImpactNext')
  const fxEl = $('vnFx')
  const boxEl = $('vnBox')
  const portraitEl = $('vnPortrait')
  const speakerEl = $('vnSpeaker')
  const voiceBtn = $('vnVoiceBtn')
  const sceneTagEl = $('vnSceneTag')
  const lineEl = $('vnLine')
  const nextEl = $('vnNext')
  const choicesEl = $('vnChoices')
  const cardEl = $('vnCard')
  const musicPill = $('vnMusicPill')
  const musicTitleEl = $('vnMusicTitle')
  const musicActionEl = $('vnMusicAction')

  boxEl.hidden = false
  bgEl.classList.remove(
    'darkened',
    'blur-end',
    'cam-zoom-in',
    'cam-zoom-out',
    'cam-closeup',
    'cam-pan-left',
    'cam-pan-right',
    'cam-pulse',
  )
  videoEl?.classList.remove('active', 'darkened', 'blur-end')
  if (insertEl) {
    insertEl.hidden = true
    insertEl.replaceChildren()
  }
  if (impactEl) impactEl.hidden = true
  if (logEl) logEl.hidden = true
  stage.classList.remove('has-video', 'peek-video', 'voice-playing', 'fx-muffle')
  cardEl.classList.remove('open')

  function syncAutoBtn() {
    if (!autoEl) return
    autoEl.setAttribute('aria-pressed', String(vnAutoMode))
    autoEl.textContent = vnAutoMode ? '自动中' : '自动播放'
  }
  syncAutoBtn()

  function syncMusicPill(st) {
    if (!musicPill) return
    const cur = st || sound.getMusicState()
    if (!cur.active || !cardEl.classList.contains('open')) {
      musicPill.hidden = true
      return
    }
    musicPill.hidden = false
    musicPill.classList.toggle('playing', cur.playing)
    if (musicTitleEl) musicTitleEl.textContent = cur.title || '片尾主题曲'
    if (musicActionEl) musicActionEl.textContent = cur.playing ? '暂停' : '继续'
  }
  vnUnsubMusic = sound.onMusicChange(syncMusicPill)

  function scheduleAutoAdvance() {
    clearTimeout(autoTimer)
    autoTimer = null
    if (!vnAutoMode || typing || !currentVoiceDone) return
    if (choicesEl.childElementCount || cardEl.classList.contains('open')) return
    if (logEl && !logEl.hidden) return
    const step = currentStepRef
    if (!step || step.choices?.length || step.interact) return
    const hadVoice = Boolean(step.voice && sound.hasVoice(step.voice))
    const plainLen = (step.text || '').replace(/\{[^:]+:([^}]+)\}/g, '$1').length
    const waitMs = hadVoice ? 900 : Math.max(1700, Math.min(4200, 950 + plainLen * 48))
    autoTimer = setTimeout(() => {
      if (!vnAutoMode || typing || choicesEl.childElementCount) return
      if (logEl && !logEl.hidden) return
      index++
      renderStep()
    }, waitMs)
  }

  vnUnsubVoice = sound.onVoiceChange((playing) => {
    stage.classList.toggle('voice-playing', playing)
  })

  if (peekEl) {
    peekEl.textContent = '纯享画面'
    peekEl.onclick = (e) => {
      e.stopPropagation()
      const hiding = stage.classList.toggle('peek-video')
      peekEl.textContent = hiding ? '显示字幕' : '纯享画面'
    }
  }
  if (autoEl) {
    autoEl.onclick = (e) => {
      e.stopPropagation()
      sound.play('click')
      vnAutoMode = !vnAutoMode
      syncAutoBtn()
      if (vnAutoMode) scheduleAutoAdvance()
      else {
        clearTimeout(autoTimer)
        autoTimer = null
      }
    }
  }
  if (logBtn && logEl && logList) {
    logBtn.onclick = (e) => {
      e.stopPropagation()
      sound.play('click')
      clearTimeout(autoTimer)
      logList.replaceChildren()
      for (const entry of historyLog) {
        const item = document.createElement('div')
        item.className = 'vn-log-item'
        const meta = document.createElement('div')
        meta.className = 'vn-log-meta'
        const who = document.createElement('span')
        who.className = 'vn-log-who'
        who.dataset.role = entry.role || ''
        who.textContent = entry.who || '旁白'
        meta.append(who)
        if (entry.voice && sound.hasVoice(entry.voice)) {
          const playB = document.createElement('button')
          playB.type = 'button'
          playB.className = 'vn-log-play'
          playB.textContent = '▶ 重听'
          playB.onclick = () => sound.speak(entry.voice, { filter: entry.voiceFilter })
          meta.append(playB)
        }
        const body = document.createElement('p')
        body.append(...renderLine(entry.text).childNodes)
        item.append(meta, body)
        logList.append(item)
      }
      logEl.hidden = false
      logList.scrollTop = logList.scrollHeight
    }
    if (logClose) {
      logClose.onclick = (e) => {
        e.stopPropagation()
        sound.play('click')
        logEl.hidden = true
        scheduleAutoAdvance()
      }
    }
    logEl.onclick = (e) => {
      if (e.target === logEl) {
        logEl.hidden = true
        scheduleAutoAdvance()
      }
    }
  }

  function clearVideo() {
    if (!videoEl || !currentVideo) return
    currentVideo = ''
    videoEl.pause()
    videoEl.classList.remove('active', 'darkened', 'blur-end')
    videoEl.removeAttribute('src')
    videoEl.load()
    stage.classList.remove('has-video', 'peek-video')
    if (peekEl) peekEl.textContent = '纯享画面'
  }

  function showCard() {
    clearTimeout(autoTimer)
    clearSfxTimers()
    if (onDone) {
      stopCinema()
      return onDone()
    }
    boxEl.hidden = true
    if (impactEl) impactEl.hidden = true
    choicesEl.replaceChildren()
    if (insertEl) {
      insertEl.hidden = true
      insertEl.replaceChildren()
    }
    stage.classList.remove('has-video', 'peek-video', 'vn-layout-impact', 'vn-layout-cinema')
    bgEl.classList.add('blur-end')
    videoEl?.classList.add('blur-end')
    $('vnEndTag').textContent = tag
    $('vnEndTitle').textContent = title
    $('vnEndSub').textContent = subtitle
    const bar = $('vnEndActions')
    bar.replaceChildren()
    actions.forEach(([labelText, fn, primary]) => {
      const btn = document.createElement('button')
      btn.textContent = labelText
      if (primary) btn.className = 'primary-end'
      btn.onclick = () => {
        sound.play('click')
        sound.stopEndingPiano()
        sound.stopMusic(650)
        stopCinema()
        fn()
      }
      bar.append(btn)
    })
    cardEl.classList.add('open')

    if (cardMusic) {
      sound.stopEndingPiano()
      sound.playMusic(cardMusic.id, cardMusic)
    }
    if (musicPill) {
      musicPill.onclick = (e) => {
        e.stopPropagation()
        sound.toggleMusicPause()
      }
    }
    syncMusicPill()
  }

  function positionChoices() {
    if (!choicesEl.childElementCount) {
      choicesEl.style.removeProperty('bottom')
      choicesEl.style.removeProperty('max-height')
      return
    }
    const vh = window.innerHeight || document.documentElement.clientHeight
    if (!boxEl.hidden) {
      const rect = boxEl.getBoundingClientRect()
      if (rect.height > 0) {
        const gap = vh <= 460 ? 8 : 12
        const bottomPx = Math.max(gap, Math.round(vh - rect.top + gap))
        const topReserve = vh <= 460 ? 58 : 108
        const maxH = Math.max(110, vh - bottomPx - topReserve)
        choicesEl.style.bottom = bottomPx + 'px'
        choicesEl.style.maxHeight = maxH + 'px'
        return
      }
    }
    choicesEl.style.removeProperty('bottom')
    choicesEl.style.removeProperty('max-height')
  }

  function showChoices(list) {
    clearTimeout(autoTimer)
    choicesEl.replaceChildren()
    nextEl.hidden = true
    if (impactNextEl) impactNextEl.hidden = true
    for (const item of list) {
      const btn = document.createElement('button')
      btn.textContent = item.label
      btn.onclick = (e) => {
        e.stopPropagation()
        sound.play('click')
        choicesEl.replaceChildren()
        positionChoices()
        if (typeof item.onPick === 'function') item.onPick()
        if (typeof item.action === 'function') {
          stopCinema()
          item.action()
          return
        }
        if (item.branch?.length) queue.splice(index + 1, 0, ...item.branch.map((b) => ({ ...b })))
        index++
        renderStep()
      }
      choicesEl.append(btn)
    }
    requestAnimationFrame(positionChoices)
  }

  function showInteract(act) {
    clearTimeout(autoTimer)
    choicesEl.replaceChildren()
    nextEl.hidden = true
    const btn = document.createElement('button')
    btn.className = 'vn-interact-btn'
    btn.textContent = act.label
    btn.onclick = (e) => {
      e.stopPropagation()
      sound.play(act.sfx || 'unlock')
      if (act.shake) {
        stage.classList.remove('shake')
        void stage.offsetWidth
        stage.classList.add('shake')
      }
      choicesEl.replaceChildren()
      positionChoices()
      index++
      renderStep()
    }
    choicesEl.append(btn)
    requestAnimationFrame(positionChoices)
  }

  function renderStep() {
    clearTimeout(typeTimer)
    typeTimer = null
    clearTimeout(autoTimer)
    autoTimer = null
    clearSfxTimers()
    if (index >= queue.length) return showCard()
    const step = queue[index]
    currentStepRef = step

    historyLog.push({
      who: step.who,
      role: step.role,
      text: step.text,
      voice: step.voice,
      voiceFilter: step.voiceFilter,
    })

    const layout = step.layout || 'dialogue'
    stage.classList.remove('vn-layout-cinema', 'vn-layout-impact', 'vn-layout-whisper', 'vn-layout-dialogue')
    stage.classList.add('vn-layout-' + layout)
    if (step.mood) stage.dataset.mood = step.mood

    if (step.bg && step.bg !== currentBg) {
      currentBg = step.bg
      bgEl.src = step.bg.replace(/^\/+/, '')
    }
    bgEl.classList.remove(
      'cam-zoom-in',
      'cam-zoom-out',
      'cam-closeup',
      'cam-pan-left',
      'cam-pan-right',
      'cam-pulse',
    )
    if (step.cam) {
      void bgEl.offsetWidth
      bgEl.classList.add('cam-' + step.cam)
    }
    if (insertEl) {
      if (step.insert) {
        insertEl.innerHTML = `${step.insert.img ? `<img src="${step.insert.img.replace(/^\/+/, '')}" alt="" />` : ''}<div class="vn-ins-body"><em>${step.insert.tag || ''}</em><strong>${step.insert.title || ''}</strong><p>${step.insert.body || ''}</p></div>`
        insertEl.hidden = false
      } else {
        insertEl.hidden = true
        insertEl.replaceChildren()
      }
    }
    if (step.video) {
      if (videoEl && step.video !== currentVideo) {
        currentVideo = step.video
        videoEl.src = step.video.replace(/^\/+/, '')
        videoEl.muted = true
        videoEl.loop = step.videoLoop !== false
        videoEl.currentTime = 0
        videoEl.classList.add('active')
        stage.classList.add('has-video')
        videoEl.play().catch(() => {})
      }
    } else if (step.bg || step.darkBg) {
      clearVideo()
    }
    bgEl.classList.toggle('darkened', Boolean(step.darkBg))
    videoEl?.classList.toggle('darkened', Boolean(step.darkBg))
    fxEl.className = step.fx ? 'fx-' + step.fx : ''

    // Audio atmosphere, music & cinematic cue scheduling
    if (step.rainTone) sound.setRainTone(step.rainTone)
    if (typeof step.shower === 'boolean') sound.setShower(step.shower)
    if (typeof step.drip === 'boolean') sound.setDrip(step.drip)
    if (typeof step.muffle === 'boolean') {
      sound.setMuffle(step.muffle, Boolean(step.muffleHit))
      stage.classList.toggle('fx-muffle', step.muffle)
    }
    if (step.endingPiano === false) sound.stopEndingPiano()
    else if (typeof step.endingPiano === 'string') sound.playEndingPiano(step.endingPiano)

    if (step.music === false) {
      sound.stopMusic(typeof step.musicFadeMs === 'number' ? step.musicFadeMs : 900)
    } else if (step.music && typeof step.music === 'object') {
      sound.playMusic(step.music.id, step.music)
    }
    if (typeof step.musicVolume === 'number') {
      sound.setMusicVolume(step.musicVolume, step.musicFadeMs || 1000)
    }
    if (typeof step.tension === 'number') sound.tension(step.tension)

    const fireShake = () => {
      stage.classList.remove('shake')
      void stage.offsetWidth
      stage.classList.add('shake')
    }

    if (step.hardCut) {
      sound.hardCut(step.hardCut)
    }
    const sfxDelay = typeof step.sfxDelay === 'number' ? step.sfxDelay : step.hardCut ? 260 : 0
    if (step.sfx) {
      if (sfxDelay > 0) {
        sfxTimers.push(
          setTimeout(() => {
            sound.play(step.sfx)
            if (step.shake) fireShake()
          }, sfxDelay),
        )
      } else {
        sound.play(step.sfx)
        if (step.shake) fireShake()
      }
    } else if (step.shake) {
      fireShake()
    }
    if (step.sfx2) {
      sfxTimers.push(
        setTimeout(() => sound.play(step.sfx2), typeof step.sfx2Delay === 'number' ? step.sfx2Delay : sfxDelay + 420),
      )
    }

    const hasStepVoice = Boolean(step.voice && sound.hasVoice(step.voice))
    currentVoiceDone = !hasStepVoice
    stepCharMs = layout === 'cinema' ? 24 : 20

    if (voiceBtn) {
      if (hasStepVoice) {
        voiceBtn.hidden = false
        voiceBtn.onclick = (e) => {
          e.stopPropagation()
          sound.speak(step.voice, { filter: step.voiceFilter })
        }
      } else {
        voiceBtn.hidden = true
        voiceBtn.onclick = null
      }
    }

    const plainSpokenLen = Math.max(
      8,
      (step.text || '').replace(/\{[^:]+:([^}]+)\}/g, '$1').length,
    )

    if (hasStepVoice) {
      const voiceDelay = step.hardCut ? Math.min(360, sfxDelay + 80) : step.voiceDelay || 0
      const startVoiceNow = () => {
        sound.speak(step.voice, {
          filter: step.voiceFilter,
          onDuration: (dur) => {
            if (dur > 0.6) {
              const targetMs = (dur * 1000 * 0.72) / plainSpokenLen
              stepCharMs = Math.max(14, Math.min(48, Math.round(targetMs)))
            }
          },
          onEnd: () => {
            currentVoiceDone = true
            scheduleAutoAdvance()
          },
        })
      }
      if (voiceDelay > 0) {
        sfxTimers.push(setTimeout(startVoiceNow, voiceDelay))
      } else {
        startVoiceNow()
      }
    } else if (!step.keepVoice) {
      sound.stopVoice()
    }

    choicesEl.replaceChildren()

    if (layout === 'impact' && impactEl) {
      boxEl.hidden = true
      impactEl.hidden = false
      impactEl.classList.remove('pop')
      void impactEl.offsetWidth
      impactEl.classList.add('pop')
      if (impactTagEl) impactTagEl.textContent = step.scene || ''
      impactLineEl.replaceChildren(...renderLine(step.text).childNodes)
      if (impactNextEl) impactNextEl.hidden = true

      const nodes = []
      const walker = document.createTreeWalker(impactLineEl, NodeFilter.SHOW_TEXT)
      let n
      while ((n = walker.nextNode())) {
        if (n.nodeValue.length) {
          nodes.push({ node: n, full: n.nodeValue })
          n.nodeValue = ''
        }
      }
      let ni = 0,
        ci = 0
      typing = true

      completeType = () => {
        clearTimeout(typeTimer)
        typeTimer = null
        for (const item of nodes) item.node.nodeValue = item.full
        typing = false
        if (step.interact) showInteract(step.interact)
        else if (step.choices?.length) showChoices(step.choices)
        else {
          if (impactNextEl) impactNextEl.hidden = false
          scheduleAutoAdvance()
        }
      }

      function tickImpact() {
        if (ni >= nodes.length) return completeType()
        const cur = nodes[ni]
        ci++
        cur.node.nodeValue = cur.full.slice(0, ci)
        const ch = cur.full[ci - 1]
        if (ci >= cur.full.length) {
          ni++
          ci = 0
        }
        const pause = '。！？…—'.includes(ch) ? 110 : '，、：'.includes(ch) ? 55 : stepCharMs + 6
        typeTimer = setTimeout(tickImpact, pause)
      }
      typeTimer = setTimeout(tickImpact, step.hardCut ? 180 : 40)
      return
    }

    if (impactEl) impactEl.hidden = true
    boxEl.hidden = false

    speakerEl.replaceChildren()
    const isCinemaLayout = layout === 'cinema'
    if (step.who && !isCinemaLayout) {
      speakerEl.append(document.createTextNode(step.who))
      if (step.role === 'me' && !step.text.includes('「')) {
        const badge = document.createElement('span')
        badge.className = 'vn-os-badge'
        badge.textContent = hasStepVoice ? '独白' : '内心'
        speakerEl.append(badge)
      }
    }
    if (step.role && !isCinemaLayout) {
      speakerEl.dataset.role = step.role
      boxEl.dataset.role = step.role
    } else {
      delete speakerEl.dataset.role
      delete boxEl.dataset.role
    }

    if (isCinemaLayout) {
      portraitEl.hidden = true
    } else if (step.portrait) {
      portraitEl.src = step.portrait.replace(/^\/+/, '')
      portraitEl.dataset.role = step.role || 'name'
      portraitEl.hidden = false
    } else if (step.role === 'me') {
      portraitEl.src = 'linche.jpg'
      portraitEl.dataset.role = 'me'
      portraitEl.hidden = false
    } else if (step.role === 'name') {
      portraitEl.src = portrait ? portrait.replace(/^\/+/, '') : 'n1r-afterglow.jpg'
      portraitEl.dataset.role = 'name'
      portraitEl.hidden = false
    } else {
      portraitEl.hidden = true
    }
    sceneTagEl.textContent =
      (step.scene ? step.scene + '　·　' : '') + (index + 1) + ' / ' + queue.length

    lineEl.className = step.role === 'doc' ? 'is-doc' : ''
    lineEl.replaceChildren()
    let typeRoot = lineEl
    const preQuote =
      step.role !== 'doc' && step.text.match(/^([\s\S]+?)[：:]\s*(「[\s\S]+?」)\s*$/)
    const postQuote =
      !preQuote && step.role !== 'doc' && step.text.match(/^(「[\s\S]+?」)\s*([\s\S]+)$/)
    if (preQuote) {
      const dirSpan = document.createElement('span')
      dirSpan.className = 'vn-stage-dir'
      dirSpan.append(...renderLine(preQuote[1]).childNodes)
      const spokenSpan = document.createElement('span')
      spokenSpan.className = 'vn-spoken'
      spokenSpan.append(...renderLine(preQuote[2]).childNodes)
      lineEl.append(dirSpan, spokenSpan)
      typeRoot = spokenSpan
    } else if (postQuote) {
      const spokenSpan = document.createElement('span')
      spokenSpan.className = 'vn-spoken'
      spokenSpan.append(...renderLine(postQuote[1]).childNodes)
      const dirSpan = document.createElement('span')
      dirSpan.className = 'vn-stage-dir'
      dirSpan.style.marginTop = '8px'
      dirSpan.style.marginBottom = '0'
      dirSpan.append(...renderLine(postQuote[2]).childNodes)
      lineEl.append(spokenSpan, dirSpan)
      typeRoot = spokenSpan
    } else if (step.role !== 'doc' && step.text.startsWith('「') && step.text.endsWith('」')) {
      const spokenSpan = document.createElement('span')
      spokenSpan.className = 'vn-spoken'
      spokenSpan.append(...renderLine(step.text).childNodes)
      lineEl.append(spokenSpan)
      typeRoot = spokenSpan
    } else {
      lineEl.append(...renderLine(step.text).childNodes)
    }

    const nodes = []
    const walker = document.createTreeWalker(typeRoot, NodeFilter.SHOW_TEXT)
    let n
    while ((n = walker.nextNode())) {
      if (n.nodeValue.length) {
        nodes.push({ node: n, full: n.nodeValue })
        n.nodeValue = ''
      }
    }
    let ni = 0,
      ci = 0
    typing = true
    nextEl.hidden = true

    completeType = () => {
      clearTimeout(typeTimer)
      typeTimer = null
      for (const item of nodes) item.node.nodeValue = item.full
      typing = false
      if (step.interact) showInteract(step.interact)
      else if (step.choices?.length) showChoices(step.choices)
      else {
        nextEl.hidden = false
        scheduleAutoAdvance()
      }
    }

    function tick() {
      if (ni >= nodes.length) return completeType()
      const cur = nodes[ni]
      ci++
      cur.node.nodeValue = cur.full.slice(0, ci)
      const ch = cur.full[ci - 1]
      if (ci >= cur.full.length) {
        ni++
        ci = 0
      }
      const pause = '。！？…—'.includes(ch) ? 84 : '，、：'.includes(ch) ? 48 : stepCharMs
      typeTimer = setTimeout(tick, pause)
    }
    tick()
  }

  function advance() {
    if (document.querySelector('dialog[open]')) return
    if (logEl && !logEl.hidden) return
    clearTimeout(autoTimer)
    autoTimer = null
    if (typing) {
      completeType?.()
      return
    }
    if (choicesEl.childElementCount) return
    sound.play('click')
    index++
    renderStep()
  }

  $('vnStage').onclick = (e) => {
    if (e.target.closest('#vnChoices, #vnCard, #vnHudBar, #vnLog, #vnVoiceBtn, button')) return
    if (stage.classList.contains('peek-video')) {
      stage.classList.remove('peek-video')
      if (peekEl) peekEl.textContent = '纯享画面'
      return
    }
    advance()
  }
  boxEl.onclick = (e) => {
    if (e.target.closest('#vnVoiceBtn')) return
    e.stopPropagation()
    advance()
  }
  if (impactEl) {
    impactEl.onclick = (e) => {
      e.stopPropagation()
      advance()
    }
  }
  boxEl.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      advance()
    }
  }
  renderStep()
}

async function start() {
  const request = ++opening
  const n = Number(document.body.dataset.chapter)
  const second = n === 2
  sound.environment(second ? 'pool' : 'rain')
  if (!audioDecided) toggleSound(true)
  if (!world) world = explore(visit, distance)
  if (n >= 3) {
    try {
      const nextMod = await loadNight(n)
      if (request !== opening) return
      chapterModule = nextMod
      function finish(index, replay) {
        record('ending' + n + index)
        const [title, ...lines] = nextMod.endings[index]
        const actions = []
        if (replay) actions.push(['回到抉择前', replay])
        if (n < 8)
          actions.push([
            '前往' + label(n + 1) + ' · ' + nights[n][0],
            () => {
              home()
              select(n + 1)
            },
          ])
        actions.push(['返回封面', home])
        panel('ending', label(n) + '  ·  结局 ' + '一二三'[index] + ' / 三', title, lines, actions)
      }
      currentChapter = mountNight(nextMod, { world, room, panel, inspect, finish, record, found })
      $('notes').onclick = () => currentChapter.notes()
      currentChapter.begin()
    } catch (err) {
      console.error(err)
      document.querySelector('#invitation .first').textContent = '加载失败，点击重试'
    }
    return
  }
  world.reset(second ? 'pool' : 'room')
  if (second) {
    currentChapter = nightSwim({
      world,
      room,
      panel,
      inspect,
      home,
      playCinema,
      stopCinema,
      shakeStory,
      next: () => {
        home()
        select(3)
      },
    })
    currentChapter.begin()
    return
  }
  stopThreatClock()
  stopCinema()
  closeMini()
  clearChatTimers()
  currentChapter = night1({
    world,
    room,
    inspect,
    view,
    chat,
    respond,
    message,
    setPhoneTime,
    distance,
    playCinema,
    stopCinema,
    closeMini,
    setMiniCleanup,
    setStoryClock,
    stopThreatClock,
    record,
    openArchive,
    home,
    next: () => {
      home()
      select(2)
    },
  })
  $('notes').onclick = () => currentChapter?.notes?.()
  currentChapter.begin()
}

function visit(id) {
  return currentChapter?.visit?.(id)
}

function home() {
  stopThreatClock()
  stopCinema()
  closeMini()
  clearChatTimers()
  setPhoneTime('02:17')
  $('phone')?.classList.remove('phone-storm')
  opening++
  clearTimeout(delay)
  document.body.classList.remove('scanning', 'has-ending-cg')
  clearTimeout(tipTimer)
  sound.resetNight1Audio()
  sound.tension(0)
  view('cover')
  currentChapter?.stop?.()
  currentChapter = null
  chapterModule = null
  $('notes').onclick = null
  world?.clear()
}

function select(n) {
  opening++
  const [title, openingLine, name, place, firstMsg, action] = nights[n - 1]
  const pool = n === 2
  document.body.dataset.chapter = n
  document.title = title + ' · ' + label(n) + '｜夜城异闻录'
  document.querySelector('#art img').src = background(n) + '.webp'
  document.body.classList.toggle('later', n >= 3)
  document.body.style.setProperty(
    '--scene',
    `url("${new URL(background(n) + '.webp', document.baseURI).href}")`,
  )
  document.querySelector('.chapter').innerHTML =
    '<b></b>' + label(n) + '<span></span>CHAPTER 0' + n
  const ink = document.querySelector('h1 img')
  ink.src = n > 2 ? 'name' + n + '.webp' : pool ? 'swimtitle.webp' : 'title.webp'
  ink.alt = title
  document.querySelector('.sub').textContent = openingLine
  document.querySelector('#invitation img').src = n > 2 ? 'face' + n + '.webp' : 'zhou.webp'
  document.querySelector('#invitation img').alt = name
  document.querySelector('#invitation .sender').innerHTML = name + ' <em>' + place + '</em>'
  document.querySelector('#invitation .first').textContent = firstMsg
  document.querySelector('#invitation .open').firstChild.textContent = action + ' '
  for (const el of document.querySelectorAll('#chapters button'))
    el.setAttribute('aria-pressed', Number(el.dataset.select) === n)
  document
    .querySelector('#chapters [aria-pressed=true]')
    .scrollIntoView({ block: 'nearest', inline: 'center' })
  sound.environment(pool ? 'pool' : 'rain')
  if (location.hash !== '#night' + n) history.replaceState(null, '', '#night' + n)
}
const fromHash = () => Number(location.hash.match(/^#night([1-8])$/)?.[1] || 1)
$('chapters').innerHTML = nights
  .map(
    ([name], i) =>
      '<button data-select="' + (i + 1) + '">' + label(i + 1) + '<strong>' + name + '</strong></button>',
  )
  .join('')
for (const el of document.querySelectorAll('#chapters button'))
  el.onclick = () => select(Number(el.dataset.select))
select(fromHash())
addEventListener('hashchange', () => {
  if (document.body.dataset.view !== 'cover') home()
  select(fromHash())
})
$('start').onclick = start
$('invitation').onclick = start
$('task').onclick = () => {
  sound.play('click')
  if (document.body.classList.contains('diving')) {
    $('tips').textContent = '用 WASD / 摇杆游向目标，红光扫过时屏息静止，安全时按空格换气。'
    return
  }
  const ch = Number(document.body.dataset.chapter)
  if (ch === 1) {
    $('tips').textContent = '用 WASD / 摇杆在 704 里走近亮绿框的地方，点击或按 E 查看。'
    return
  }
  if (ch === 2) {
    $('tips').textContent = '用 WASD / 摇杆沿泳池边走动排查，靠近绿框点击或按 E 查看。'
    return
  }
  world.walk(currentChapter.target())
}
$('mobile').onclick = () =>
  chat(
    [],
    [
      ['查看手记', () => currentChapter?.notes?.()],
      ['收起手机', () => room()],
    ],
    { immediateChoices: true },
  )
$('home').onclick = () => $('confirm').showModal()
$('confirm').onclose = () => {
  if ($('confirm').returnValue === 'exit') home()
}
addEventListener('keydown', (e) => {
  if (document.body.dataset.view !== 'cinema' || document.querySelector('dialog[open]')) return
  const logEl = $('vnLog')
  if (logEl && !logEl.hidden) {
    if (e.key === 'Escape') logEl.hidden = true
    return
  }
  if (e.key === 'Enter' || e.key === ' ') {
    if ($('vnCard').classList.contains('open') || $('vnChoices').childElementCount) return
    e.preventDefault()
    if (!$('vnImpact')?.hidden) $('vnImpact').click()
    else $('vnBox').click()
  }
})
