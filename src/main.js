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
  if (enabled) sound.start()
  sound.mute(!enabled)
  tool('audio', enabled ? 'volume-2' : 'volume-x', enabled ? '静音' : '开启声音')
}
$('audio').onclick = () => {
  audioDecided = true
  toggleSound(!audioEnabled)
}
document.addEventListener('visibilitychange', () => sound.mute(document.hidden || !audioEnabled))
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
  miniCleanup = null,
  chatTimers = [],
  chapterModule,
  opening = 0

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
    stage.classList.remove('has-video', 'peek-video')
  }
  const peekEl = $('vnPeek')
  if (peekEl) {
    peekEl.onclick = null
    peekEl.textContent = '纯享画面'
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
  document.querySelectorAll('.dist').forEach((el) => (el.textContent = txt))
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
  const token = /\{(name|me|who|clue|warn|code):([^}]+)\}/g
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
      document.body.style.setProperty('--ending-cg', 'url(' + src + ')')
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
  av.src = finalSide === 'me' ? '/linche.jpg' : '/avatar.webp'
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
    row.append(av, line)
    $('messages').append(row)
    scrollMessagesBottom()
    const holdMs = item.recallMs || 4200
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

function playCinema({ tag, title, subtitle, steps, actions, onDone, portrait }) {
  stopCinema()
  view('cinema')
  const queue = steps.map((s) => ({ ...s }))
  let index = 0
  let typing = false
  let completeType = null
  let currentBg = ''
  let currentVideo = ''
  const stage = $('vnStage')
  const bgEl = $('vnBg')
  const videoEl = $('vnVideo')
  const peekEl = $('vnPeek')
  const insertEl = $('vnInsert')
  const fxEl = $('vnFx')
  const boxEl = $('vnBox')
  const portraitEl = $('vnPortrait')
  const speakerEl = $('vnSpeaker')
  const sceneTagEl = $('vnSceneTag')
  const lineEl = $('vnLine')
  const nextEl = $('vnNext')
  const choicesEl = $('vnChoices')
  const cardEl = $('vnCard')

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
  stage.classList.remove('has-video', 'peek-video')
  cardEl.classList.remove('open')
  if (peekEl) {
    peekEl.textContent = '纯享画面'
    peekEl.onclick = (e) => {
      e.stopPropagation()
      const hiding = stage.classList.toggle('peek-video')
      peekEl.textContent = hiding ? '显示字幕' : '纯享画面'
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
    if (onDone) {
      stopCinema()
      return onDone()
    }
    boxEl.hidden = true
    choicesEl.replaceChildren()
    if (insertEl) {
      insertEl.hidden = true
      insertEl.replaceChildren()
    }
    stage.classList.remove('has-video', 'peek-video')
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
        stopCinema()
        fn()
      }
      bar.append(btn)
    })
    cardEl.classList.add('open')
  }

  function showChoices(list) {
    choicesEl.replaceChildren()
    nextEl.hidden = true
    for (const item of list) {
      const btn = document.createElement('button')
      btn.textContent = item.label
      btn.onclick = (e) => {
        e.stopPropagation()
        sound.play('click')
        choicesEl.replaceChildren()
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
  }

  function showInteract(act) {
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
      index++
      renderStep()
    }
    choicesEl.append(btn)
  }

  function renderStep() {
    clearTimeout(typeTimer)
    typeTimer = null
    if (index >= queue.length) return showCard()
    const step = queue[index]
    if (step.bg && step.bg !== currentBg) {
      currentBg = step.bg
      bgEl.src = '/' + step.bg.replace(/^\/+/, '')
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
        insertEl.innerHTML = `${step.insert.img ? `<img src="/${step.insert.img.replace(/^\/+/, '')}" alt="" />` : ''}<div class="vn-ins-body"><em>${step.insert.tag || ''}</em><strong>${step.insert.title || ''}</strong><p>${step.insert.body || ''}</p></div>`
        insertEl.hidden = false
      } else {
        insertEl.hidden = true
        insertEl.replaceChildren()
      }
    }
    if (step.video) {
      if (videoEl && step.video !== currentVideo) {
        currentVideo = step.video
        videoEl.src = '/' + step.video.replace(/^\/+/, '')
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
    if (step.shake) {
      stage.classList.remove('shake')
      void stage.offsetWidth
      stage.classList.add('shake')
    }
    if (step.sfx) sound.play(step.sfx)
    if (step.voice) sound.speak(step.voice)
    else if (!step.keepVoice) sound.stopVoice()
    if (typeof step.tension === 'number') sound.tension(step.tension)
    speakerEl.replaceChildren()
    if (step.who) {
      speakerEl.append(document.createTextNode(step.who))
      if (step.role === 'me' && !step.text.includes('「')) {
        const badge = document.createElement('span')
        badge.className = 'vn-os-badge'
        badge.textContent = '内心'
        speakerEl.append(badge)
      }
    }
    if (step.role) speakerEl.dataset.role = step.role
    else delete speakerEl.dataset.role
    if (step.portrait) {
      portraitEl.src = '/' + step.portrait.replace(/^\/+/, '')
      portraitEl.dataset.role = step.role || 'name'
      portraitEl.hidden = false
    } else if (step.role === 'me') {
      portraitEl.src = '/linche.jpg'
      portraitEl.dataset.role = 'me'
      portraitEl.hidden = false
    } else if (step.role === 'name') {
      portraitEl.src = portrait ? '/' + portrait.replace(/^\/+/, '') : '/n1r-afterglow.jpg'
      portraitEl.dataset.role = 'name'
      portraitEl.hidden = false
    } else {
      portraitEl.hidden = true
    }
    sceneTagEl.textContent =
      (step.scene ? step.scene + '　·　' : '') + (index + 1) + ' / ' + queue.length
    choicesEl.replaceChildren()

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
      else nextEl.hidden = false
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
      const pause = '。！？…—'.includes(ch) ? 68 : '，、：'.includes(ch) ? 40 : 18
      typeTimer = setTimeout(tick, pause)
    }
    tick()
  }

  function advance() {
    if (document.querySelector('dialog[open]')) return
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
    if (e.target.closest('#vnChoices, #vnCard, #vnPeek, button')) return
    if (stage.classList.contains('peek-video')) {
      stage.classList.remove('peek-video')
      if (peekEl) peekEl.textContent = '纯享画面'
      return
    }
    advance()
  }
  boxEl.onclick = (e) => {
    e.stopPropagation()
    advance()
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
  document.body.style.setProperty('--scene', 'url(' + background(n) + '.webp)')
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
  if (e.key === 'Enter' || e.key === ' ') {
    if ($('vnCard').classList.contains('open') || $('vnChoices').childElementCount) return
    e.preventDefault()
    $('vnBox').click()
  }
})
