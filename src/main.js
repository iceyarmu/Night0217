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
import { nightSwim } from './swim.js'
import { loadNight, mountNight } from './controller.js'
import { nights, label, background } from './chapters.js'
import { sound } from './sound.js'
import { explore } from './explore.js'
import { frostedWindow } from './window.js'
import { runPhotoAlign } from './minigames/photoAlign.js'
import { runCrackedPhone } from './minigames/crackedPhone.js'
import { runPeepholeDuel } from './minigames/peepholeDuel.js'
import { runDarkDoorHold } from './minigames/darkDoorHold.js'
import { runPhotoboothSnap } from './minigames/photoboothSnap.js'
import { runRoomDuel } from './minigames/roomDuel.js'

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
function tool(id, icon, label) {
  const button = $(id)
  button.setAttribute('aria-label', label)
  button.title = label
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
    // Clip the moving streaks to the panes of the title illustration.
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
  state,
  delay,
  tipTimer,
  lastMeter,
  currentChapter,
  crisisTimer,
  typeTimer,
  n1MiniTimer,
  n1MiniCleanup = null,
  prevScanMeters = null,
  chatTimers = [],
  lastPing = 0
function clearChatTimers() {
  chatTimers.forEach((t) => clearTimeout(t))
  chatTimers = []
}
function closeNight1Mini() {
  clearInterval(n1MiniTimer)
  n1MiniTimer = null
  if (n1MiniCleanup) {
    const fn = n1MiniCleanup
    n1MiniCleanup = null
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
  if (!state) return
  state.clockTime = timeStr
  state.clockLabel = labelText
  state.clockUrgent = urgent
  renderThreatClock()
}
function renderThreatClock() {
  const el = $('n1Threat')
  const clk = $('n1ThreatClock')
  const lbl = $('n1ClockLabel')
  if (!el || !clk) return
  const active =
    !currentChapter &&
    state &&
    (state.stage === 'locate' || state.stage === 'door') &&
    document.body.dataset.view === 'room'
  el.hidden = !active
  if (!active) return
  clk.textContent = state.clockTime || '02:20'
  if (lbl) lbl.textContent = state.clockLabel || '凌晨时间 · 距 02:30 死限'
  el.classList.toggle('urgent', Boolean(state.clockUrgent))
}
function stopCrisis() {
  clearInterval(crisisTimer)
  crisisTimer = null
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
function night1Target() {
  if (!state || state.stage === 'window') return ['用 WASD / 摇杆走到落地窗前查看', 'window']
  if (state.stage === 'locate') {
    if (!state.opened) return ['循着蓝牙信号 XC-704 亲自搜寻卧室', 'closet']
    if (!state.unlockedPhone) {
      return ['搜查卧室拼出 4 位密码（B3 柜末两位 ＋ 房号末两位）', null]
    }
  }
  return ['走到入户门前，透过猫眼对峙许川', 'door']
}
function updateScanner(meters) {
  const box = $('scanner')
  const bar = $('scanBar')
  const val = $('scanVal')
  if (!box || !bar || !val) return
  const strength = Math.max(8, Math.min(99, Math.round((1 - (meters - 1.55) / 5.6) * 100)))
  bar.style.width = strength + '%'
  const hot = strength >= 78
  box.classList.toggle('hot', hot)
  let trend = ''
  if (prevScanMeters !== null && Math.abs(meters - prevScanMeters) > 0.03) {
    trend = meters < prevScanMeters ? ' ↗ 靠近中' : ' ↘ 偏离了'
  }
  prevScanMeters = meters
  val.textContent =
    (strength >= 84
      ? '📶 强信号锁定！就在身旁'
      : (hot ? '信号逼近' : strength >= 45 ? '中信号' : '弱信号') + ' · ' + strength + '%' + trend)
  const now = performance.now()
  const interval = strength >= 84 ? 320 : hot ? 600 : 1250
  if (strength >= 48 && now - lastPing > interval) {
    lastPing = now
    sound.play('click')
  }
}
function view(screen) {
  document.body.dataset.view = screen
  if (screen !== 'ending') document.body.classList.remove('has-ending-cg')
  if (currentChapter) {
    document.body.classList.remove('scanning')
    stopThreatClock()
    world.mode(screen === 'room', currentChapter.target())
    return
  }
  const [labelText, spotId] = night1Target()
  $('objective').textContent = labelText
  const tracking = state?.stage === 'locate' && !state.opened
  document.body.classList.toggle('scanning', screen === 'room' && tracking)
  renderThreatClock()
  world?.mode(screen === 'room', tracking ? null : spotId, tracking)
}
function progress(stage) {
  state.stage = stage
  $('objective').textContent = night1Target()[0]
  sound.tension({ window: 0.17, locate: 0.48, door: 0.84 }[stage])
  if (stage === 'locate') setStoryClock('02:20', '卧室深处传来震动 · 距 02:30 死限', false)
  else if (stage === 'door') setStoryClock('02:28', '许川已站在 704 门外！', true)
  else renderThreatClock()
}
function distance(meters) {
  if (typeof meters === 'number' && !currentChapter && state?.stage === 'locate' && !state.opened) {
    updateScanner(meters)
  }
  const label = typeof meters === 'string' ? meters : Math.max(0.1, meters).toFixed(1) + ' m'
  if (label === lastMeter) return
  lastMeter = label
  document.querySelectorAll('.dist').forEach((el) => (el.textContent = label))
}
function room(hint) {
  sound.stopVoice()
  if (chapterModule) {
    const id = currentChapter.target()
    $('objective').textContent =
      currentChapter.objective?.() || '调查' + (chapterModule.area.spots[id]?.name || '现场')
  }
  view('room')
  clearTimeout(tipTimer)
  $('tips').textContent = hint || ''
  if (hint) tipTimer = setTimeout(() => ($('tips').textContent = ''), 4300)
}
function buttons(container, choices) {
  container.replaceChildren()
  for (const [label, action] of choices) {
    const button = document.createElement('button')
    button.textContent = label
    button.setAttribute('aria-label', label)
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
    still.alt = photo === true ? '许川背对我站在这间公寓的窗前' : title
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
function inspect(tag, title, lines, choices = [['继续调查', () => room()]], photo = false) {
  panel('read', tag, title, lines, choices, photo)
}

function playVoiceBubble(pill, voiceId) {
  document.querySelectorAll('.voice-pill.playing').forEach((el) => el.classList.remove('playing'))
  pill.classList.add('playing')
  sound.speak(voiceId)
  clearInterval(pill._vt)
  pill._vt = setInterval(() => {
    if (!sound.isSpeaking?.()) {
      clearInterval(pill._vt)
      pill.classList.remove('playing')
    }
  }, 220)
}
function setPhoneTime(t) {
  const el = $('phoneTime')
  if (el) el.textContent = t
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
    $('messages').scrollTop = $('messages').scrollHeight
    return
  }
  if (finalSide === 'os') {
    const os = document.createElement('div')
    os.className = 'chat-os'
    os.innerHTML = '<em>林澈 · 内心OS</em>'
    os.append(document.createTextNode(text))
    if (isObj && item.voice) sound.speak(item.voice)
    $('messages').append(os)
    $('messages').scrollTop = $('messages').scrollHeight
    return
  }
  const row = document.createElement('div')
  row.className = 'msg-row' + (finalSide ? ' ' + finalSide : '')
  const av = new Image()
  av.className = 'msg-av'
  av.src = finalSide === 'me' ? '/linche.jpg' : '/avatar.webp'
  av.alt = finalSide === 'me' ? '林澈' : '许川'
  const line = document.createElement('div')
  line.className = 'bubble ' + finalSide
  if (text === 'photo' || (isObj && item.photo)) {
    const img = new Image()
    img.className = 'chat-sent-photo'
    img.src = isObj && item.photo ? item.photo : 'night.webp'
    img.alt = (isObj && item.alt) || '许川的背影，照片里的窗帘和我家一样'
    img.width = 300
    img.height = 200
    img.style.height = 'auto'
    img.onload = () => {
      $('messages').scrollTop = $('messages').scrollHeight
    }
    line.append(img)
    if (isObj && item.caption) {
      const cap = document.createElement('span')
      cap.className = 'chat-photo-cap'
      cap.textContent = item.caption
      line.append(cap)
    }
  } else if (isObj && item.voice && sound.hasVoice?.(item.voice)) {
    line.classList.add('voice-bubble')
    const pill = document.createElement('button')
    pill.type = 'button'
    pill.className = 'voice-pill'
    pill.innerHTML =
      '<span class="voice-bars"><i></i><i></i><i></i><i></i></span><strong>语音消息 ' +
      (item.dur || '4"') +
      '</strong><span>点击重听</span>'
    pill.onclick = () => playVoiceBubble(pill, item.voice)
    const trans = document.createElement('div')
    trans.className = 'voice-transcript'
    trans.textContent = text
    line.append(pill, trans)
    playVoiceBubble(pill, item.voice)
  } else line.textContent = text
  if (isObj && item.recall) {
    line.textContent = text
    row.append(av, line)
    $('messages').append(row)
    $('messages').scrollTop = $('messages').scrollHeight
    const t = setTimeout(() => {
      if (!row.isConnected) return
      sound.play('click')
      row.className = 'stamp recalled-msg'
      row.replaceChildren(document.createTextNode('许川撤回了一条消息'))
    }, item.recallMs || 1450)
    chatTimers.push(t)
    return
  }
  row.append(av, line)
  $('messages').append(row)
  $('messages').scrollTop = $('messages').scrollHeight
}
function chat(lines, choices) {
  view('chat')
  $('replies').replaceChildren()
  let index = 0
  function receive() {
    if (index < lines.length) {
      const nextItem = lines[index++]
      message(nextItem)
      if (!(nextItem && typeof nextItem === 'object' && (nextItem.side === 'os' || nextItem.side === 'timeskip' || nextItem.side === 'stamp')))
        sound.play('notify')
      const waitMs =
        index === lines.length
          ? 340
          : nextItem && typeof nextItem === 'object' && nextItem.recall
            ? (nextItem.recallMs || 1450) + 520
            : nextItem && typeof nextItem === 'object' && nextItem.side === 'timeskip'
              ? 1150
              : nextItem && typeof nextItem === 'object' && nextItem.side === 'os'
                ? 1050
                : nextItem && typeof nextItem === 'object' && nextItem.voice
                  ? 1250
                  : 880
      delay = setTimeout(receive, waitMs)
      return
    }
    if (typeof choices === 'function') choices($('replies'))
    else buttons($('replies'), choices)
    $('messages').scrollTop = $('messages').scrollHeight
  }
  receive()
}
function photoReplyPicker(container, items) {
  container.replaceChildren()
  const wrap = document.createElement('div')
  wrap.className = 'chat-photo-wrap'
  const head = document.createElement('div')
  head.className = 'chat-photo-head'
  head.textContent = '📷 相机胶卷 · 挑一张发给许川'
  const grid = document.createElement('div')
  grid.className = 'chat-photo-grid'
  for (const item of items) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'chat-photo-btn'
    btn.innerHTML =
      `<img src="${item.src}" alt="${item.title}" />` +
      `<strong>${item.title}</strong><span>${item.sub}</span>`
    btn.onclick = () => {
      message({ photo: item.src, alt: item.title, caption: item.caption }, 'me')
      sound.play('send')
      container.replaceChildren()
      delay = setTimeout(item.onPick, 460)
    }
    grid.append(btn)
  }
  wrap.append(head, grid)
  container.append(wrap)
}
function respond(label, action) {
  return [
    label,
    () => {
      message(label, 'me')
      sound.play('send')
      $('replies').replaceChildren()
      delay = setTimeout(action, 410)
    },
  ]
}

let chapterModule,
  opening = 0
async function start() {
  const request = ++opening
  const n = Number(document.body.dataset.chapter)
  const second = document.body.dataset.chapter === '2'
  sound.environment(second ? 'pool' : 'rain')
  if (!audioDecided) toggleSound(true)
  if (!world) world = explore(visit, distance)
  if (n >= 3) {
    try {
      const next = await loadNight(n)
      if (request !== opening) return
      chapterModule = next
      function finish(index, replay) {
        record('ending' + n + index)
        const [title, ...lines] = next.endings[index]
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
      currentChapter = mountNight(next, { world, room, panel, inspect, finish, record, found })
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
  stopCrisis()
  stopThreatClock()
  stopCinema()
  closeNight1Mini()
  clearChatTimers()
  state = {
    stage: 'window',
    inspectedPhoto: false,
    watchedTape: false,
    capturedTape: false,
    usedGolden: false,
    perfectHold: false,
    clockTime: '02:17',
    clockLabel: '凌晨时间 · 距 02:30 死限',
    clockUrgent: false,
    lockScratchHeard: false,
    photo: false,
    card: false,
    box: false,
    doorScratched: false,
    opened: false,
    unlockedPhone: false,
    flirt: false,
    sentPhoto: '',
    warmth: 0,
    heartScore: 1,
    letHimIn: false,
    doorIntro: false,
    patience: 3,
    confrontRound: 0,
  }
  prevScanMeters = null
  $('notes').onclick = night1Notes
  $('messages').replaceChildren()
  distance('380 m')
  progress('window')
  playCinema({
    portrait: 'n1-umbrella.jpg',
    steps: [
      {
        bg: 'linche.jpg',
        cam: 'zoom-out',
        tension: 0.04,
        scene: '第 1 晚 · 兰庭公寓 704',
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_1',
        text: '我叫{me:林澈}，25 岁自由摄影师。刚搬进这间性价比高得离谱的{code:兰庭公寓 704}，窗外正好能拍到整片夜城雨景。',
      },
      {
        bg: 'n1-locksmith.jpg',
        cam: 'closeup',
        tension: 0.04,
        scene: '第 1 晚下午 · 704 玄关换锁',
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_2',
        text: '听说前租客走得挺急，屋里还留了几箱杂物。一个人住留个心眼——搬进来第一件事，我先请锁匠换了全新的{clue:黄铜防盗锁芯}，顺手把挂着「建国五金 · 新换锁芯」塑料牌的新钥匙揣进兜里。',
        interact: {
          label: '🔑 拧动新钥匙，试锁 704 全新黄铜锁芯',
          sfx: 'unlock',
        },
      },
      {
        bg: 'n1-movein.jpg',
        video: 'video/n1-v1-movein.mp4',
        tension: 0.06,
        scene: '第 1 晚傍晚 · 公寓一楼门口瓢泼大雨',
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_2b',
        text: '傍晚抱着最后一箱沉甸甸的相机镜头跑回兰庭公寓一楼门口，雨越下越大——被雨水浸透的纸箱底偏偏在这时咯吱裂开！',
      },
      {
        bg: 'n1-umbrella.jpg',
        cam: 'zoom-in',
        sfx: 'heartbeat',
        tension: 0.08,
        scene: '第 1 晚傍晚 · 一楼大堂共撑黑伞',
        who: '许川',
        role: 'name',
        portrait: 'n1-umbrella.jpg',
        text: '一把宽大的黑伞稳稳倾了过来，一只骨节分明的大手干脆利落地托住箱底。穿黑风衣、锁骨挂着细银链的高个男人偏头冲我笑：「小心，镜头摔碎了够你心疼的。先进大堂避雨，我搭把手。」',
        choices: [
          {
            label: '「谢了！你怎么连纸箱里装的是镜头都猜到了？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-umbrella.jpg',
                sfx: 'heartbeat',
                text: '他目光轻轻扫过我胸前挂着的复古旁轴相机，眼里染上笑意：「脖子挂着家伙，抱箱子又跟护命似的——林摄影师，刚搬进这栋楼？」',
              },
            ],
          },
          {
            label: '「不好意思害你肩膀全湿了……改天请你喝杯热咖啡吧。」',
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-umbrella.jpg',
                sfx: 'heartbeat',
                text: '他往我这边又倾了半寸伞面，笑得松弛又勾人：「热咖啡先记账上。刚好我也住附近，顺手的事。」',
              },
            ],
          },
        ],
      },
      {
        bg: 'n1-umbrella.jpg',
        cam: 'closeup',
        tension: 0.06,
        scene: '第 1 晚 · 一楼电梯厅',
        who: '林澈',
        role: 'me',
        text: '他帮我把沉箱稳稳放进一楼电梯厅，没多问我住几楼。我道谢时口袋一斜，崭新的黄铜钥匙哐当掉在大理石地上——他弯腰替我捡起，指腹在挂着的{clue:「建国五金 · 新换锁芯」}牌子上极轻地顿了半秒，快得像是错觉。',
      },
      {
        bg: 'n1-umbrella.jpg',
        cam: 'zoom-out',
        sfx: 'notify',
        scene: '第 1 晚 · 留下联络',
        who: '许川',
        role: 'name',
        portrait: 'n1-umbrella.jpg',
        text: '再抬眼时，他把新钥匙放回我掌心，眼里只剩散漫温柔的笑意：「我叫{name:许川}，刚才顺手在附近的人里刷到你了。明天傍晚有空的话，街角喝杯热美式再去逛逛复古拍贴机——赔我一顿谢礼？」',
      },
    ],
    onDone: openFirstChat,
  })
}

function openFirstChat() {
  sound.play('phone')
  setPhoneTime('23:42')
  distance('380 m')
  $('phone')?.classList.remove('phone-storm')
  $('messages').replaceChildren()
  message('第 1 晚  23:42  ·  许川（附近的人）', 'stamp')

  function dateConfirm(reactionLine) {
    chat(
      [
        reactionLine,
        '那明天晚上七点半，先去巷口那家雨窗咖啡馆喝热美式，再去楼下拐角新开的复古拍贴机拍合照？',
      ],
      [
        respond('一言为定。明晚七点半见，敢放鸽子我就把你挂避雷贴。', () => {
          state.warmth++
          state.heartScore += 1
          chat(['绝不放鸽子。早点睡，林摄影师。'], [
            ['☕ 赴约：第 2 晚 19:30 · 雨后街角咖啡馆 →', () => startCafeDate(false)],
          ])
        }),
        respond('行啊，那你明晚可别像头像里那样只肯露背影。明天见。', () => {
          chat(['放心，明天让你拍个够。晚安，小狗。'], [
            ['☕ 赴约：第 2 晚 19:30 · 雨后街角咖啡馆 →', () => startCafeDate(false)],
          ])
        }),
      ],
    )
  }

  function askSamplePhoto(replyLine) {
    chat([replyLine], (container) => {
      photoReplyPicker(container, [
        {
          src: '/city.webp',
          title: '《暴雨霓虹街角》',
          sub: '摄影样片 · 冷蓝暗红构图',
          caption: '📷 摄影样片 · 雨夜街角',
          onPick: () => {
            state.sentPhoto = 'city'
            state.heartScore += 1
            dateConfirm('光影抓得真绝，冷蓝里压着一抹暗红——林摄影师确实很有眼光。')
          },
        },
        {
          src: '/linche.jpg',
          title: '《白衬衫夜拍自拍》',
          sub: '搬家留念 · 有点犯规的直球',
          caption: '📷 刚收拾完新家 · 白衬衫自拍',
          onPick: () => {
            state.sentPhoto = 'selfie'
            state.flirt = true
            state.warmth++
            state.heartScore += 2
            dateConfirm('……犯规啊林澈。刚搬完家就发这张白衬衫自拍，明晚坐我对面喝咖啡我怕忍不住先盯你十分钟。')
          },
        },
      ])
    })
  }

  chat(
    ['刚收拾完行李？在一楼大堂帮完忙回来顺手翻你主页——原来真是自由摄影师，穿白衬衫那张拍得比大堂灯下还好看。'],
    [
      respond('你头像倒只放张黑 T 背影，要不是傍晚在大堂见过面，真以为你是神秘网友。', () => {
        state.warmth++
        askSamplePhoto('我平时不太上镜。倒是挺好奇林摄影师的手艺——从相册里挑一张发我鉴赏鉴赏？')
      }),
      respond('今天真多亏你在一楼帮我托住纸箱，不然我那颗定焦头就报废了。', () => {
        askSamplePhoto('口头感谢可不够。先从相册里挑一张你最得意的照片发我预支点利息？')
      }),
    ],
  )
}

function startCafeDate(replayMode = false) {
  closeNight1Mini()
  sound.tension(0.05)
  playCinema({
    portrait: 'n1-cafe-rain.jpg',
    steps: [
      {
        bg: 'n1-cafe-rain.jpg',
        cam: 'zoom-out',
        tension: 0.05,
        scene: '第 2 晚 19:30 · 雨后街角咖啡馆',
        who: '林澈',
        role: 'me',
        text: '第二天傍晚绵绵细雨未停。暖黄吊灯垂在靠窗木桌上方，两杯热美式冒着白气，窗外是流淌着蓝红霓虹的雨街。',
      },
      {
        bg: 'n1-cafe-rain.jpg',
        cam: 'zoom-in',
        sfx: 'heartbeat',
        who: '许川',
        role: 'name',
        portrait: 'n1-cafe-rain.jpg',
        text: '他单肘撑在桌沿，端起黑瓷杯望过来，视线落在桌边那台复古相机上：「你主页的片子大多是凌晨的雨街和空楼——怎么不爱拍人？」',
        choices: [
          {
            label: '「拍空城比较省心。不过昨天大堂有人帮托箱子，好像也没那么冷清了。」',
            onPick: () => {
              state.heartScore += 2
            },
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-cafe-rain.jpg',
                sfx: 'heartbeat',
                text: '他听得眉眼一弯，低声笑出气音：「嘴挺甜啊林摄影师。那今晚我破个例，给你当回免费模特？」',
              },
            ],
          },
          {
            label: '「别光问我——你风衣里藏着锋芒，可不像普通朝九晚五的上班族。」',
            onPick: () => {
              state.heartScore += 1
            },
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-cafe-rain.jpg',
                text: '他指腹摩挲着杯壁，眼底闪过一丝真实的倦意与克制：「跑外勤的，居无定所。干我们这行的，手机里连张正经合照都不敢留。」',
              },
            ],
          },
        ],
      },
      {
        bg: 'n1-cafe-rain.jpg',
        cam: 'closeup',
        who: '许川',
        role: 'name',
        portrait: 'n1-cafe-rain.jpg',
        text: '「可昨天在大堂看你护着相机那副较真劲儿……忽然觉得，跟你留一张合照，好像也不赖。」',
      },
      {
        bg: 'n1-cafe-rain.jpg',
        cam: 'pulse',
        sfx: 'step',
        tension: 0.14,
        scene: '第 2 晚 20:15 · 窗外掠过的黑影',
        who: '林澈',
        role: 'me',
        text: '话音刚落，窗外雨幕里一辆全黑重机车忽然放慢速度贴窗滑过。我敏锐地察觉到——许川整侧肩背瞬间绷得像拉满的弓，不动声色往窗边挪了半寸，正好替我挡住了外面的视线。',
      },
      {
        bg: 'n1-cafe-rain.jpg',
        cam: 'zoom-out',
        tension: 0.08,
        who: '许川',
        role: 'name',
        portrait: 'n1-cafe-rain.jpg',
        text: '机车驶远后他很快松弛下来，像随意闲聊般开口：「对了，兰庭公寓朝西那排落地窗，夏天晚上是不是挺闷挺晒的？」',
        choices: [
          {
            label: '「嗯？你怎么知道兰庭朝西落地窗晒？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-cafe-rain.jpg',
                text: '他神色自然地笑笑，顺手替我拎起桌边相机带：「以前陪朋友去看过那栋楼的样板间。走吧，再磨蹭楼下复古拍贴机该打烊了。」',
              },
            ],
          },
          {
            label: '「昨晚才刚搬进去，还没来得及感受呢。」',
            branch: [
              {
                who: '许川',
                role: 'name',
                portrait: 'n1-cafe-rain.jpg',
                text: '他眼里微光一闪，替我拉开木椅：「那就趁雨小了，先去把欠你的拍贴机合照兑现了。」',
              },
            ],
          },
        ],
      },
    ],
    onDone: () => (replayMode ? ending(1, true) : startPhotoboothDate(false)),
  })
}

function startPhotoboothDate(replayMode = false) {
  closeNight1Mini()
  sound.tension(0.06)
  playCinema({
    portrait: 'n1-photobooth.jpg',
    steps: [
      {
        bg: 'n1-photobooth.jpg',
        cam: 'zoom-in',
        sfx: 'heartbeat',
        tension: 0.08,
        scene: '第 2 晚 22:00 · 复古拍贴机幕帘内',
        who: '林澈',
        role: 'me',
        text: '第二天晚上细雨未停。钻进街角那台暖红光晕的复古拍贴机，拉上厚重的黑丝绒帘，狭小长凳上我们肩头紧挨着肩头。',
      },
      {
        bg: 'n1-photobooth.jpg',
        cam: 'closeup',
        who: '许川',
        role: 'name',
        portrait: 'n1-photobooth.jpg',
        text: '他随意把一只手臂搭在我身后的椅背上，身上清冽的冷杉味混着雨气贴得很近，唇角带笑：「不是说要检验我上不上镜？拿你的相机抓拍试试，林摄影师。」',
      },
    ],
    onDone: () => {
      n1MiniCleanup = runPhotoboothSnap({
        overlay: $('miniOverlay'),
        sound,
        onComplete: ({ heartScore }) => {
          state.heartScore = (state.heartScore || 1) + heartScore
          closeNight1Mini()
          if (replayMode) {
            ending(1, true)
            return
          }
          playCinema({
            portrait: 'n1-photobooth.jpg',
            steps: [
              {
                bg: 'n1-photobooth.jpg',
                cam: 'zoom-out',
                tension: 0.06,
                scene: '第 2 晚 22:40 · 兰庭公寓楼下雨檐',
                who: '许川',
                role: 'name',
                portrait: 'n1-photobooth.jpg',
                sfx: 'heartbeat',
                text: '一路聊着走回兰庭楼下。临分开前，他抬手极轻地替我拂掉额前沾到的一滴雨珠，指腹温热：「今晚玩得很开心。快上去冲个热水澡，别着凉。」',
              },
              {
                bg: 'n1-pb-3.jpg',
                cam: 'closeup',
                tension: 0.16,
                scene: '第 2 晚深夜 01:55 · 704 书桌修图',
                who: '林澈',
                role: 'me',
                text: '洗完澡回到书桌前，嘴角还压不住笑意。可翻看最后一张抓拍时我忽然微微一愣——他侧身伸进风衣内袋那瞬间，内衬里似乎反出一角冷蓝手机屏和银色钥匙的微光。',
              },
              {
                bg: 'linche.jpg',
                cam: 'pulse',
                sfx: 'thunder',
                tension: 0.24,
                scene: '第 2 晚深夜 02:17 · 暴雨骤起',
                who: '林澈',
                role: 'me',
                text: '还没来得及细看，窗外骤然劈下一道惊雷！床头手机疯狂震了起来——时间正好停在凌晨 {code:02:17}……',
              },
            ],
            onDone: () => midnightStormChat(),
          })
        },
      })
    },
  })
}

function midnightStormChat() {
  const phoneEl = $('phone')
  sound.play('thunder')
  sound.play('phone')
  sound.tension(0.28)
  setPhoneTime('02:17')
  distance('附近')
  $('messages').replaceChildren()
  if (phoneEl) {
    phoneEl.classList.remove('phone-storm')
    void phoneEl.offsetWidth
    phoneEl.classList.add('phone-storm')
  }
  chat(
    [
      { side: 'timeskip', text: '⚡ 暴雨骤起 · 第 2 晚深夜 02:17' },
      {
        side: 'os',
        text: '刚冲完澡，手机突然狂震——才在楼下分开三个小时，他怎么凌晨两点发消息来了？',
      },
      { text: '外面雨下疯了，刚折回你这片避雨。睡了吗，还是一个人在家？', voice: 'n1_chat_1', dur: '4"' },
    ],
    [
      respond('刚冲完澡还没睡。这么晚特意折回我楼下，许大帅哥挺巧啊？', () => {
        state.flirt = true
        invitation()
      }),
      respond('才在楼下分开三个小时，凌晨两点问我是不是一个人，挺心急啊？', invitation),
    ],
  )
}

function invitation() {
  chat(
    [
      state.flirt
        ? state.sentPhoto === 'selfie'
          ? '刚翻拍贴机那三张和你昨晚的白衬衫自拍越看越睡不着——真敢放我上去？那我现在就过马路。'
          : '刚翻拍贴机那三张越看越睡不着——真敢放我上去？那我现在就过马路。'
        : '今晚拍贴机那几张太勾人，淋了雨睡不着嘛。',
      {
        text: '对了，704 朝西那排落地窗遮光不好，窗帘拉严实点——对面红霓虹晃眼。',
        recall: true,
        recallMs: 1550,
      },
      {
        text: '对了，兰庭公寓朝西那排落地窗遮光不好，晚上窗帘拉严实点——对面楼那道红霓虹一闪一闪的，晃得人睡不着。',
        voice: 'n1_chat_2',
        dur: '7"',
      },
      {
        side: 'os',
        text: '后背瞬间发凉……这两天他只在兰庭一楼大堂送过我，我连自己住几楼几号都没告诉过他！他刚才秒撤回的那句，怎么会手滑打出【704】，还知道我家朝西落地窗遮光不好、对面红霓虹晃眼？！',
        voice: 'n1_chat_os1',
      },
    ],
    [
      respond('别装了——我从没提过楼层和房号，你刚才秒撤回的那句打的是「704」吧？！你怎么知道我房号？', () =>
        chat(
          [
            {
              text: '哈哈眼神真毒，顺手打成以前朋友的门牌号了。我就住对面楼，隔着雨幕看七楼亮着暖黄光，瞎猜的。',
              voice: 'n1_chat_3',
              dur: '5"',
            },
          ],
          [['放下手机，在 3D 卧室里亲自走到落地窗边查看', () => room('拖动环顾 · 用 WASD / 摇杆走近落地窗（靠近亮绿框后点击或按 E 查看）')]],
        ),
      ),
      respond('不对，我从没告诉过你房号和窗户朝向。你真住对面楼？', () =>
        chat(
          [
            {
              text: '瞎猜的啊，我就住对面楼。隔着雨幕看七楼有户亮着暖黄光，顺嘴一说。',
              voice: 'n1_chat_3',
              dur: '5"',
            },
          ],
          [['放下手机，在 3D 卧室里亲自走到落地窗边查看', () => room('拖动环顾 · 用 WASD / 摇杆走近落地窗（靠近亮绿框后点击或按 E 查看）')]],
        ),
      ),
    ],
  )
}
function checkWindow() {
  if (state.stage !== 'window') {
    inspect('卧室  /  落地窗', '水汽里显形的旧掌印', [
      '作为摄影师，我对窗外视角和距离很敏感——对面楼隔着{clue:四条主干道}，雨夜里根本不可能看清我家朝向和窗帘。',
      '而玻璃内侧那只比我大一圈的手印，是先前住在这儿的人按上去、保洁没擦干净的油渍，遇上今晚暴雨起雾才显了形。',
    ])
    return
  }
  sound.play('thunder')
  view('wipe')
  frostedWindow(readWindow)
}
function readWindow() {
  sound.speak('n1_spot_window')
  inspect(
    '卧室  /  落地窗',
    '玻璃屋里一面的手印',
    [
      '@ 破绽确认｜对面楼隔着四条主干道根本看不清 · 玻璃内侧留着前租客的大掌印！',
      '对面那栋楼至少隔着{clue:四条主干道}，这么大的暴雨，根本不可能从对面分辨出我家窗户朝向。',
      '刚才擦去水雾时，我的掌心刚好贴上一只比自己大一圈的旧掌印——{warn:油渍指纹留在玻璃屋里这一面}，保洁没擦干净，遇上暴雨降温起雾才显了形。',
      '手机就在这时震了一下，屏幕亮起新消息。',
    ],
    [
      [
        '低头看许川发来的消息',
        () => {
          chat(
            [
              'photo',
              {
                text: '别找对面楼了，把主页那张背影原图发你看看——我住那栋户型窗户朝向真跟兰庭差不多。外面雨实在下疯了，我在兰庭一楼大厅冻得发抖，能让我上去借条干毛巾吗？',
                voice: 'n1_chat_4',
                dur: '7"',
              },
            ],
            [
              respond('停一下——你这张背影照到底是在哪儿拍的？', () => {
                sound.play('phone')
                progress('locate')
                chat(
                  [
                    '我家啊，这片老公寓户型都差不多。怎么了，不方便吗？',
                    '我先去楼下大厅躲会儿雨，等你消息。',
                  ],
                  [
                    [
                      '摄影师直觉不对劲——叠层对齐 704 窗景 + 拉曝光查这张原图！',
                      () => openPhotoInspector(false),
                    ],
                  ],
                )
              }),
            ],
          )
        },
      ],
    ],
  )
}

function showBluetoothClue() {
  sound.play('shock')
  sound.speak('n1_spot_bt')
  inspect(
    '卧室  /  诡异的闷响',
    '附近蓝牙设备：XC-704',
    [
      '@ 屋里有第二部手机｜照片就是在我卧室拍的 · 蓝牙 XC-704 信号就在屋里震动！',
      '两重摄影师取证铁证如山：{name:许川}那张背影原图的黑色窗框与红霓虹跟 704 窗景 {clue:100% 严丝合缝重合}，拉高曝光后放大镜锁出的暗角深色窗帘、床头两本旧书与红光水杯，{warn:全都是我这间 704 卧室}！',
      '更让我头皮发麻的是——刚才屋里彻底静下来那一秒，{warn:卧室深处分明传来两声低闷的「嗡——嗡——」手机震动声}，绝不是我手里这部！',
      '我顺手点开手机蓝牙列表，一个信号极强、距离就在卧室里的未知设备立刻跳了出来：{code:XC-704}。顺着蓝牙信号强弱，就能找出藏在屋里的东西！',
    ],
    [
      [
        '拿着手机在卧室里走动，循着蓝牙信号搜查',
        () =>
          room(
            '留意顶部「附近蓝牙设备 · XC-704」信号条 · 顺手搜查书桌、床头旧书、纸箱和入户门锁',
          ),
      ],
    ],
  )
}

function openPhotoInspector(replayMode = false) {
  closeNight1Mini()
  sound.stopVoice()
  sound.tension(0.42)
  n1MiniCleanup = runPhotoAlign({
    overlay: $('miniOverlay'),
    sound,
    completeLabel: replayMode
      ? '完成摄影师取证，返回'
      : '铁证确凿！等等——屋里怎么有第二部手机在震？！',
    onComplete: () => {
      state.inspectedPhoto = true
      closeNight1Mini()
      if (replayMode) room()
      else showBluetoothClue()
    },
    onCancel: replayMode
      ? () => {
          closeNight1Mini()
          room()
        }
      : null,
  })
}

function openCrackedPhoneApp({ replayMode = false, initialTab = 'sms' } = {}) {
  closeNight1Mini()
  sound.stopVoice()
  sound.tension(state.unlockedPhone ? 0.72 : 0.56)
  n1MiniCleanup = runCrackedPhone({
    overlay: $('miniOverlay'),
    sound,
    alreadyUnlocked: state.unlockedPhone,
    alreadyCaptured: state.capturedTape,
    hasPhotoClue: state.photo,
    initialTab,
    exitLabel:
      replayMode || state.stage === 'door'
        ? '收起旧手机，返回房间'
        : '握紧旧手机，留神门外动静 →',
    onUnlock: () => {
      state.unlockedPhone = true
      record('oldphone')
      setStoryClock('02:27', '02:30 夺命死限将至！', true)
    },
    onWrongPin: () => {},
    onCaptureFrame: () => {
      state.watchedTape = true
      state.capturedTape = true
    },
    onFinish: ({ captured }) => {
      if (captured) state.capturedTape = true
      closeNight1Mini()
      if (replayMode || state.stage === 'door') room()
      else playBackstoryTheater(false)
    },
    onBackToRoom: () => {
      closeNight1Mini()
      room('在 3D 房间里查书桌房号 + 床头旧书/纸箱里的 B3 柜号，各取末两位拼成四位密码')
    },
  })
}

function playBackstoryTheater(replayMode = false) {
  closeNight1Mini()
  sound.tension(0.76)
  playCinema({
    portrait: 'n1-backstory.jpg',
    steps: [
      {
        bg: 'n1-backstory.jpg',
        video: 'video/n1-v2-tape.mp4',
        tension: 0.72,
        scene: '真相拼图 · 1 / 3 · 一个月前的暗室偷拍',
        who: '林澈',
        role: 'me',
        text: '看着碎屏旧机里的短信、草稿与偷拍原片，所有碎片轰然拼合——一个月前，{name:许川}冒死潜入{who:老K}的地下账房，用这部旧机拍下了洗钱黑账与交易人脸。',
      },
      {
        bg: 'n1-locksmith.jpg',
        cam: 'zoom-in',
        sfx: 'unlock',
        tension: 0.76,
        scene: '真相拼图 · 2 / 3 · 7 月 19 日退租藏机与新锁死局',
        who: '林澈',
        role: 'me',
        text: '老K 封路追查，他连夜退租 704 把手机藏进衣柜夹层，当天 17:40 偷偷私配了一把旧钥匙想等风头过再回来取货——却偏偏在昨天一楼大堂替我捡钥匙时，指腹摸到了{clue:「建国五金 · 新换锁芯」}的牌子！',
      },
      {
        bg: 'n1-peephole.jpg',
        cam: 'pulse',
        sfx: 'knock',
        tension: 0.84,
        scene: '真相拼图 · 3 / 3 · 今晚 02:10 夺命催单',
        who: '林澈',
        role: 'me',
        text: '旧钥匙彻底失效。他借着送伞、请喝咖啡、拍贴机想慢慢套近乎找机会拿回旧机，可今晚 02:10 老K 突然发出 {code:02:30} 催命短信——走投无路的他只能冒雨赶回 704。就在这一秒，门外骤然响起敲门声！',
      },
    ],
    onDone: () => (replayMode ? ending(1, true) : knocked()),
  })
}

function launchRoomDuel() {
  state.letHimIn = true
  state.confrontRound = 2
  closeNight1Mini()
  sound.play('unlock')
  sound.tension(0.88)
  n1MiniCleanup = runRoomDuel({
    overlay: $('miniOverlay'),
    sound,
    heartStart: state.heartScore || 3,
    hasOldPhone: state.unlockedPhone,
    onComplete: ({ heart }) => {
      state.heartScore = heart
      closeNight1Mini()
      launchDarkDoorHold()
    },
  })
}

function openSyndicateTape(replayMode = false) {
  openCrackedPhoneApp({ replayMode, initialTab: 'tape' })
}

function desk() {
  if (state.stage === 'window') {
    return inspect('书桌  /  前租客遗物', '还没来得及整理', [
      '书桌上还立着前租客没来得及收走的杂物和一个黑色相框，修图用的电脑刚合上。',
      '窗外雨声正急，先去落地窗边确认一下对面楼的距离吧。',
    ])
  }
  sound.speak('n1_spot_desk')
  inspect(
    '书桌  /  黑色相框',
    '摆在桌上的同款原图相框',
    [
      '@ 铁证石锤｜许川那张背影原图，竟然就摆在我 704 的书桌上！',
      '显示器左侧立着一只黑色相框，旁边压着电子闹钟。昨天搬家时中介说前租客走得太仓促、桌上的东西和纸箱都没来得及收走，我忙着整理压根没细看。',
      state.inspectedPhoto
        ? '果然！刚才用 704 窗景叠层对齐 + 拉高阴影曝光抓出的破绽彻底石锤了——相框里印着的，正是{name:许川}那张在 {code:704} 卧室拍的宽肩黑 T 背影原图！'
        : '凑近一看，汗毛瞬间竖了起来：照片里穿黑 T、戴银链的宽肩背影，正是{name:许川}的交友头像——{clue:落地窗、窗帘和窗外那道红霓虹，全都是我这间 704 卧室}！',
    ],
    [
      [
        '拆开相框背板仔细检查',
        () => {
          const firstTime = !state.photo
          state.photo = true
          if (firstTime && state.stage === 'locate') {
            setStoryClock('02:23', '刚才门外传来金属试撬声！', false)
          }
          sound.speak('n1_spot_desk_back')
          inspect(
            '相框背板  /  两张皱巴巴的单据',
            '换锁芯打乱了他的计划',
            [
              '@ 真相曝光｜许川 = 704 前租客 · 7月19日退租前私配了旧钥匙，因我换锁进不来才钓我！',
              '背板防潮纸后面，夹着两张原本打算连同相框一起带走、却因仓促撤离留下的纸质单据：',
              '! 【建国五金配锁机打小票】 日期：{code:7 月 19 日 17:40} ｜ 项目：{warn:复制防盗门钥匙 ×1（旧锁芯）} ｜ 金额：25.00 元',
              '! 【房屋租赁解约押金条】 房号：{code:兰庭公寓 704} ｜ 承租人：{name:许川} ｜ 状态：提前紧急解约（{code:7 月 19 日 19:10}）',
              '我瞬间全想通了！{name:许川}就是上周仓促退租的前租客，退租前偷偷配好了旧钥匙留作后手，想等风头过去再回来取东西——{clue:偏偏昨天下午我刚换了全新的门锁芯}！他昨天在一楼大堂替我捡钥匙时看见了新锁牌，知道旧钥匙废了，才借着请喝咖啡、逛拍贴机一步步接近我，今晚急了连夜哄我开门！',
            ],
            [
              [
                '收好单据，返回卧室',
                () => {
                  if (!state.lockScratchHeard && state.stage === 'locate') {
                    state.lockScratchHeard = true
                    room('⚡ 咔哒一声！入户门方向竟传来极轻的金属刮擦声——刚才有人拿旧钥匙在门外试撬你的新锁！')
                    sound.play('click')
                    setTimeout(() => sound.play('knock'), 260)
                  } else {
                    room()
                  }
                },
              ],
            ],
          )
        },
      ],
      ['放回相框', () => room()],
    ],
    true,
  )
}
function unlockOldPhone() {
  openCrackedPhoneApp({ replayMode: false, initialTab: 'sms' })
}
function knocked() {
  progress('door')
  distance('门外')
  sound.play('step')
  delay = setTimeout(() => {
    sound.play('step')
    delay = setTimeout(() => sound.play('notify'), 420)
  }, 360)
  room(
    state.photo
      ? '话音刚落，门外响起两声沉稳的敲门声。许川已经上楼站在门口了！'
      : '门外响起敲门声！去猫眼前，最好顺手先翻一下书桌相框补齐物证。',
  )
}
function closet() {
  if (state.stage === 'window')
    return inspect('衣柜', '微弱的震动与蓝光', [
      '胡桃木柜门合得很严，缝隙深处似乎透出一丝极弱的冷蓝微光。',
      '窗外雷声滚过，先去落地窗边确认一下对面楼的情况吧。',
    ])
  if (state.opened) return unlockOldPhone()
  sound.play('heartbeat')
  inspect(
    '衣柜  /  蓝牙信号 98%',
    '震动源就在柜子里',
    [
      '手机上的蓝牙信号格瞬间拉满飙红！那阵低闷的震动，正来自{clue:双开衣柜的深处}。',
      '我深吸一口气，握住了冰凉的金属柜门把手。',
    ],
    [
      [
        '拉开衣柜门查看',
        () => {
          world.unlock()
          state.opened = true
          setStoryClock('02:25', '衣柜碎屏机待解锁 · 距 02:30 死限', false)
          sound.play('cabinet')
          view('transition')
          delay = setTimeout(() => {
            sound.play('shock')
            unlockOldPhone()
          }, 1150)
        },
      ],
      ['先退后一步，继续搜查房间', () => room('书桌、床头柜和搬家纸箱里可能还有线索')],
    ],
  )
}
function door() {
  if (state.stage === 'window') {
    return inspect('入户门  /  全新黄铜锁芯', '反锁得很严实', [
      '昨天下午请锁匠换的新黄铜防盗锁芯严丝合缝地反锁着。',
      '门外楼道安静得只有隐约雨声——先去落地窗边看看对面那栋楼吧。',
    ])
  }
  if (state.stage !== 'door') {
    state.doorScratched = true
    sound.speak('n1_spot_door')
    inspect('入户门  /  猫眼与新锁芯', '锁孔边有崭新的划痕', [
      '@ 刚刚有人试撬门锁｜新锁芯边多出崭新划痕 + 门垫斜放着一把滴水黑伞！',
      '昏暗的楼道里空无一人，但门垫旁斜放着一把{clue:还在滴水的黑伞}。',
      '我收回视线，顺手扫了一眼昨天下午刚换的防盗门新锁芯——{warn:锁孔边缘多出几道崭新的金属划痕}。刚才有人拿旧钥匙插进来硬拧过，发现换锁了才不得不停手！',
    ])
    return
  }
  if (state.doorIntro) return startConfrontation(state.confrontRound)
  state.doorIntro = true
  state.patience = 3
  state.confrontRound = 0
  sound.play('heartbeat')
  playCinema({
    portrait: 'n1-peephole.jpg',
    steps: [
      {
        bg: 'n1-peephole.jpg',
        video: 'video/n1-v3-peephole.mp4',
        sfx: 'knock',
        tension: 0.86,
        scene: '凌晨 02:27 · 黄铜猫眼外',
        who: '林澈',
        role: 'me',
        voice: 'n1_door_intro',
        text: '凑近黄铜猫眼的一瞬，我呼吸猛地一滞——幽绿楼道灯下，淋透黑 T 的{name:许川}单臂撑在门框边，细银链贴在湿润锁骨上。今晚拍贴机里还温柔替我拂去雨珠的人，此刻眼底却藏着一抹极深的紧绷。',
      },
      {
        who: '许川',
        role: 'name',
        voice: 'n1_door_0',
        text: '雨水顺着眉骨往下淌，{name:许川}微微偏头望进猫眼，唇角勾起熟悉又危险的笑：「阿澈，开下门？楼下大厅冷得要命，我又淋成这样，借条干毛巾擦擦？顺便……今晚拍贴机里还没聊够。」',
      },
      {
        who: '林澈',
        role: 'me',
        voice: 'n1_door_ready',
        text: '我攥紧手里藏着 {who:老K} 黑账与 {code:9021} 线索的碎屏旧机。距离 {code:02:30} 死限只剩最后几分钟——隔着这道新换的防盗门，我要怎么揭穿他的真面目？',
        choices: [
          {
            label: '⚖️ 【隔门猫眼指证】用搜齐的物证逐句追问拍牌，把他的谎言一层层扒下来！',
            action: () => startConfrontation(0),
          },
          {
            label: '🔥 【将计就计 · 放狼入室】藏起旧手机开锁放他进屋，当面近身试探这只老狐狸！',
            action: () => launchRoomDuel(),
          },
        ],
      },
    ],
  })
}

function buildEvidenceDeck() {
  const deck = []
  if (state.photo) {
    deck.push({
      id: 'photo',
      thumb: '/night.webp',
      tag: '书桌原图 & 押金条',
      title: '704 窗景原图 & 退租押金条',
    })
    deck.push({
      id: 'keyReceipt',
      thumb: '/key.webp',
      tag: '五金店单据 & 新锁芯',
      title: '17:40 私配旧钥匙小票 & 换锁记录',
    })
  } else {
    deck.push({
      id: 'windowOnly',
      thumb: '/city.webp',
      tag: '落地窗水雾线索',
      title: '玻璃内侧大一圈的旧掌印',
    })
  }
  if (state.card) {
    deck.push({
      id: 'card',
      thumb: '/card.webp',
      tag: '床头旧书夹页',
      title: 'B3 泳馆 0719 蓝色旧卡',
    })
  }
  if (state.box) {
    deck.push({
      id: 'box',
      thumb: '/key.webp',
      tag: '前租客杂物箱',
      title: '0719 红牌黄铜钥匙',
    })
  }
  if (state.unlockedPhone) {
    deck.push({
      id: 'phone',
      thumb: '/oldphone.webp',
      tag: '加密旧手机 XC-704',
      title: '老K 催命短信 & 9021 举报名单',
    })
  }
  if (state.capturedTape) {
    deck.push({
      id: 'tapeFrame',
      thumb: '/n1-backstory.jpg',
      tag: '★ 黄金王牌证物',
      title: '老K 暗室交易定格铁证照',
      golden: true,
    })
  }
  return deck
}

function startConfrontation(roundIndex = 0) {
  stopCrisis()
  closeNight1Mini()
  state.confrontRound = roundIndex
  n1MiniCleanup = runPeepholeDuel({
    overlay: $('miniOverlay'),
    sound,
    roundIndex,
    patience: state.patience,
    evidence: buildEvidenceDeck(),
    onRoundWin: ({ usedGolden, remainingPatience }) => {
      state.confrontRound = 2
      state.patience = remainingPatience
      if (usedGolden) state.usedGolden = true
      closeNight1Mini()
      startCrisis()
    },
    onWrongSlam: (hp) => {
      state.patience = hp
    },
    onFail: () => {
      state.patience = 0
      closeNight1Mini()
      sound.speak('n1_fail_0')
      panel(
        'visit',
        '时间耗尽  /  局势失控',
        '电梯门开了！',
        [
          '> {name:许川}脸色骤变：「别磨蹭了，没时间了！楼道电梯刚响，{who:老K} 的人已经上来了——」',
          '几轮无效试探耗光了最后的窗口期。楼道里杂乱的脚步猛地冲出电梯拐角，慌乱中我握着门把的手一抖，鬼使神差地把防盗门拧开了一条缝想看清外面——',
        ],
        [['继续', () => ending(0)]],
      )
      shakeStory()
    },
    onRetreat: (rIdx, hp) => {
      state.confrontRound = rIdx
      state.patience = hp
      closeNight1Mini()
      room('搜查书桌相框、床头旧书和遗留纸箱，收集齐证物后再回门口指证')
    },
  })
}

function launchDarkDoorHold() {
  stopCrisis()
  stopThreatClock()
  closeNight1Mini()
  n1MiniCleanup = runDarkDoorHold({
    overlay: $('miniOverlay'),
    sound,
    composureBonus: Boolean(state.capturedTape || state.usedGolden),
    onSurvive: ({ perfect }) => {
      state.perfectHold = perfect
      closeNight1Mini()
      ending(1, true)
    },
    onCaught: () => {
      closeNight1Mini()
      ending(0)
    },
  })
}

function startCrisis() {
  stopCrisis()
  stopThreatClock()
  sound.tension(0.95)
  sound.play('heartbeat')
  sound.speak('n1_crisis')
  let remaining = 250 // 25.0 seconds in tenths
  let lastBeat = 250
  panel(
    'visit',
    '紧急危机  /  02:29',
    '脚步声正逼近 704！',
    [
      '沉重杂乱的脚步声在楼道里回响，有人低声喊着「查 704，门垫上有湿伞！」。',
      '> {name:许川}死死压低声音贴着门板：「来不及解释了！上来的是 {who:老K} 的人，他们带着家伙，以为我还住在 {code:704}！那台手机里的录像和名单是我拿命换出来的——{clue:要是落回他们手里，咱们今晚谁都走不了}！」',
      '时间在一秒秒流逝！门外两拨人马随时撞上，我必须在倒计时结束前做出决断：',
    ],
    [
      [
        '关掉屋里所有灯，拉开门把许川拽进来藏身（进入 16 秒门后三波屏息躲藏！）',
        () => {
          launchDarkDoorHold()
        },
      ],
      [
        '挂死老式机械防盗链，把加密名单与 704 坐标一键发给 9021 专线并报警！',
        () => {
          stopCrisis()
          ending(2)
        },
      ],
      [
        '不想蹚浑水，把门开条缝把旧手机塞出去让他引开追兵',
        () => {
          stopCrisis()
          ending(0)
        },
      ],
    ],
  )
  const hud = document.createElement('div')
  hud.className = 'timer-hud'
  hud.innerHTML =
    '<div class="timer-row"><span>追兵抵达 704 门口倒计时</span><strong id="crisisClock">25.0s</strong></div><div class="timer-track"><div class="timer-bar" id="crisisBar"></div></div>'
  $('text').prepend(hud)
  crisisTimer = setInterval(() => {
    if (document.hidden || document.querySelector('dialog[open]')) return
    remaining = Math.max(0, remaining - 1)
    const clockEl = $('crisisClock')
    const barEl = $('crisisBar')
    if (clockEl) clockEl.textContent = (remaining / 10).toFixed(1) + 's'
    if (barEl) barEl.style.width = (remaining / 250) * 100 + '%'
    if (remaining <= 80) hud.classList.add('urgent')
    const beatGap = remaining <= 80 ? 10 : 25
    if (lastBeat - remaining >= beatGap && remaining > 0) {
      lastBeat = remaining
      sound.play('heartbeat')
    }
    if (remaining <= 0) {
      stopCrisis()
      shakeStory()
      ending(0)
    }
  }, 100)
}

function playCinema({ tag, title, subtitle, steps, actions, onDone, portrait }) {
  stopCrisis()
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
  bgEl.classList.remove('darkened', 'blur-end', 'cam-zoom-in', 'cam-zoom-out', 'cam-closeup', 'cam-pan-left', 'cam-pan-right', 'cam-pulse')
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
    bgEl.classList.remove('cam-zoom-in', 'cam-zoom-out', 'cam-closeup', 'cam-pan-left', 'cam-pan-right', 'cam-pulse')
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
        badge.textContent = '内心 OS'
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
      portraitEl.src = portrait ? '/' + portrait.replace(/^\/+/, '') : '/n1-peephole.jpg'
      portraitEl.dataset.role = 'name'
      portraitEl.hidden = false
    } else {
      portraitEl.hidden = true
    }
    sceneTagEl.textContent = (step.scene ? step.scene + '　·　' : '') + (index + 1) + ' / ' + queue.length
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

    // Collect text nodes for rich-highlight-preserving typewriter effect.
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

const endingScripts = [
  {
    title: '局中人',
    subtitle: '门一开，你就再也退不出夜城暗面这盘棋。',
    steps: [
      {
        bg: 'n1-peephole.jpg',
        cam: 'pulse',
        fx: 'dark',
        sfx: 'shock',
        tension: 0.92,
        scene: '02:30 · 防线失守',
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_0a',
        text: '刚把门拧开一条缝，一只湿冷的手骤然卡死门框——{warn:电梯口冲出杂乱脚步}！',
      },
      {
        bg: 'n1-end0.jpg',
        cam: 'zoom-in',
        fx: 'flash',
        shake: true,
        sfx: 'cabinet',
        scene: '02:30 · 704 玄关破门',
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_0b',
        text: '哐当一声门板弹开！湿透的{name:许川}反手夺走旧手机，猛地拽我退后半步！',
      },
      {
        cam: 'closeup',
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_1',
        text: '「你干什么——放手！」',
        interact: {
          label: '🚪 反手合力顶住裂开的木门！',
          sfx: 'cabinet',
          shake: true,
        },
      },
      {
        cam: 'zoom-out',
        who: '许川',
        role: 'name',
        sfx: 'heartbeat',
        voice: 'n1_e0_2',
        text: '他死死抵住门板，雨水砸在地板上：「别出声！」——{warn:幽绿楼道深处，两道拎铁器的黑影已逼到门外}。',
      },
      {
        cam: 'pulse',
        who: '楼道黑影',
        role: 'who',
        sfx: 'step',
        voice: 'n1_e0_3',
        text: '「门开了。{code:704} 里面还有个生面孔。」',
      },
      {
        cam: 'closeup',
        who: '许川',
        role: 'name',
        voice: 'n1_e0_4',
        text: '他侧眸看我，眼底只剩冷到发寒的清醒：「他们看见你的脸了——现在报警也来不及了。」',
        choices: [
          {
            label: '「他们到底是什么人？你究竟惹了谁？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e0_5a',
                text: '「夜城地下吃人不吐骨头的那批人。跟我走消防梯，还是留这儿讲道理？」',
              },
            ],
          },
          {
            label: '「把那台破手机扔给他们，放我走！」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e0_5b',
                text: '他把旧机攥进裤袋冷笑：「里面压着几十条命。扔出去？你我今晚全得沉江。」',
              },
            ],
          },
        ],
      },
      {
        bg: 'night.webp',
        cam: 'pan-right',
        darkBg: true,
        fx: 'dark',
        sfx: 'thunder',
        tension: 0.35,
        scene: '02:32 · 雨夜深处',
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_6',
        text: '他抄起黑伞卡死门缝，反手攥紧我手腕拽向逃生窗。',
      },
      {
        cam: 'zoom-in',
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_7',
        text: '暴雨砸窗，对面红霓虹冷冷睁着眼。这一夜过后，我再也回不到局外了。',
      },
    ],
  },
  {
    title: '天亮之前，别回头',
    subtitle: '他在暴雨夜闯进我的房间，却把最滚烫的一次心动留在了门后。',
    steps: [
      {
        bg: 'n1-ep-door.jpg',
        cam: 'zoom-in',
        fx: 'dark',
        sfx: 'cabinet',
        tension: 0.9,
        scene: '02:30 · 熄灯之后',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_0a',
        text: '一拍开关，704 坠入漆黑。我把湿透的{name:许川}拽进门，反手拨死暗栓。',
      },
      {
        shake: true,
        sfx: 'knock',
        who: '门外陌生人',
        role: 'who',
        voice: 'n1_e1_1',
        text: '咚！咚！「门垫上有湿伞，敲门看看！」——门把手咔哒被猛地试拧！',
      },
      {
        cam: 'pulse',
        who: '许川',
        role: 'name',
        sfx: 'heartbeat',
        voice: 'n1_e1_2',
        text: '黑暗里他沾雨的手掌轻覆我唇瓣，贴耳气音滚烫：「别抖……你换的新锁，救了咱俩一命。」',
      },
      {
        bg: 'n1-ep-door.jpg',
        cam: 'zoom-out',
        fx: 'dark',
        sfx: 'step',
        tension: 0.24,
        afterStealth: true,
        scene: '02:32 · 屏息过关',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_3b',
        text: '追兵骂着撤向车库，楼道声控灯啪地熄灭。黑暗中，只剩两颗撞得震耳欲聋的心跳。',
      },
      {
        bg: 'n1-ep-door.jpg',
        cam: 'zoom-in',
        fx: 'dark',
        scene: '02:36 · 门后微光',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_3c',
        text: '门缝透进一线暖黄走廊光，切过他湿透的锁骨。我们背靠木门缓缓滑坐到地板上。',
        interact: {
          label: '🧻 扯来干毛巾，凑近替他擦去锁骨上的雨水',
          sfx: 'heartbeat',
        },
      },
      {
        bg: 'n1-towel-wrist.jpg',
        cam: 'closeup',
        sfx: 'heartbeat',
        scene: '02:38 · 骤然反扣',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_3d',
        text: '指尖刚擦过他锁骨上冰凉的细银链——一只滚烫的大手骤然反扣住我的手腕！',
      },
      {
        bg: 'n1-end1.jpg',
        video: 'video/n1-v4-end1.mp4',
        fx: '',
        scene: '02:39 · 暗室余温',
        who: '许川',
        role: 'name',
        voice: 'n1_e1_4',
        text: '他倾身逼近，鼻尖几乎相抵，眼神深得像漩涡：「{me:林澈}，就不怕我进门先把你怎么样？」',
        choices: [
          {
            label: '指尖勾住他颈间银链：「说实话，从大堂撑伞到拍贴机，你真一点没动私心？」',
            branch: [
              {
                cam: 'pulse',
                who: '许川',
                role: 'name',
                sfx: 'heartbeat',
                voice: 'n1_e1_5a',
                text: '他扣着我后颈抵上额头，低哑滚烫：「一开始确实冲旧机来的，可从大堂看你护着相机、在拍贴机里凑近你开始，就已经彻底起了私心——刚在猫眼外，就想把你按门后堵住嘴。」',
              },
              {
                who: '林澈',
                role: 'me',
                voice: 'n1_e1_5a2',
                text: '微凉又滚烫的唇轻轻压下，克制却致命地在唇角碾过一寸，耳根瞬间烧透。',
              },
            ],
          },
          {
            label: '「松手。帮你是怕他们连累我，少自作多情。」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e1_5b',
                text: '他胸腔震动着低笑，拇指摩挲我腕间脉搏：「嘴这么硬，脉搏怎么跳得比我还快？林摄影师，耳朵红透了。」',
              },
              {
                who: '林澈',
                role: 'me',
                voice: 'n1_e1_5b2',
                text: '他顺势替我理好蹭湿的白衬衫领口，温热指腹若有似无地擦过喉结。',
              },
            ],
          },
          {
            label: '「那个 9021……今晚过去后，还能再见面吗？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e1_5c',
                text: '他干脆折断旧手机 SIM 卡，指腹轻抚我眼尾：「{code:9021} 不知道才安全。至于见面——我可没打算放过救过我的小狗。」',
              },
              {
                who: '林澈',
                role: 'me',
                voice: 'n1_e1_5c2',
                text: '他倾身在我发烫的眉骨落下一吻，像盖下不准反悔的印章。',
              },
            ],
          },
        ],
      },
      {
        bg: 'n1-coat-sleep.jpg',
        cam: 'zoom-out',
        tension: 0.08,
        scene: '04:15 · 门后相依',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_6',
        text: '他抹除旧机定位，把干爽温暖的黑外套罩在我肩上。雨声渐歇，我困得靠在他肩头睡去。',
      },
      {
        bg: 'n1-ep-dawnkey.jpg',
        cam: 'pan-left',
        fx: '',
        sfx: 'unlock',
        tension: 0.02,
        scene: '06:05 · 破晓之后',
        who: '林澈',
        role: 'me',
        voice: 'n1_e1_7',
        text: '蓝金色晨光铺满书桌。屋里空无一人，只剩身上披着的黑外套、微潮的白毛巾，和一把银色旧钥匙。',
        interact: {
          label: '✉️ 拿起旧钥匙，展开压在底下的手写字条',
          sfx: 'notify',
        },
      },
      {
        bg: 'n1-ep-dawnkey.jpg',
        cam: 'closeup',
        who: '书桌上的字条',
        role: 'doc',
        voice: 'n1_e1_note',
        insert: {
          img: 'n1-ep-dawnkey.jpg',
          tag: '704 书桌 · 破晓留笺',
          title: '私配旧钥匙 ＋ 押金外套',
          body: '旧钥匙还你，早拧不开你的新锁了。外套算押金——风声散后，再去拍贴机补一套不藏心事的。　—— 许川',
        },
        text: '旧钥匙还你，虽然早拧不开你的新锁了。外套先放你这儿当押金——等风声散了，来拿外套那天，再去拍贴机补一套不藏心事的。这一次，换我正经追你。　—— {name:许川}',
      },
    ],
  },
  {
    title: '白日清场',
    subtitle: '天亮了，风波看似平息，但夜城水下的暗流才刚刚露出一角。',
    steps: [
      {
        bg: 'n1-ep-door.jpg',
        cam: 'zoom-in',
        fx: 'dark',
        tension: 0.88,
        scene: '02:30 · 挂链封门',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_0a',
        text: '绝不把命赌在陌生人嘴上！倒计时最后几秒，我猛地伸手攥住沉重的{clue:黄铜防盗链}！',
        interact: {
          label: '⛓️ 狠狠卡死黄铜机械防盗链！',
          sfx: 'cabinet',
          shake: true,
        },
      },
      {
        bg: 'n1-ep-door.jpg',
        cam: 'pulse',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_0b',
        text: '同时给草稿箱加上「{code:兰庭 704 持械闯入}」发往 {code:9021 专线}，拨通 {code:110} 开免提举到门缝！',
        interact: {
          label: '📡 一键发送 9021 加密证据并拨打 110 免提！',
          sfx: 'send',
        },
      },
      {
        who: '门外陌生人',
        role: 'who',
        shake: true,
        sfx: 'shock',
        voice: 'n1_e2_1',
        text: '「操！报警开免提了！快撤！」——杂乱脚步瞬间惊慌冲进楼梯间！',
      },
      {
        bg: 'n1-chain-door.jpg',
        cam: 'zoom-in',
        fx: 'siren',
        tension: 0.42,
        scene: '02:32 · 门缝十厘米',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_1b',
        text: '从消防死角避开打手后，{name:许川}回到绷直的黄铜防盗链外，隔着十厘米门缝静静看我。',
      },
      {
        bg: 'n1-chain-door.jpg',
        cam: 'closeup',
        who: '许川',
        role: 'name',
        voice: 'n1_e2_2',
        text: '红蓝警灯微光掠过他眼底，没有怨恨反而带着赞许浅笑：「干得漂亮，{me:林澈}。比我想象的清醒多了。」',
      },
      {
        sfx: 'step',
        cam: 'zoom-out',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_2b',
        text: '警笛由远及近。他弯腰提起滴水黑伞，利落隐进楼梯间暗影。',
      },
      {
        bg: 'n1-ep-door.jpg',
        darkBg: true,
        cam: 'pulse',
        fx: 'siren',
        tension: 0.2,
        scene: '03:15 · 深夜红蓝警灯',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_2c',
        text: '三分钟后，红蓝警灯映亮整条雨街。几名神色凝重的便衣迅速赶到 {code:704}。',
      },
      {
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_2d',
        text: '听到 {code:9021 专线}，带队警官脸色骤沉，立刻用屏蔽袋单独封存了碎屏旧机。',
        choices: [
          {
            label: '「前租客许川……他是通缉犯吗？」',
            branch: [
              {
                who: '带队警官',
                role: 'doc',
                voice: 'n1_e2_3a',
                text: '他合上笔录本静看我两秒：「他不是通缉犯。其余的，超出你的知情范围了。」',
              },
            ],
          },
          {
            label: '「我在箱底和旧书里还翻出了 B3 泳馆 0719 的卡和钥匙……」',
            branch: [
              {
                who: '带队警官',
                role: 'doc',
                voice: 'n1_e2_3b',
                text: '警官眼神一凛拍照留档：「最近离商业中心 B3 远一点，那边已列入停业排查名单。」',
              },
            ],
          },
        ],
      },
      {
        bg: 'n1-end2.jpg',
        video: 'video/n1-v5-end2.mp4',
        fx: '',
        tension: 0.04,
        scene: '06:00 · 雨过天晴',
        who: '林澈',
        role: 'me',
        voice: 'n1_e2_4b',
        text: '清晨六点，暴雨散去。红蓝警灯缓缓退进晨雾——门缝水洼旁，静静躺着一张对折的湿纸条。',
        interact: {
          label: '📄 弯腰拾起并展开门缝下的湿纸条',
          sfx: 'notify',
        },
      },
      {
        who: '门缝下的湿纸条',
        role: 'doc',
        voice: 'n1_e2_note',
        insert: {
          img: 'card.webp',
          tag: '704 门缝 · 清晨湿纸条',
          title: '来自 X.C. 的警告',
          body: '够冷静，林摄影师。别轻易信主动靠近你的陌生人——B3 泳馆 0719 水太深，别一个人去。今晚拍贴机合照我留了底片。　—— 许川',
        },
        text: '够冷静，林摄影师。记住，别轻易相信夜城里主动靠近你的陌生人——{clue:B3 泳馆 0719 水太深，别一个人去}。今晚拍贴机合照，我偷偷留了底片。　—— {name:许川}',
      },
    ],
  },
]

function ending(index, skipDoorStealth = false) {
  stopCrisis()
  stopThreatClock()
  closeNight1Mini()
  record('ending1' + index)
  const data = endingScripts[index]
  const stealthCut = index === 1 && skipDoorStealth ? data.steps.findIndex((s) => s.afterStealth) : -1
  const rawSteps = stealthCut >= 0 ? data.steps.slice(stealthCut) : data.steps
  const steps = rawSteps.map((s) =>
    s.choices
      ? {
          ...s,
          choices: s.choices.map((c) => {
            if (index === 2 && c.label.includes('B3 泳馆 0719')) {
              const label =
                state.card && state.box
                  ? '「我在箱底和旧书里还翻出了 B3 泳馆 0719 的卡和钥匙……」'
                  : state.card
                    ? '「我在床头旧书里还翻出了一张 B3 泳馆 0719 的旧卡……」'
                    : state.box
                      ? '「我在前租客纸箱底还翻出了一把 B3 泳馆 0719 的红牌钥匙……」'
                      : '「旧手机短信里还提到老K 盯上了 B3 泳馆和 0719，那边出什么事了？」'
              return { ...c, label }
            }
            return c
          }),
        }
      : s,
  )
  const reachedCrisis = state.confrontRound >= 2 && state.patience > 0
  const actions = []
  if (reachedCrisis) actions.push(['回到 25 秒终极危机抉择', startCrisis, true])
  actions.push([
    '重玩猫眼追问 & 证物拍牌（逆转对峙）',
    () => {
      state.patience = 3
      sound.tension(0.84)
      startConfrontation(0)
    },
    !reachedCrisis,
  ])
  actions.push(
    ['重玩「放狼入室」客厅心理博弈分支', () => launchRoomDuel(), false],
    ['重玩门后 16 秒三波屏息躲藏', () => launchDarkDoorHold(), false],
    ['重看「雨后咖啡馆」交心约会', () => startCafeDate(true), false],
    ['重玩「复古拍贴机」真动作双人抓拍', () => startPhotoboothDate(true), false],
    ['重看「许川 704 前史」三段回溯', () => playBackstoryTheater(true), false],
    ['重玩碎屏手机 & CCTV 双帧取证', () => openSyndicateTape(true), false],
    ['重玩摄影师双轴叠图 & 暗角抓拍', () => openPhotoInspector(true), false],
    ['返回 3D 房间补查证物', () => room(), false],
    [
      '前往第二夜 · 夜泳',
      () => {
        home()
        select(2)
      },
      false,
    ],
    ['返回封面', home, false],
  )
  playCinema({
    portrait: 'n1-peephole.jpg',
    tag: '第一夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三',
    title: data.title,
    subtitle: data.subtitle,
    steps,
    actions,
  })
}
function night1Notes() {
  const lines = [
    '我是{me:林澈}，25 岁自由摄影师，昨天刚搬进{code:兰庭公寓 704}，下午第一时间就{clue:换了全新的防盗门锁芯}。',
  ]
  if (state.stage !== 'window')
    lines.push('落地窗内侧有前租客留下的旧掌印；卧室深处传来震动，手机蓝牙搜到了近距离设备 {code:XC-704}。')
  if (state.doorScratched) lines.push('入户门新锁芯边缘有崭新的金属划痕——有人刚才拿旧钥匙插进来硬拧过！')
  if (state.photo)
    lines.push(
      '书桌相框背后藏着两张单据：{name:许川}是 {code:704} 上一任租客（{code:7 月 19 日}退租），且退租前就在五金店{warn:私配了旧门钥匙}。因为我昨天换了新锁，他进不来才用附近的人配对试探，今晚逼急了哄我开门！',
    )
  if (state.card)
    lines.push('床头旧书里夹着一张 {code:0719} 蓝色泳馆卡，背面铅笔写着「B3 泳馆 · 0719 柜，停电后取」。')
  if (state.box)
    lines.push('前租客遗留的杂物纸箱底翻出一把 {code:0719} 红牌黄铜钥匙。')
  if (state.opened && !state.unlockedPhone)
    lines.push('衣柜里藏着碎屏加密工作机 XC-704，密码提示：「B3 柜号末两位 ＋ 房号末两位」。')
  if (state.unlockedPhone)
    lines.push(
      '密码 {code:1904} 解锁成功：{who:老K} 催促 {code:02:30} 前交出 {code:0719} 交易录像与账本；草稿箱里有发给 {code:9021 专线} 的举报名单。',
    )
  if (state.capturedTape)
    lines.push(
      '★ 已从偷拍录像定格抓拍【老K 暗室交易铁证照】——猫眼对峙解锁黄金王牌证物，门后屏息躲藏获得镇定加成！',
    )
  inspect('林澈  /  调查手记', '第一夜 · 附近的人', lines, [
    ['继续调查', () => room()],
    ['打开档案馆', openArchive],
  ])
}
function visit(id) {
  if (currentChapter) return currentChapter.visit(id)
  if (id === 'window') checkWindow()
  if (id === 'closet') closet()
  if (id === 'desk') desk()
  if (id === 'door') door()
  if (id === 'bed') {
    if (state.stage === 'window') {
      return inspect('床头柜  /  两本旧书', '前租客落下的旧书', [
        '暖黄台灯旁叠着两本前租客没带走的旧书。刚搬完家还没空翻——先去落地窗边看看对面楼吧。',
      ])
    }
    state.card = true
    record('card')
    sound.speak('n1_spot_bed')
    inspect(
      '床头柜  /  两本旧书',
      '书页里滑出的蓝卡',
      [
        '@ 关键数字线索｜B3 泳馆「0719 柜 · 停电后取」（密码线索之一）',
        '暖黄台灯旁叠着两本上一任租客走得太急落下的旧书。我顺手翻开底下那本，一张磨损的蓝绿色卡片从书页间滑了出来。',
        '卡片右上角印着醒目的 {code:0719} 和双波浪图标，边角沾着早已干涸的水渍，背面印着「{clue:夜城商业中心 B3 泳馆}」。',
        '卡背空白处，有人用铅笔极轻地写了一行字：{clue:0719 柜 · 停电后取}。',
      ],
      undefined,
      'card',
    )
  }
  if (id === 'boxes') {
    if (state.stage === 'window') {
      return inspect('墙角纸箱  /  未拆封杂物', '前租客遗留纸箱', [
        '墙角堆着三只贴着中介便签的纸箱。等会儿再翻吧——先去落地窗边确认一下情况。',
      ])
    }
    state.box = true
    record('key')
    sound.speak('n1_spot_boxes')
    inspect(
      '墙角纸箱  /  前租客遗留杂物',
      '0719 红牌黄铜钥匙',
      [
        '@ 关键证物｜0719 红牌黄铜钥匙（对应 B3 泳馆储物柜 · 密码线索之一）',
        '门口墙边堆着三只纸箱。最上面那只贴着中介写的白便签：「{clue:704 前租客遗留杂物，一周无人认领可弃}」。',
        '我掀开松开的封条往里翻了翻，大多是没带走的旧杂志和衣架；最底下卡着一把沉甸甸的旧黄铜钥匙，拴着醒目的红塑料牌：{code:0719}。',
        '看来这把钥匙，就是对应地下三层那个 {clue:0719 储物柜} 的。',
      ],
      undefined,
      'key',
    )
  }
}
function home() {
  stopCrisis()
  stopThreatClock()
  stopCinema()
  closeNight1Mini()
  clearChatTimers()
  setPhoneTime('02:17')
  $('phone')?.classList.remove('phone-storm')
  opening++
  clearTimeout(delay)
  document.body.classList.remove('scanning', 'has-ending-cg')
  clearTimeout(tipTimer)
  sound.tension(0)
  view('cover')
  currentChapter?.stop()
  currentChapter = null
  chapterModule = null
  $('notes').onclick = null
  world?.clear()
}
function select(n) {
  opening++
  const [title, openingLine, name, place, message, action] = nights[n - 1]
  const pool = n === 2
  document.body.dataset.chapter = n
  document.title = title + ' · ' + label(n) + '｜夜城异闻录'
  document.querySelector('#art img').src = background(n) + '.webp'
  document.body.classList.toggle('later', n >= 3)
  document.body.style.setProperty('--scene', 'url(' + background(n) + '.webp)')
  document.querySelector('.chapter').innerHTML = '<b></b>' + label(n) + '<span></span>CHAPTER 0' + n
  const ink = document.querySelector('h1 img')
  ink.src = n > 2 ? 'name' + n + '.webp' : pool ? 'swimtitle.webp' : 'title.webp'
  ink.alt = title
  document.querySelector('.sub').textContent = openingLine
  document.querySelector('#invitation img').src = n > 2 ? 'face' + n + '.webp' : 'zhou.webp'
  document.querySelector('#invitation img').alt = name
  document.querySelector('#invitation .sender').innerHTML = name + ' <em>' + place + '</em>'
  document.querySelector('#invitation .first').textContent = message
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
    $('tips').textContent = '水下潜行禁止自动导航！请用 WASD / 摇杆亲自游向目标，红光时屏息静止，安全时按空格换气。'
    return
  }
  if (!currentChapter && state?.stage === 'locate' && !state.opened) {
    $('tips').textContent = '已关闭自动寻路！请用 WASD / 摇杆在卧室四处走动，跟着顶部蓝牙信号强弱亲自找出震动源！'
    return
  }
  if (!currentChapter) {
    $('tips').textContent = '已关闭自动寻路！请用 WASD / 摇杆亲自走近房间里的可疑家具（靠近亮绿框后点击或按 E 调查）'
    return
  }
  if (document.body.dataset.chapter === '2') {
    $('tips').textContent = '已关闭自动寻路！请用 WASD / 摇杆沿泳池边亲自走动排查，靠近绿框即可调查！'
    return
  }
  world.walk(currentChapter.target())
}
$('mobile').onclick = () =>
  chat([], [
    ['查看调查手记', night1Notes],
    ['收起手机', () => room()],
  ])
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
