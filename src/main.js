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
import { record, found } from './archive.js'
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

let world, state, delay, tipTimer, lastMeter, currentChapter
const targets = {
  window: ['查看窗外', 'window'],
  locate: ['寻找信号源', 'closet'],
  door: ['查看门外的人', 'door'],
}
function view(screen) {
  document.body.dataset.view = screen
  if (currentChapter) {
    world.mode(screen === 'room', currentChapter.target())
    return
  }
  world?.mode(
    screen === 'room',
    state.stage === 'locate' ? null : targets[state.stage][1],
    state.stage === 'locate',
  )
}
function progress(stage) {
  state.stage = stage
  $('objective').textContent = targets[stage][0]
  sound.tension({ window: 0.17, locate: 0.48, door: 0.81 }[stage])
}
function distance(meters) {
  const label = typeof meters === 'string' ? meters : Math.max(0.1, meters).toFixed(1) + ' m'
  if (label === lastMeter) return
  lastMeter = label
  document.querySelectorAll('.dist').forEach((el) => (el.textContent = label))
}
function room(hint) {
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
function panel(type, tag, title, lines, choices, photo = false) {
  $('tag').textContent = tag
  $('subject').textContent = title
  $('text').replaceChildren()
  if (photo) {
    const still = new Image()
    still.src = photo === true ? 'night.webp' : photo + '.webp'
    still.alt = photo === true ? '许川背对我站在这间公寓的窗前' : title
    still.classList.toggle('clue', photo !== true)
    $('text').append(still)
  }
  for (const line of lines) {
    const p = document.createElement('p')
    p.textContent = line
    $('text').append(p)
  }
  buttons($('options'), choices)
  view(type)
  $('story').scrollTop = 0
}
function inspect(tag, title, lines, choices = [['继续调查', () => room()]], photo = false) {
  panel('read', tag, title, lines, choices, photo)
}

function message(text, side = '') {
  const line = document.createElement('div')
  line.className = side === 'stamp' ? 'stamp' : 'bubble ' + side
  if (text === 'photo') {
    const img = new Image()
    img.src = 'night.webp'
    img.alt = '许川的背影，照片里的窗帘和我家一样'
    img.width = 300
    img.height = 200
    img.style.height = 'auto'
    line.append(img)
  } else line.textContent = text
  $('messages').append(line)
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
      next: () => {
        home()
        select(3)
      },
    })
    currentChapter.begin()
    return
  }
  sound.play('phone')
  state = { stage: 'window', photo: false, opened: false, flirt: false, warned: false }
  $('messages').replaceChildren()
  distance('12 m')
  progress('window')
  message('昨天  23:42  ·  你们第一次配对', 'stamp')
  message('林澈，明早楼下那台拍贴机旁边见？')
  message('许川，你就放一张背影，我怎么认你？', 'me')
  message('我穿黑 T。你穿头像那件白的，我来认你。')
  message('好啊，第一次约会，你可别放我鸽子。', 'me')
  message('今天  02:17', 'stamp')
  chat(
    ['你一个人在家吗？'],
    [
      respond('怎么，想过来陪我？', () => {
        state.flirt = true
        invitation()
      }),
      respond('你怎么离我这么近？', invitation),
    ],
  )
}

function invitation() {
  chat(
    [
      state.flirt ? '想。靠窗那半张床，还给我留着吗？' : '我能看见你卧室的窗户。别开灯。',
      '你把窗帘换短了？以前一刮风，我就得往你怀里躲。',
    ],
    [
      respond('我今天才搬来。你在哪儿？', () =>
        chat(
          ['看窗户。往有红光的地方看。'],
          [['放下手机，去窗边', () => room('拖动环顾 · 点击标记或左上角目标靠近')]],
        ),
      ),
    ],
  )
}
function checkWindow() {
  if (state.stage !== 'window') {
    inspect('落地窗', '两个人的倒影', [
      '我往左挪了一步。玻璃里那个穿白 T 的我，晚了半拍。',
      '他身后站着一个穿黑 T 的男人。两只手都捂在我耳朵上。',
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
    '十二米之外',
    [
      '对面楼至少隔着四条车道。雨水把红色的霓虹拖得很长。',
      '掌心刚好贴上一个比我大一圈的手印。手印在屋里这一面。',
      '我忽然想起一件小事。以前打雷，有人总会从背后捂住我的耳朵。可我怎么也想不起他的脸。',
    ],
    [
      [
        '查看新消息',
        () => {
          distance('8 m')
          chat(
            ['photo', '这张头像是你拍的。拍完你说，下次打雷，也要我陪你。'],
            [
              respond('照片里的床，为什么是我的？', () => {
                progress('locate')
                chat(
                  [
                    state.photo
                      ? '相框背面那句「再追一次」，我当真了。'
                      : '我们在这间屋里住了两年。你搬走那天，连相框都没带。',
                    '阿澈，我想跟你去拍张合照。可我走不出这间屋。',
                    '跟着距离找我。数字越小，我就越近。',
                  ],
                  [['打开距离定位', () => room('留意右下角的距离 · 越近数字越小')]],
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
    '书桌  /  相框',
    state.stage === 'window' ? '许川的头像' : '同一张照片',
    [
      '显示器旁边立着一张照片。黑色短袖，银链，左臂上有一道浅浅的伤疤。',
      '那道疤是给我煎蛋时烫的。他疼得吸气，还要拿胳膊蹭我的嘴唇，让我亲一下就好。',
      '原来我记得他。连他那天把蛋煎糊了都记得。',
    ],
    [
      [
        '翻到背面',
        () => {
          state.photo = true
          inspect('照片背面  /  去年七月', '给我的男朋友林澈', [
            '「门铃又坏了。以后我回来就敲两下，停一停，再敲一下。」',
            '「你呢，只要在门里回我一下，停一停，再敲两下。我就知道你在等我。」',
            '落款是许川。底下还有一行我的字。',
            '「说好了，谁先忘了，另一个就再追他一次。第一次约会还去楼下拍张合照。」',
          ])
        },
      ],
      ['放回相框', () => room()],
    ],
    true,
  )
}
function knocked() {
  progress('door')
  distance('1 m')
  sound.play('step')
  delay = setTimeout(() => sound.play('step'), 320)
  room('门外响了两声。我等着第三声，掌心忽然一麻。')
}
function closet() {
  if (state.stage === 'window')
    return inspect('衣柜', '锁住的柜门', ['把手冰得像一块湿铁。背后，窗户上传来指甲刮擦玻璃的轻响。'])
  if (state.opened)
    return inspect('衣柜', '第二部手机', [
      '手机里只有我一个联系人，备注是「男朋友」。',
      '我熄了屏幕。漆黑的玻璃上，有人把下巴轻轻搁在了我肩上。',
    ])
  const options = [
    [
      '拉开柜门',
      () => {
        world.unlock()
        state.opened = true
        record('oldphone')
        sound.play('cabinet')
        view('transition')
        delay = setTimeout(() => {
          sound.play('shock')
          inspect(
            '衣柜  /  旧手机',
            '我看到了自己的名字',
            [
              '一部亮着的旧手机，屏幕上是我们的聊天。每一条消息都左右颠倒。',
              '我点开最后一段通话。许川喘得很急。背景里响起两短一长的哨声。',
              '我点开了通讯录。唯一的联系人是「男朋友 · 林澈」。最后一次通话，正好一年前。',
              '手机轻轻震动。屏幕上浮出一行字。',
              '「门外那个我记得怎么回来。我只记得，你说过会等我。你还记得怎么回我吗？」',
            ],
            [['拿起旧手机', knocked]],
          )
        }, 1250)
      },
    ],
    ['听他的话，退后', knocked],
  ]
  if (state.stage === 'door') return inspect('衣柜', '要打开吗？', ['门外的男人在等我。'], options)
  distance('1 m')
  sound.play('heartbeat')
  chat(['别打开。', '隔着屏幕，你还能认出我。我怕你看见我现在的样子。'], options)
}
function door() {
  if (state.stage !== 'door') {
    inspect('入户门  /  猫眼', '声控灯灭了', ['楼道里空无一人。门垫上却放着一把黑伞，伞尖还在滴水。'])
    return
  }
  if (state.warned) return decision()
  sound.play('heartbeat')
  panel(
    'visit',
    '入户门  /  猫眼',
    '「终于见面了。」',
    [
      '黑色 T 恤湿透了。男人抬头看着猫眼，像是能透过它看见我。',
      state.flirt ? '「阿澈，靠窗那半张床，还给我留着吗？」' : '「阿澈。是我，许川。让我进去吧。」',
      '手里的手机又震了一下。',
    ],
    [
      [
        '低头看手机',
        () =>
          chat(
            [
              '别让他进来。',
              '我还在你房间里。',
              '上次你选了我，他在外面敲了一整夜。',
              '这次你要是只让他进去，我怎么办？',
            ],
            [['再看一眼猫眼', listenAtDoor]],
          ),
      ],
    ],
  )
}
function listenAtDoor() {
  panel('visit', '入户门  /  猫眼', '他又抬起了手。', ['指节轻轻抵住门板。'], [])
  sound.play('step')
  delay = setTimeout(() => {
    sound.play('step')
    delay = setTimeout(() => {
      sound.play('phone')
      state.warned = true
      decision()
    }, 650)
  }, 320)
}
function decision() {
  const choices = [
    ['打开门，让他进来', () => ending(0)],
    ['反锁房门，相信手机里的人', () => ending(1)],
  ]
  if (state.photo) choices.push(['试着回应敲门声', knockBack])
  choices.push([
    '离开门口，继续调查',
    () => {
      room(state.photo ? '' : '想起他说过的相框。我走向书桌。')
      if (!state.photo) world.walk('desk')
    },
  ])
  panel(
    'visit',
    '门内  /  门外',
    '两个许川',
    [
      '门外敲了两下。许川收回了手。停了一拍，掌心的手机替他震完了第三下。',
      '门外的人怔住了。「原来最后一下在你那儿。我一直以为，是你不肯回我。」',
      state.photo
        ? '我想起相框背面的约定。他们在等同一个回答。'
        : '「阿澈，去看看书桌上那张照片。我们把暗号写在背面了。」',
    ],
    choices,
  )
}
function knockBack() {
  inspect(
    '入户门  /  暗号',
    '我抬起手',
    ['玻璃相框后面的字，在眼前一闪而过。'],
    [
      [
        '敲两下，停一停，再敲一下',
        () => {
          sound.play('knock')
          inspect(
            '暗号  /  回声',
            '一模一样',
            ['走廊尽头传来了完全一样的节奏。许川摇摇头。', '「那是我敲的。你呢？」'],
            [
              ['再试一次', knockBack],
              ['放下手', decision],
            ],
          )
        },
      ],
      [
        '敲一下，停一停，再敲两下',
        () => {
          sound.play('step')
          view('transition')
          delay = setTimeout(() => {
            sound.play('step')
            delay = setTimeout(() => {
              sound.play('step')
              distance('0 m')
              panel(
                'visit',
                '暗号  /  回应',
                '他笑了。',
                [
                  '「原来你还记得。」',
                  '门外的人抬起左手。那道浅浅的烫伤，和照片上一模一样。',
                  '窗上的手印一点点淡了。隔着门板，我感觉到有人用拇指蹭了蹭我的掌心。',
                  '手机里的距离从一米，变成了零。',
                ],
                [['把手贴在他掌心的位置', () => ending(2)]],
              )
            }, 320)
          }, 650)
        },
      ],
      ['放下手', decision],
    ],
  )
}
const endings = [
  [
    '多出来的一个人',
    '门开了。许川俯身抱住我，雨水顺着他的下巴滴进我的领口。',
    '手机掉在地上。我低头去捡，屏幕里的许川已经下线。玻璃窗里，有个穿白 T 的人还站在门后，拼命敲着玻璃。',
    '第二天早上，拍贴机吐出四张合照。每一张里我都在笑。许川忽然把他的手机递给我看。',
    '附近的人列表里，多了一个和我一模一样的男人。距离十二米。',
    '「许川，别让他牵你的手。我还在你房间里。」',
  ],
  [
    '零米',
    '「好。」门外的人看了我很久，「那我明天再来追你。」',
    '脚步声渐渐远去。手机上的距离跳到了零。雷声滚过，有人从背后捂住我的耳朵。',
    '「明早去拍照，你穿哪件？」我想回头看看他。那双手却移到了我的眼睛上。',
    '「阿澈，留在屋里吧。只要你永远不回头，我就可以一直是他。」',
  ],
  [
    '再追我一次',
    '屏幕上，昨晚的「第一次配对」往上一滑，露出整整两年的聊天记录。最后一条停在去年今天。',
    '「许川，明年今天，就算我忘了，你也得回来。」',
    '玻璃里，窗前的男人走到门口，和猫眼里那个人重叠。雷声响起。我一开门，许川的手已经捂住了我的耳朵。',
    '「我叫许川。」他松了手，红着耳朵重新追我，「明早有约吗？」',
    '「有啊。约了个穿黑 T 的男生拍照。」我拉住他的衣角。「要不，咱们现在就下去拍一张？」',
  ],
]
function ending(index) {
  record('ending1' + index)
  if (index === 0) sound.play('unlock')
  else if (index === 1) sound.play('shock')
  else sound.play('send')
  sound.tension(0.05)
  const [title, ...lines] = endings[index]
  panel('ending', '第一夜  ·  结局 ' + ['一', '二', '三'][index] + '  /  三', title, lines, [
    [
      '回到敲门前',
      () => {
        knocked()
      },
    ],
    [
      '前往第二夜 · 夜泳',
      () => {
        home()
        select(2)
      },
    ],
    ['返回封面', home],
  ])
}
function visit(id) {
  if (currentChapter) return currentChapter.visit(id)
  if (id === 'window') checkWindow()
  if (id === 'closet') closet()
  if (id === 'desk') desk()
  if (id === 'door') door()
  if (id === 'bed') {
    record('card')
    inspect(
      '床头柜',
      '习惯',
      [
        '床头有两杯水。一杯加了冰，另一杯温热。',
        '我明明只倒了一杯。可手伸出去的时候，我很自然地把温的那杯留给了他。',
        '杯底压着许川的泳卡。六条细线，最下面那条一直划到卡片外。',
      ],
      undefined,
      'card',
    )
  }
  if (id === 'boxes') {
    record('key')
    inspect(
      '搬家纸箱',
      '旧地址',
      [
        '纸箱上贴着两张快递单。寄件人许川，收件人林澈。',
        '箱底有把钥匙。红牌写着 0719，齿槽里卡着半截黑橡胶。',
        found('goggles')
          ? '缺口和泳镜断掉的地方刚好吻合。周野来过这里。'
          : '红牌上还有一行小字，夜城商业中心地下三层。',
      ],
      undefined,
      'key',
    )
  }
}
function home() {
  opening++
  clearTimeout(delay)
  clearTimeout(tipTimer)
  sound.tension(0)
  view('cover')
  currentChapter?.stop()
  currentChapter = null
  chapterModule = null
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
$('task').onclick = () => world.walk(currentChapter ? currentChapter.target() : targets[state.stage][1])
$('mobile').onclick = () => chat([], [['收起手机', () => room()]])
$('home').onclick = () => $('confirm').showModal()
$('confirm').onclose = () => {
  if ($('confirm').returnValue === 'exit') home()
}
