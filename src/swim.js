import { sound } from './sound.js'
import { found, record, openArchive } from './archive.js'

const $ = (id) => document.getElementById(id)
const rules = [
  '本池仅设六条泳道。凌晨一点后，严禁进入第七道。',
  '夜间无救生员，请勿回应哨声。水下有人向你挥手，请立即上岸。',
  '最末一条被红笔划掉了。透过灯光能读出五个字，「周野已离职」。',
]
const objectives = {
  rules: '查看泳池须知',
  locker: '检查 0719 柜',
  clock: '查看泳馆时钟',
  chair: '调查救生椅',
  start: '走到第六出发台',
  goggles: '捡起池底的泳镜',
  seven: '靠近数字 7',
}
const endings = [
  [
    '替班',
    '上岸前我回了一声哨。周野的手从我的指缝里滑了出去。',
    '天亮了。保洁员把一件制服搭在高椅上，问我昨晚怎么又没下班。',
    '门外有人提着两杯豆浆，喊了声「林澈」。我想应他，嘴里却只吹出两短一长。工牌上写着周野。',
  ],
  [
    '永不靠岸',
    '我牵着他，游进第七道。水的尽头是一扇亮着灯的窗，窗后有人正低头给我发消息。',
    '「再游一趟就去吃早饭？」周野问。我点点头。',
    '我们在每一次转身时接吻。游到第一千个来回，钟上还是两点十七分。',
  ],
  [
    '迟到的早饭',
    '我把泳镜留在池底，拉着周野，从第六道原路游回去。岸上那些人一个个散了。',
    '他坐在台阶上，第一次有了影子。电子钟往前走了一分钟。',
    '街口那家店刚开门。我把一杯热豆浆推给他。「周教练，明早还来吗？」',
    '他隔着桌子牵住我，掌心终于暖起来。「约会的时候，叫我周野。」',
  ],
]

export function nightSwim({ world, room, panel, inspect, home, next }) {
  let read = false,
    seenClock = false,
    unlocked = false,
    whistle = false,
    goggles = false,
    under = false,
    close = false
  let air = 100,
    ticker,
    previous
  function target() {
    if (under) return goggles ? 'seven' : 'goggles'
    if (!read) return 'rules'
    if (!unlocked) return seenClock || found('key') ? 'locker' : 'clock'
    return whistle ? 'start' : 'chair'
  }
  function roam(hint) {
    $('objective').textContent = objectives[target()]
    room(hint)
  }
  function begin() {
    sound.tension(0.22)
    panel(
      'visit',
      '第二夜  /  夜城商业中心 B3',
      '周野，29 岁',
      [
        '我叫林澈。去年夏天，我追过教我游泳的周野。最后一堂课，我约他游完去街口喝豆浆。「说好了，算约会。」',
        '那晚后来的事，我一点也想不起来。直到今夜，手机弹出一条我给自己设的提醒。「七月十九日，去泳馆接周野。欠他一顿早饭。」',
        found('card')
          ? '我刷了在公寓找到的许川的泳卡。闸机喊了一声「林澈」。周野从池边朝我伸出手。'
          : '闸机亮起来，显示我上次入场是整整一年前。周野从池边朝我伸出手。「还算约会吗？」',
      ],
      [
        [
          '握住他的手',
          () => {
            close = true
            roam('他手心很凉。池边有张新贴的告示。')
          },
        ],
        ['先去看池边的告示', () => roam('拖动环顾 · 点击左上角目标可自动走近')],
      ],
    )
  }
  const back = ['回到泳馆', () => roam()]
  function readRules() {
    read = true
    inspect('夜间泳池使用须知', '六条泳道', rules, [['记下规则', () => roam()]])
  }
  function clock() {
    seenClock = true
    inspect(
      '池边  /  电子钟',
      '02:17',
      [
        '秒点闪了六十次，数字纹丝不动。时钟下面贴着一张许川签过字的检修单。',
        '「0719 的密码我调成了停电那一刻的时间，四位数。周野，别再进水里找人了。」',
      ],
      [back],
    )
  }
  function openLocker() {
    unlocked = true
    record('plan')
    sound.play('unlock')
    inspect(
      '0719 柜  /  失物袋',
      '泳道的另一头',
      [
        '许川画的泳道图上，第六道通往兰庭公寓。柜门背面是我的字，落款是去年七月十九日。',
        '「02:17，停电。我和许川一起下的水。他先浮上来，发现我不见了，吹了两短一长。」',
        '「周野听见哨声才跳下去。他把我推上岸，自己没上来。」',
        '「我问许川，救我的人叫什么。他说我已经问了七遍。林澈，写下来。别再忘了周野。」',
      ],
      [['收好泳道图', () => roam()]],
      'plan',
    )
  }
  function locker() {
    if (unlocked) return openLocker()
    const choices = [
      [
        '输入四位密码',
        () => {
          if (input.value === '0217') return openLocker()
          tip.textContent = '锁闪了两下红灯。试试电子钟停住的时刻。'
          input.select()
        },
      ],
      back,
    ]
    if (found('key')) choices.unshift(['试试公寓里的黄铜钥匙', openLocker])
    inspect(
      '更衣区  /  0719 柜',
      '一把旧式密码锁',
      ['纸条上写着「时间停在哪一分钟，密码就留在哪一分钟。」'],
      choices,
    )
    const input = document.createElement('input')
    input.id = 'pin'
    input.inputMode = 'numeric'
    input.maxLength = 4
    input.placeholder = '– – – –'
    input.setAttribute('aria-label', '储物柜密码')
    input.oninput = () => (input.value = input.value.replace(/\D/g, ''))
    input.onkeydown = (e) => {
      if (e.key === 'Enter') $('options').querySelector('[aria-label="输入四位密码"]').click()
    }
    const tip = document.createElement('small')
    tip.setAttribute('role', 'status')
    $('text').append(input, tip)
  }
  function chair() {
    whistle = true
    record('whistle')
    sound.play('whistle')
    inspect(
      '救生椅  /  红绳',
      '第二只哨子',
      [
        '椅子明明是空的，脚下的瓷砖却一滴一滴地湿了。椅面上躺着一只哨子，周野脖子上还有一只。',
        '纸签上的字已经洇开。「许川的求救信号，两短一长。若在水下听到，无论多想他，都不要吹回去。」',
        '背面有行小字。「带人回来要走原路。千万别把失物也带回来。」',
      ],
      [['记下纸签', () => roam()]],
      'whistle',
    )
  }
  function start() {
    if (!read || !unlocked) {
      return inspect(
        '第六出发台',
        '他拦住了我',
        [read ? '「0719 里还留着你上次的记录。看完再决定。」' : '「别急着下来，先把告示读完。」'],
        [back],
      )
    }
    panel(
      'visit',
      '第六道  /  深水区',
      '「这回换我等你。」',
      [
        '周野停在水边。他试着往出口走了一步，脚踝下的水线却跟着他往前挪了一步。「这一年，我最远只走到这儿。」',
        close
          ? '我又握住他冰凉的手。「你把我送上过岸。这回换我带你出去。」'
          : '我拉住他胸前的红绳。「你救了我一次。告诉我，怎么才能把你带出去？」',
        '「闭眼换气，第六道旁边就会多出一条路。你得先找到那晚掉的泳镜，才能看清我困在哪儿。」',
        '下潜后可随时上浮换气，调查时氧气暂停消耗。',
      ],
      [['潜入第六道', dive], back],
    )
  }
  function changeDepth(submerged) {
    clearInterval(ticker)
    under = submerged
    document.body.classList.toggle('diving', under)
    sound.environment(under ? 'dive' : 'pool')
    sound.tension(under ? 0.68 : 0.25)
    world.dive(under)
  }
  function oxygen() {
    $('air').querySelector('meter').value = air
    $('air').querySelector('b').textContent = Math.ceil(air) + '%'
    $('air').classList.toggle('low', air < 25)
  }
  function dive() {
    changeDepth(true)
    sound.play('splash')
    air = 100
    oxygen()
    previous = performance.now()
    ticker = setInterval(() => {
      const now = performance.now()
      const elapsed = Math.min(500, now - previous)
      previous = now
      if (
        document.hidden ||
        document.body.dataset.view !== 'room' ||
        document.querySelector('dialog[open]')
      )
        return
      air = Math.max(0, air - elapsed / 420)
      oxygen()
      if (air <= 0) surface('氧气耗尽，周野把我拉回池边。')
    }, 120)
    roam(goggles ? '戴着泳镜，第七道又出现了。' : '光从水底照上来。找找落在池底的东西。')
  }
  function surface(hint = '回到了第六道。已恢复呼吸。') {
    changeDepth(false)
    sound.play('gasp')
    roam(hint)
  }
  function takeGoggles() {
    goggles = true
    record('goggles')
    sound.play('bubble')
    inspect(
      '池底  /  失物',
      '一副断掉的泳镜',
      [
        '这是周野那副黑泳镜。断带上写着「失物请投进 0719 信箱」。背面是我刻给他的两个字，林澈。',
        found('key')
          ? '齿槽里那段黑橡胶，就是从这里撕下来的。'
          : '我刚捡起它，身后就多了一串气泡。每一颗里都有个缩小的我。',
        '我把镜片放到眼前。六号道底下，浮出了另一个数字。',
      ],
      [['隔着镜片看过去', () => roam()]],
      'goggles',
    )
  }
  function seven() {
    sound.play('heartbeat')
    panel(
      'visit',
      '水下  /  第七道',
      '他捂住了我的嘴。',
      [
        '周野从身后扣住我的手腕，把我拉进他怀里。红绳缠上我的手，水面不知什么时候已经站满了人。',
        '所有人都长着我的脸。高椅上那个人把哨子放进嘴里。两短，一长。',
        '周野在我手心写了四个字。「别再想我。」',
      ],
      [['看向水底的周野', choice]],
    )
  }
  function choice() {
    const options = [
      ['回应高椅上的哨声', () => finish(0)],
      ['握紧他的手，游向第七道', () => finish(1)],
    ]
    if (whistle) options.push(['照纸签做，留下泳镜，带他原路返回', () => finish(2)])
    else options.push(['先上浮，检查那张救生椅', () => surface()])
    panel(
      'visit',
      '02:17  /  水下',
      '「如果我也只是你想出来的呢？」',
      [
        '我终于记起他推我上去前说的最后一句话。「豆浆要热的。」我抓住那条断掉的镜带，还是松了手。',
        close ? '他的手指仍旧冰凉。和我下水前握过的一样。' : '他的哨子还挂在胸口，响声却来自头顶。',
      ],
      options,
    )
  }
  function finish(index) {
    clearInterval(ticker)
    sound.environment('pool')
    sound.tension(0.06)
    sound.play(['whistle', 'bubble', 'gasp'][index])
    record('ending2' + index)
    const [title, ...lines] = endings[index]
    panel('ending', '第二夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三', title, lines, [
      [
        '回到水下抉择',
        () => {
          sound.environment('dive')
          sound.tension(0.68)
          choice()
        },
      ],
      ['上岸补查线索', () => surface()],
      ['前往第三夜 · 请勿同时回头', next],
      ['返回封面', home],
    ])
  }
  function notes() {
    const lines = read ? [...rules] : ['池边有一张夜间使用须知。']
    if (seenClock) lines.push('电子钟停在 02:17。')
    if (unlocked) lines.push('去年七月十九日，许川先上岸吹哨，周野下水救我。我醒来就忘了他的名字。去第六出发台接他。')
    if (whistle) lines.push('纸签上写着，走原路，留下失物。')
    if (goggles) lines.push('断掉的泳镜能看见第七道。')
    inspect('林澈  /  调查手记', '夜泳', lines, [
      ['继续调查', () => roam()],
      ['查看档案', openArchive],
    ])
  }
  $('notes').onclick = notes
  $('surface').onclick = () => surface()
  const actions = { rules: readRules, clock, locker, chair, start, goggles: takeGoggles, seven }
  return {
    begin,
    target,
    visit(id) {
      actions[id]()
    },
    stop() {
      clearInterval(ticker)
      document.body.classList.remove('diving')
      sound.environment('pool')
      $('surface').onclick = $('notes').onclick = null
    },
  }
}
