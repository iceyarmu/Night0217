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

let world, state, delay, tipTimer, lastMeter, currentChapter, crisisTimer, typeTimer, lastPing = 0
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
  $('vnBox').onclick = null
  $('vnBox').onkeydown = null
  $('vnChoices').replaceChildren()
  $('vnCard').classList.remove('open')
}
function night1Target() {
  if (!state || state.stage === 'window') return ['查看落地窗', 'window']
  if (state.stage === 'locate') {
    if (!state.opened) return ['循着蓝牙信号 XC-704 搜查卧室', 'closet']
    if (!state.unlockedPhone) {
      if (!state.photo) return ['搜查书桌相框寻找线索', 'desk']
      if (!state.card && !state.box) return ['搜查床头旧书或杂物纸箱', 'bed']
      return ['解锁衣柜里的加密旧手机', 'closet']
    }
  }
  return ['查看猫眼门外的人', 'door']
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
  val.textContent =
    (strength >= 88 ? '强信号锁定' : hot ? '信号逼近' : strength >= 45 ? '中信号' : '弱信号') +
    ' · ' +
    strength +
    '%'
  const now = performance.now()
  const interval = strength >= 88 ? 420 : hot ? 720 : 1400
  if (strength >= 55 && now - lastPing > interval) {
    lastPing = now
    sound.play('click')
  }
}
function view(screen) {
  document.body.dataset.view = screen
  if (screen !== 'ending') document.body.classList.remove('has-ending-cg')
  if (currentChapter) {
    document.body.classList.remove('scanning')
    world.mode(screen === 'room', currentChapter.target())
    return
  }
  const [labelText, spotId] = night1Target()
  $('objective').textContent = labelText
  const tracking = state?.stage === 'locate' && !state.opened
  document.body.classList.toggle('scanning', screen === 'room' && tracking)
  world?.mode(screen === 'room', tracking ? null : spotId, tracking)
}
function progress(stage) {
  state.stage = stage
  $('objective').textContent = night1Target()[0]
  sound.tension({ window: 0.17, locate: 0.48, door: 0.84 }[stage])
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
  if (text.startsWith('> ')) {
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

function message(text, side = '') {
  if (side === 'stamp') {
    const line = document.createElement('div')
    line.className = 'stamp'
    line.textContent = text
    $('messages').append(line)
    $('messages').scrollTop = $('messages').scrollHeight
    return
  }
  const row = document.createElement('div')
  row.className = 'msg-row' + (side ? ' ' + side : '')
  const av = new Image()
  av.className = 'msg-av'
  av.src = side === 'me' ? '/linche.jpg' : '/avatar.webp'
  av.alt = side === 'me' ? '林澈' : '许川'
  const line = document.createElement('div')
  line.className = 'bubble ' + side
  if (text === 'photo') {
    const img = new Image()
    img.src = 'night.webp'
    img.alt = '许川的背影，照片里的窗帘和我家一样'
    img.width = 300
    img.height = 200
    img.style.height = 'auto'
    line.append(img)
  } else line.textContent = text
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
      message(lines[index++])
      sound.play('notify')
      delay = setTimeout(receive, index === lines.length ? 260 : 850)
      return
    }
    buttons($('replies'), choices)
    $('messages').scrollTop = $('messages').scrollHeight
  }
  receive()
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
  stopCinema()
  state = {
    stage: 'window',
    photo: false,
    card: false,
    box: false,
    doorScratched: false,
    opened: false,
    unlockedPhone: false,
    flirt: false,
    doorIntro: false,
    patience: 3,
    confrontRound: 0,
  }
  $('notes').onclick = night1Notes
  $('messages').replaceChildren()
  distance('附近')
  progress('window')
  playCinema({
    steps: [
      {
        bg: 'linche.jpg',
        tension: 0.08,
        scene: '第一夜 · 兰庭公寓 704',
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_1',
        text: '我叫{me:林澈}，25 岁，自由摄影师。刚接了夜城这边的拍摄活，今天白天才拖着行李搬进这间便宜得离谱的{code:兰庭公寓 704}。',
      },
      {
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_2',
        text: '中介说上一任租客走得太急，连几箱杂物和旧书都没来得及收。独居总归得留个心眼——下午办完交接，{clue:我第一时间就找锁匠换了一套全新的防盗门锁芯}。',
      },
      {
        sfx: 'notify',
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_3',
        text: '忙活到半夜终于收拾妥当。刚冲完澡套上白衬衫，手机就在床头震了起来——是昨晚在同城交友软件上配对的那个帅哥。',
      },
      {
        who: '林澈',
        role: 'me',
        voice: 'n1_intro_4',
        text: '头像只有一张雨夜窗前的宽肩黑 T 背影，人却意外地嘴甜。本来约好明早楼下拍贴机第一次见面，可现在才凌晨 {code:02:17}……',
      },
    ],
    onDone: openFirstChat,
  })
}

function openFirstChat() {
  sound.play('phone')
  message('昨天  23:42  ·  你们刚刚配对', 'stamp')
  message('林澈？你头像穿白衬衫那张拍得挺好看，眼睛很亮。看定位咱俩好像住同一片，明早楼下拍贴机见一面？')
  message('许川，你头像就放一张黑 T 背影，明早我怎么认你？', 'me')
  message('宽肩，黑 T，细银链。不过放心，我一眼就能认出你这只警惕的小狗。')
  message('谁是小狗……行啊，明早可别放鸽子。', 'me')
  message('今天  02:17', 'stamp')
  chat(
    ['外面雨下疯了。睡了吗，还是一个人在家？'],
    [
      respond('刚冲完澡还没睡。怎么，大下雨天想现在过来找我？', () => {
        state.flirt = true
        invitation()
      }),
      respond('才配对一天就问我是不是一个人，许大帅哥挺心急啊？', invitation),
    ],
  )
}

function invitation() {
  chat(
    [
      state.flirt ? '你真敢放我上去？那我现在就过马路，可别反悔。' : '你头像那张白衬衫太勾人，睡不着嘛。',
      '对了，兰庭公寓朝西那排落地窗遮光不好，晚上窗帘拉严实点——对面楼那道红霓虹一闪一闪的，晃得人睡不着。',
    ],
    [
      respond('等等，我今天白天刚搬来，从没提过小区名和窗户朝向。你怎么知道？', () =>
        chat(
          ['瞎猜的啊，我就住对面楼。隔着雨幕看七楼有户亮着暖黄光，顺嘴一说。'],
          [['放下手机，去落地窗边查看', () => room('拖动环顾 · 点击标记或左上角目标靠近落地窗')]],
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
  inspect(
    '卧室  /  落地窗',
    '玻璃屋里一面的手印',
    [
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
              '别找对面楼了，发张头像原图给你认认人。',
              '外面雨太大我全身都湿透了，方便让我上去避会儿雨、顺便提前见个面吗？',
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
                      '放下手机——等等，屋里怎么有第二部手机在震？！',
                      () => {
                        inspect(
                          '卧室  /  诡异的闷响',
                          '附近蓝牙设备：XC-704',
                          [
                            '作为摄影师，我一眼就看出了不对劲：{name:许川}那张背影照里，窗框比例和窗外那道竖着的红霓虹，{warn:跟我现在站的 704 卧室构图分毫不差}！',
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
                      },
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
function desk() {
  inspect(
    '书桌  /  黑色相框',
    '就是我这间 704 卧室',
    [
      '显示器左侧立着一只黑色相框，旁边压着电子闹钟。白天搬家时中介说这是前租客落下的摆件，我忙着收拾压根没细看。',
      '凑近一看，汗毛瞬间竖了起来：照片里穿黑 T、戴银链的宽肩背影，正是{name:许川}的交友头像——{clue:落地窗、窗帘和窗外那道红霓虹，全都是我这间 704 卧室}！',
    ],
    [
      [
        '拆开相框背板仔细检查',
        () => {
          state.photo = true
          inspect('相框背板  /  两张皱巴巴的单据', '换锁芯打乱了他的计划', [
            '背板防潮纸后面，夹着两张匆忙塞进去的正式纸质单据：',
            '! 【房屋租赁解约押金条】 房号：{code:兰庭公寓 704} ｜ 承租人：{name:许川} ｜ 状态：提前紧急解约 ｜ 日期：{code:7 月 19 日}',
            '! 【建国五金配锁机打小票】 日期：{code:7 月 19 日 19:40} ｜ 项目：{warn:复制防盗门钥匙 ×1（旧锁芯）} ｜ 金额：25.00 元',
            '我瞬间全想通了！{name:许川}就是上周仓促退租的前租客，退租当晚偷偷配了旧钥匙想回来取东西——{clue:偏偏今天下午我刚换了全新的门锁芯}！他用旧钥匙打不开门，才被迫假装同城网友约会，想哄我自己开门！',
          ])
        },
      ],
      ['放回相框', () => room()],
    ],
    true,
  )
}
function unlockOldPhone() {
  if (state.unlockedPhone) return readOldPhone()
  const guessLine = state.photo
    ? '这绝不是他用来跟我聊天的手机，而是{name:许川}上周仓促退租时藏在这间屋里的东西——他进不了门，今晚就是冲它来的。'
    : '这台连着充电宝的碎屏机，究竟是谁藏在衣柜里的？先搜查一下书桌、床头旧书和前租客遗留纸箱，凑齐提示里的两组数字。'
  inspect(
    '衣柜  /  藏匿的加密旧手机',
    '请输入 4 位锁屏密码',
    [
      '深色外套后面卡着一部{clue:屏幕碎裂的旧手机}，下面连着一只微微发热的充电宝，蓝牙名称正是 {code:XC-704}。',
      '! 【锁屏界面】 加密工作机 · {warn:3 条未读加密消息} · 备忘提示：「{clue:B3 柜号末两位 ＋ 房号末两位}」',
      guessLine,
    ],
    [
      [
        '输入密码解锁',
        () => {
          if (input.value === '1904') {
            state.unlockedPhone = true
            record('oldphone')
            sound.play('unlock')
            return readOldPhone()
          }
          sound.play('click')
          shakeStory()
          tip.textContent =
            input.value === '0719'
              ? '不对——看清提示：只要「B3 柜号的末两位」拼上「这间公寓房号的末两位」。'
              : '密码错误。先在床头旧书/杂物纸箱找到 B3 柜号，再结合这间房的门牌号（各取后两位）。'
          input.select()
        },
      ],
      ['先去搜查房间找两组数字线索', () => room('查书桌房号 + 床头旧书/纸箱里的 B3 柜号，各取末两位拼成四位密码')],
    ],
    'oldphone',
  )
  const input = document.createElement('input')
  input.id = 'pin'
  input.inputMode = 'numeric'
  input.maxLength = 4
  input.placeholder = '– – – –'
  input.setAttribute('aria-label', '旧手机四位密码')
  input.oninput = () => (input.value = input.value.replace(/\D/g, ''))
  input.onkeydown = (e) => {
    if (e.key === 'Enter') $('options').querySelector('[aria-label="输入密码解锁"]').click()
  }
  const tip = document.createElement('small')
  tip.setAttribute('role', 'status')
  $('text').append(input, tip)
}
function readOldPhone() {
  const actions =
    state.stage === 'door'
      ? [['收起旧手机，回到房间', () => room()]]
      : [['握紧旧手机，听门外的动静', knocked]]
  inspect(
    '加密旧手机  /  收件箱与草稿',
    '要命的“货”就在我手里',
    [
      '密码 {code:1904} 验证通过！里面没有社交软件，只有一个极简加密收件箱。刚刚震动进来的两条短信让人头皮发麻：',
      '! 【发件人：{who:老K} · {code:02:05}】 货还在 {code:704} 吗？条子今晚在查 {clue:B3 泳馆}。{warn:02:30 前把 0719 的交易录像和账本交出来}，不然我们亲自上楼找人。',
      '! 【发件人：{who:老K} · {code:02:14}】 别装死，我知道你回兰庭公寓了。再不回话，老规矩办。',
      '我指尖发凉，又点开了草稿箱——里面压着一份还没发出去的加密举报名单与地下洗钱录像附件：',
      '! 【草稿箱 · 收件人：{code:9021 专线} · 状态：待发送】 已拿到「夜城地下洗钱与涉毒」完整现场录像与核心人员名单，暂藏 {code:704} 衣柜旧机。今晚若我失联，备用凭证在 {clue:B3 0719 柜}。—— {name:X.C.}',
      state.photo
        ? '{code:02:30} 就在几分钟后！怪不得{name:许川}发现门锁换了进不来，急得连夜在交友软件上撩我开门——他拼了命想拿走的就是这份要命的录像和名单！'
        : '{code:02:30} 就在几分钟后！这间 {code:704} 的上一任租客藏了这么要命的录像和名单，马上就有人要找上这扇门——我得赶紧把书桌和门口查清楚！',
    ],
    actions,
    'oldphone',
  )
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
  if (state.stage !== 'door') {
    state.doorScratched = true
    inspect('入户门  /  猫眼与新锁芯', '锁孔边有崭新的划痕', [
      '昏暗的楼道里空无一人，但门垫旁斜放着一把{clue:还在滴水的黑伞}。',
      '我收回视线，顺手扫了一眼下午刚换的防盗门新锁芯——{warn:锁孔边缘多出几道崭新的金属划痕}。刚才有人拿旧钥匙插进来硬拧过，发现换锁了才不得不停手！',
    ])
    return
  }
  if (state.doorIntro) return startConfrontation(state.confrontRound)
  state.doorIntro = true
  state.patience = 3
  state.confrontRound = 0
  sound.play('heartbeat')
  sound.speak('n1_door_0')
  panel(
    'visit',
    '入户门  /  黄铜猫眼',
    '「阿澈，开下门？」',
    [
      '昏暗的楼道里，穿黑 T、戴银链的男人全身湿透。雨水顺着眉骨往下淌，{name:许川}微微偏头看着猫眼，嘴角挂着温柔又带着几分勾人的笑。',
      '> 「别怕，真不是坏人。楼下大厅冷得要命，我又淋成这样，能不能先进去借条毛巾擦擦？顺便……提前兑现咱俩的约会。」',
      '他笑得再好看，眼神里的紧绷却骗不了摄影师的眼睛。我攥紧手里那台旧手机，决定{clue:隔着新换的防盗门，拿物证把他的谎言一层层扒下来}！',
    ],
    [['开始对峙：拆穿他的谎言', () => startConfrontation(0)]],
  )
}

const confrontRounds = [
  {
    tag: '猫眼指证  /  第一回合',
    title: '拆穿他的第一个谎言',
    voice: 'n1_lie_1',
    rebuttalVoice: 'n1_reb_1',
    lie: '? {name:许川}：「我真就住对面那栋楼，昨晚看附近的人离得近才找你聊的。咱俩才刚配对，{warn:我以前从没来过兰庭公寓，更没见过你这间屋}。」',
    prompt: '从你搜集到的物证中，选出最直接打脸这句话的证据：',
    valid: ['photo'],
    needHint: '提示：如果手里还没拿到证明他住过 704 的铁证，可以先退回房间检查「书桌相框」。',
    rebuttal: [
      '> {me:林澈}：「从没来过？你交友软件的背影头像，构图和窗外红霓虹根本就是我这间卧室！相框背板里还夹着你的 {code:704} {clue:退租押金条}！」',
      '猫眼里，{name:许川}脸上的笑意骤然僵了半秒。走廊灯光映出他沉下来的眼神。',
    ],
  },
  {
    tag: '猫眼指证  /  第二回合',
    title: '拆穿他的第二个谎言',
    voice: 'n1_lie_2',
    rebuttalVoice: 'n1_reb_2',
    lie: '? {name:许川}：「行吧，摄影师眼神真毒——我上个月确实租过 {code:704}。可退租那天我就搬干净了，{warn:今晚纯粹是刷到你心动，想正经约你见面，哪有什么别的心思}。」',
    prompt: '选出能揭穿他“原本打算用旧钥匙偷溜进屋、因为换锁失败才被迫加好友哄开门”的铁证：',
    valid: ['keyReceipt'],
    needHint: '提示：书桌相框背面的五金店配钥匙小票，能直接拆穿他的真实打算。',
    rebuttal: [
      '> {me:林澈}：「纯粹约会？退租当晚 {code:19:40} 你在五金店{warn:私配了一把 704 的旧门钥匙}！你是刚才拿旧钥匙插进来，发现我下午{clue:刚换了新锁芯}拧不开，进不去屋，才急着在软件上撩我哄我开门的吧？！」',
      '{name:许川}彻底收起了约会时的轻佻伪装。他抵着门框低低呼出一口气，盯着猫眼的目光陡然变得锋利又危险。',
    ],
  },
  {
    tag: '猫眼指证  /  终极回合',
    title: '逼出他真正的目的',
    voice: 'n1_lie_3',
    rebuttalVoice: 'n1_reb_3',
    lie: '? {name:许川}：「……嘴真利，小狗还会咬人。好，我坦白：搬走那天太急，我落了台存着工作资料的旧手机在衣柜里，锁换了我进不去，怕吓着你才出此下策。{warn:里面就是点普通工作文件}，递给我，我拿了就走。」',
    prompt: '拿出最致命的底牌，逼他说出实话：',
    valid: ['phone'],
    needHint: '',
    rebuttal: [
      '> {me:林澈}：「普通工作文件？一个叫 {who:老K} 的人刚发来短信，说 {code:02:30} 就要派人上 {code:704} 抢录像和账本！草稿箱里还压着一封发给 {code:9021} 的举报名单——{name:许川}，你到底招惹了什么人？外面那些人是不是马上就要找上来了？！」',
      '隔着猫眼，{name:许川}瞳孔猛地一缩。他刚张开嘴想说什么——',
      '走廊尽头的电梯突然「叮」地一声亮了！{warn:至少三个人急促杂乱的脚步声，正冲着 704 狂奔而来！}',
    ],
  },
]

function evidenceList() {
  const list = []
  if (state.photo) {
    list.push(['photo', '出示【书桌相框 & 704 退租押金条】'])
    list.push(['keyReceipt', '出示【五金店配钥匙小票 & 下午刚换的新锁芯】'])
  } else {
    list.push(['windowOnly', '出示【落地窗内侧的旧掌印】'])
  }
  if (state.card) list.push(['card', '出示【床头旧书里的 0719 泳馆卡】'])
  if (state.box) list.push(['box', '出示【前租客杂物箱里的 0719 红牌钥匙】'])
  if (state.unlockedPhone) list.push(['phone', '出示【加密旧手机 · “老K”短信与 9021 举报名单】'])
  return list
}

function renderConfrontHud(roundIndex, warnMsg = '') {
  const hud = document.createElement('div')
  hud.className = 'confront-hud'
  const left = document.createElement('span')
  left.textContent = warnMsg || '对峙进度 ' + (roundIndex + 1) + ' / 3　·　出示矛盾证物'
  if (warnMsg) left.style.color = '#ff8489'
  const pips = document.createElement('div')
  pips.className = 'pips'
  pips.title = '许川剩余耐性'
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('i')
    if (i >= state.patience) dot.className = 'lost'
    pips.append(dot)
  }
  hud.append(left, pips)
  $('text').prepend(hud)
}

function startConfrontation(roundIndex, warnMsg = '') {
  stopCrisis()
  state.confrontRound = roundIndex
  const r = confrontRounds[roundIndex]
  const ev = evidenceList()
  const hasValid = ev.some(([id]) => r.valid.includes(id))
  const choices = ev.map(([id, labelText]) => [
    labelText,
    () => {
      if (r.valid.includes(id)) {
        sound.play('unlock')
        sound.speak(r.rebuttalVoice)
        if (roundIndex < 2) {
          panel('visit', '证词击破！', '他无话可说', r.rebuttal, [
            ['趁胜追击，继续逼问', () => startConfrontation(roundIndex + 1)],
          ])
        } else {
          sound.play('shock')
          panel('visit', '真相撕裂  /  楼道警报', '「老K」的人提前上楼了！', r.rebuttal, [
            ['听门外急促的脚步声（进入 25 秒危机抉择）', startCrisis],
          ])
        }
      } else {
        state.patience--
        sound.play('shock')
        if (state.patience <= 0) {
          sound.speak('n1_fail_0')
          panel(
            'visit',
            '时间耗尽  /  局势失控',
            '电梯门开了！',
            [
              '> {name:许川}脸色骤变：「别磨蹭了，没时间了！楼道电梯刚响，{who:老K} 的人已经上来了——」',
              '几轮无效试探耗光了最后的窗口期。楼道里杂乱的脚步猛地冲到门口，混乱中我慌乱拧开门锁想看清外面，门板却被一股巨力狠狠撞开！',
            ],
            [['继续', () => ending(0)]],
          )
          shakeStory()
          return
        }
        startConfrontation(roundIndex, '这条证物没打中破绽！许川警觉飙升（剩余耐性 ' + state.patience + '/3）')
        shakeStory()
      }
    },
  ])
  if (!hasValid || roundIndex === 0) {
    choices.push([
      '先稳住他，退回房间补搜书桌/纸箱物证',
      () => room('搜查书桌相框、床头旧书和遗留纸箱，收集齐证物后再回门口指证'),
    ])
  }
  const lines = [r.lie, r.prompt]
  if (!hasValid && r.needHint) lines.push('! ' + r.needHint)
  panel('visit', r.tag, r.title, lines, choices)
  renderConfrontHud(roundIndex, warnMsg)
  if (!warnMsg && r.voice) sound.speak(r.voice)
}

function startCrisis() {
  stopCrisis()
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
        '关掉屋里所有灯，拉开门把许川拽进来藏身，屏息躲过搜查',
        () => {
          stopCrisis()
          ending(1)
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
  bgEl.classList.remove('darkened', 'blur-end')
  videoEl?.classList.remove('active', 'darkened', 'blur-end')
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
        if (item.branch?.length) queue.splice(index + 1, 0, ...item.branch.map((b) => ({ ...b })))
        index++
        renderStep()
      }
      choicesEl.append(btn)
    }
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
    else sound.stopVoice()
    if (typeof step.tension === 'number') sound.tension(step.tension)
    speakerEl.textContent = step.who || ''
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
      portraitEl.src = portrait ? '/' + portrait.replace(/^\/+/, '') : '/visitor.webp'
      portraitEl.dataset.role = 'name'
      portraitEl.hidden = false
    } else {
      portraitEl.hidden = true
    }
    sceneTagEl.textContent = (step.scene ? step.scene + '　·　' : '') + (index + 1) + ' / ' + queue.length
    choicesEl.replaceChildren()

    const rendered = renderLine(step.text)
    lineEl.className = step.role === 'doc' ? 'is-doc' : ''
    lineEl.replaceChildren(...rendered.childNodes)

    // Collect text nodes for rich-highlight-preserving typewriter effect.
    const nodes = []
    const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT)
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
      if (step.choices?.length) showChoices(step.choices)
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
      const pause = '。！？…—'.includes(ch) ? 95 : '，、：'.includes(ch) ? 55 : 24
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
        bg: 'visitor.webp',
        fx: 'dark',
        sfx: 'shock',
        tension: 0.92,
        scene: '02:30 · 防线失守',
        text: '就在我犹豫着把门拧开一条缝的瞬间，一只沾满雨水的手猛地卡住了门框——{warn:紧接着走廊尽头的脚步声骤然炸响}！',
      },
      {
        bg: 'n1-end0.jpg',
        fx: 'flash',
        shake: true,
        sfx: 'cabinet',
        scene: '02:30 · 704 玄关',
        text: '哐当一声巨响，门板在仓促冲撞中彻底弹开，门框崩落一地木屑。湿透的{name:许川}一把扣住我的手腕，将那台碎屏旧手机夺进自己掌心。',
      },
      {
        who: '林澈',
        role: 'me',
        voice: 'n1_e0_1',
        text: '「你干什么——放手！」',
      },
      {
        who: '许川',
        role: 'name',
        sfx: 'heartbeat',
        voice: 'n1_e0_2',
        text: '「别出声！」他反手死死抵住裂开的木门，雨水顺着黑 T 恤砸在地板上。我顺着门缝望出去——{warn:昏暗发绿的楼道深处，两道拎着铁器的黑影正不紧不慢地朝 704 逼近}。',
      },
      {
        who: '楼道黑影',
        role: 'who',
        sfx: 'step',
        voice: 'n1_e0_3',
        text: '「门开了。{code:704} 里面还有个生面孔。」',
      },
      {
        who: '许川',
        role: 'name',
        voice: 'n1_e0_4',
        text: '他侧过脸看我一眼，眼底最后一丝先前聊约会时的温度彻底褪尽，只剩下让人发冷的清醒：「本来不想把你拖下水的。现在他们看见你的脸了——就算你现在报警，这层楼也没人来得及护住你。」',
        choices: [
          {
            label: '「他们到底是什么人？你究竟招惹了谁？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e0_5a',
                text: '「夜城地下吃人不吐骨头的那批人。别问了——跟我走消防梯，还是留在这儿跟他们讲道理？」',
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
                text: '他冷笑一声，把旧手机死死攥进裤袋：「这机器里压着几十个人的命。扔给他们？你我今晚都得沉进夜城的江底。」',
              },
            ],
          },
        ],
      },
      {
        bg: 'night.webp',
        darkBg: true,
        fx: 'dark',
        sfx: 'thunder',
        tension: 0.35,
        scene: '02:32 · 雨夜深处',
        text: '楼道里的脚步猛然加速。{name:许川}抄起门边的黑伞卡住门缝，反手攥紧我的胳膊把我拽向卧室阳台的逃生窗。',
      },
      {
        text: '暴雨狠狠砸在落地窗上，对面楼那道红色霓虹像一只冷冷睁开的眼睛。我原本只是想租一间便宜的公寓、赴一场普通的约会——可这一夜过后，我再也回不到那个安稳的局外了。',
      },
    ],
  },
  {
    title: '天亮之前，别回头',
    subtitle: '他在暴雨夜闯进我的房间，却把最滚烫的一次心动留在了门后。',
    steps: [
      {
        bg: 'n1-ep-door.jpg',
        fx: 'dark',
        sfx: 'cabinet',
        tension: 0.9,
        scene: '02:30 · 熄灯之后',
        text: '倒计时还剩最后几秒。我咬牙一拍墙边开关——整间 704 瞬间坠入彻底的漆黑。',
      },
      {
        sfx: 'unlock',
        text: '我拉开门，一把攥住湿透的{name:许川}的手腕将他拽进玄关，反手极轻地合上门、拨死暗栓。玄关逼仄得转不开身，他带着暴雨寒气和滚烫体温的胸膛瞬间撞进我怀里。',
      },
      {
        sfx: 'heartbeat',
        text: '几乎就在同一秒——{warn:沉重杂乱的脚步声停在了 704 门口}！',
      },
      {
        who: '门外陌生人',
        role: 'who',
        sfx: 'step',
        voice: 'n1_e1_1',
        text: '「停一下。门垫上放着把湿伞，刚滴的水。敲门看看。」',
      },
      {
        shake: true,
        sfx: 'knock',
        text: '咚！咚！两声粗暴的拍门声震得我耳膜发麻。门缝底下那一线暖黄走廊光，被两双黑皮鞋的影子死死切成了几段。',
      },
      {
        shake: true,
        sfx: 'click',
        text: '咔哒——一阵缓慢而刺耳的金属下压声响起！{warn:门外的人竟然伸手试探性地往下拧了一下门把手！}',
      },
      {
        who: '许川',
        role: 'name',
        sfx: 'heartbeat',
        voice: 'n1_e1_2',
        text: '我的呼吸几乎骤停。黑暗里，{name:许川}顺势将我半护在墙角与他胸膛之间，沾着雨水的手掌轻轻覆上我微颤的唇瓣，滚烫的薄唇几乎贴着我耳廓压出极低的气音：「别抖……你下午换的新锁，救了咱俩一命。」',
      },
      {
        who: '门外陌生人',
        role: 'who',
        voice: 'n1_e1_3',
        text: '门外僵持了足足十秒。终于有人压着火低声骂了一句：「屋里黑得像没人，锁也打不开，那小子肯定早顺消防梯溜了！去楼下车库堵！」',
      },
      {
        sfx: 'step',
        tension: 0.22,
        text: '杂乱的脚步声跑向楼梯间，声控灯啪地熄灭。世界重新只剩下窗外哗啦啦的雨声，以及近在咫尺、两颗撞得震耳欲聋的心跳。',
      },
      {
        bg: 'n1-end1.jpg',
        fx: '',
        scene: '02:38 · 暗室余温',
        text: '屋里依然不敢开灯。我们背靠木门缓缓滑坐到地板上，门缝底下那线暖黄的走廊光切过他湿透的锁骨。我摸黑扯来一条干毛巾，凑近替他擦掉顺着颈侧往下滑的雨水。',
      },
      {
        text: '湿黑的发梢滴着水，蹭在我白衬衫的领口。我的指尖刚擦过他锁骨上那根冰凉的细银链，一只滚烫的大手突然反手攥住了我的手腕。',
      },
      {
        who: '许川',
        role: 'name',
        sfx: 'heartbeat',
        voice: 'n1_e1_4',
        text: '昏暗里，{name:许川}微微倾身凑近，鼻尖几乎抵着我的鼻尖，眼神沉得像要把人吸进去：「{me:林澈}，刚才门外那些人真敢动手——你就不怕我进门先把你怎么样？」',
        choices: [
          {
            label: '指尖轻轻勾住他颈间的银链：「说实话，昨晚刷到我头像的时候，真一点没心动？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                sfx: 'heartbeat',
                voice: 'n1_e1_5a',
                text: '他喉结狠狠滚了一下，干脆扣着我的后颈把额头抵上来，湿热的呼吸扫过唇缝：「本来只是冲衣柜里的东西来的。可看到你那张白衬衫照片的时候，确实起了私心——刚刚隔着猫眼看你拆穿我，我满脑子都是怎么把你按在门后堵住嘴。」',
              },
              {
                who: '林澈',
                role: 'me',
                text: '还没等我回嘴，他的唇已经带着雨夜的凉意与惊人的热度轻轻压了下来——极克制、却又致命地在唇角碾过一寸，让我整个人耳根烫得发麻。',
              },
            ],
          },
          {
            label: '「手松开。帮你是怕门外那帮人连累我，少自作多情。」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e1_5b',
                text: '他低低笑出声，胸腔震动顺着贴近的衣料传过来，拇指轻轻摩挲着我手腕内侧跳得飞快的脉搏：「嘴这么硬，脉搏怎么跳得比我还快？林摄影师，你耳朵都红透了。」',
              },
              {
                who: '林澈',
                role: 'me',
                text: '他没有松手，反而顺势替我理了理被他黑 T 蹭湿的白衬衫领口，温热的指腹若有似无地擦过我喉结，眼神里满是肆无忌惮的纵容。',
              },
            ],
          },
          {
            label: '「草稿箱里那个 9021……今晚过去以后，我们还能再见面吗？」',
            branch: [
              {
                who: '许川',
                role: 'name',
                voice: 'n1_e1_5c',
                text: '他空出另一只手把旧手机里的电话卡干脆折成两半，在昏暗里认真望着我的眼睛，指腹极轻地摩挲过我眼尾：「{code:9021} 的事，你不知道比知道安全。至于见面——这笔账结完，我可没打算放过救过我的小狗。」',
              },
              {
                who: '林澈',
                role: 'me',
                text: '他倾身在我发烫的眉骨上极轻地落下一吻，像盖下一个不准反悔的印章。',
              },
            ],
          },
        ],
      },
      {
        tension: 0.08,
        scene: '04:15 · 门后相依',
        text: '后面的夜里，谁也没再提门外那些人。他把旧手机里的数据备份完毕、彻底抹除定位，干脆脱下外搭的黑外套罩在我肩上。我们紧挨着坐在门后的黑暗里，直到窗外雨声渐歇，我困得歪头靠在他宽阔的肩头睡了过去。',
      },
      {
        bg: 'n1-ep-dawnkey.jpg',
        fx: '',
        sfx: 'unlock',
        tension: 0.02,
        scene: '06:05 · 破晓之后',
        text: '再睁眼时，暴雨已经彻底停了。清冷的蓝金色晨光斜斜铺在胡桃木书桌上，我身上还盖着他那件带着淡淡冷松香与雨味的黑色外套。',
      },
      {
        text: '屋里空无一人，入户门从外面轻轻合着。书桌靠窗的位置，整整齐齐叠着昨晚那条微潮的白毛巾；毛巾旁边，静静放着一把锃亮的{clue:银色防盗门钥匙}——正是他退租当晚私配的那一把旧钥匙。',
      },
      {
        who: '书桌上的字条',
        role: 'doc',
        voice: 'n1_e1_note',
        text: '旧钥匙还你，虽然早拧不开你的新锁了。外套先放你这儿当押金——等风声彻底散了，来拿外套那天，拍贴机见。这一次，换我正经追你。　—— {name:许川}',
      },
    ],
  },
  {
    title: '白日清场',
    subtitle: '天亮了，风波看似平息，但夜城水下的暗流才刚刚露出一角。',
    steps: [
      {
        bg: 'n1-ep-door.jpg',
        fx: 'dark',
        sfx: 'cabinet',
        tension: 0.88,
        scene: '02:30 · 挂链封门',
        text: '我不打算把自己的命赌在一个刚认识一天的陌生人嘴上。倒计时跳到最后一刻，我猛地伸手将沉重的{clue:黄铜机械防盗链}死死卡进锁槽！',
      },
      {
        sfx: 'send',
        text: '几乎同时，我在加密旧手机的草稿末尾添上「{code:兰庭公寓 704 · 有人持械上楼}」，狠狠按下发送给 {code:9021 专线} 的键——紧接着用自己的手机一键拨通 {code:110}，按下免提举到门缝边！',
      },
      {
        who: '门外陌生人',
        role: 'who',
        shake: true,
        sfx: 'shock',
        voice: 'n1_e2_1',
        text: '「操！里面报警了，还开了免提！快撤！」杂乱的脚步声在走廊里慌忙调头，争先恐后地朝楼梯间狂奔而去。',
      },
      {
        bg: 'visitor.webp',
        fx: 'siren',
        tension: 0.45,
        scene: '02:32 · 门缝十厘米',
        text: '而在防盗链拉出的那道冰冷缝隙外，湿透的{name:许川}没有急着跑，只是隔着猫眼与门缝静静看了我一眼。',
      },
      {
        who: '许川',
        role: 'name',
        voice: 'n1_e2_2',
        text: '他眼底没有半点被坏事的怨恨，反而掠过一丝极浅、近乎赞许的笑意：「干得漂亮，{me:林澈}。又换锁又报警，比我想象的清醒多了。」',
      },
      {
        sfx: 'step',
        text: '远处街道已经传来由远及近的尖锐警笛声。他弯腰收起门垫上滴水的黑伞，利落地转身没入了消防楼梯间的阴影里。',
      },
      {
        bg: 'n1-end2.jpg',
        fx: 'siren',
        tension: 0.2,
        scene: '03:15 · 红蓝警灯',
        text: '三分钟后，红蓝警灯映亮整条湿漉漉的街道。夜班保安和几名神色极其凝重的便衣警员先后赶到了 {code:704}。',
      },
      {
        text: '奇怪的是，当我把衣柜里那台碎屏旧手机交出去、顺口提起草稿箱里的 {code:9021 专线} 时，带队便衣的脸色骤然一沉，立刻用信号屏蔽袋单独封存了手机，只反复叮嘱我今晚的事不要外传。',
        choices: [
          {
            label: '「那位叫许川的前租客……他是通缉犯吗？」',
            branch: [
              {
                who: '带队警官',
                role: 'doc',
                voice: 'n1_e2_3a',
                text: '他合上笔录本，停顿了两秒才平静地看着我：「他不是通缉犯。其余的，超出你作为报案人的知情范围了。」',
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
                text: '警官眼神一凛，迅速拍下照片留档，低声提醒我：「最近离夜城商业中心地下三层远一点，那边正在清查。」',
              },
            ],
          },
        ],
      },
      {
        fx: '',
        tension: 0.03,
        scene: '06:00 · 雨过天晴',
        text: '清晨六点，暴雨彻底散去。楼下马路上的红蓝警灯缓缓退进朦胧的晨雾里。',
      },
      {
        text: '屋里重新归于寂静。黄铜防盗链还稳稳挂在门上，我正准备去洗把脸，余光忽然扫到门缝底下的小水洼旁，静静躺着一张不知何时被塞进来的对折湿纸条。',
      },
      {
        who: '门缝下的湿纸条',
        role: 'doc',
        sfx: 'notify',
        voice: 'n1_e2_note',
        text: '够冷静，林摄影师。记住，别轻易相信夜城里主动靠近你的陌生人——尤其是牵扯到 {code:0719} 的地方。{clue:B3 泳馆水太深，别一个人去}。另外，欠你的拍贴机合照我记着账。　—— {name:许川}',
      },
    ],
  },
]

function ending(index) {
  stopCrisis()
  record('ending1' + index)
  const data = endingScripts[index]
  playCinema({
    tag: '第一夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三',
    title: data.title,
    subtitle: data.subtitle,
    steps: data.steps,
    actions: [
      ['回到 25 秒危机抉择', startCrisis, true],
      [
        '重玩猫眼谎言指证',
        () => {
          state.patience = 3
          sound.tension(0.84)
          startConfrontation(0)
        },
      ],
      ['返回房间补查证物', () => room()],
      [
        '前往第二夜 · 夜泳',
        () => {
          home()
          select(2)
        },
      ],
      ['返回封面', home],
    ],
  })
}
function night1Notes() {
  const lines = [
    '我是{me:林澈}，25 岁自由摄影师，今天刚搬进{code:兰庭公寓 704}，下午第一时间就{clue:换了全新的防盗门锁芯}。',
  ]
  if (state.stage !== 'window')
    lines.push('落地窗内侧有前租客留下的旧掌印；卧室深处传来震动，手机蓝牙搜到了近距离设备 {code:XC-704}。')
  if (state.doorScratched) lines.push('入户门新锁芯边缘有崭新的金属划痕——有人刚才拿旧钥匙插进来硬拧过！')
  if (state.photo)
    lines.push(
      '书桌相框背后藏着两张单据：{name:许川}是 {code:704} 上一任租客（{code:7 月 19 日}退租），且退租当晚在五金店{warn:私配了旧门钥匙}。因为我下午换了新锁，他进不来才装网友哄我开门！',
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
    state.card = true
    record('card')
    inspect(
      '床头柜  /  两本旧书',
      '书页里滑出的蓝卡',
      [
        '暖黄台灯旁叠着两本上一任租客走得太急落下的旧书。我顺手翻开底下那本，一张磨损的蓝绿色卡片从书页间滑了出来。',
        '卡片右上角印着醒目的 {code:0719} 和双波浪图标，边角沾着早已干涸的水渍，背面印着「{clue:夜城商业中心 B3 泳馆}」。',
        '卡背空白处，有人用铅笔极轻地写了一行字：{clue:0719 柜 · 停电后取}。',
      ],
      undefined,
      'card',
    )
  }
  if (id === 'boxes') {
    state.box = true
    record('key')
    inspect(
      '墙角纸箱  /  前租客遗留杂物',
      '0719 红牌黄铜钥匙',
      [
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
  stopCinema()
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
  if (document.body.classList.contains('diving')) {
    $('tips').textContent = '水下潜行禁止自动导航！请用 WASD / 摇杆亲自游向目标，红光时屏息静止，安全时按空格换气。'
    return
  }
  world.walk(currentChapter ? currentChapter.target() : night1Target()[1])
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
