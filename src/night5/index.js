import { sound } from '../sound.js'
export { build } from './station.js'

export const area = {
  eye: 1.58,
  spawn: [0, 3.32],
  pitch: -0.08,
  bounds: [-4.22, 4.22, -1.25, 3.88],
  obstacles: [],
  corners: [],
  spots: {
    counter: { name: '值班台', at: [0, 1.29, -2.02], stand: [0, -0.63] },
    rack: { name: '伞架', at: [-3.47, 1.25, -2.09], stand: [-3.13, -0.84] },
    case: { name: '玻璃展柜', at: [3.22, 1.12, -2.05], stand: [2.92, -0.78] },
    files: { name: '档案柜', at: [4.47, 1.47, 1.54], stand: [3.12, 1.54] },
    board: { name: '末班车时刻表', at: [-4.49, 1.65, 1.36], stand: [-2.9, 1.36] },
  },
}

export const clues = [
  ['n5a', '黑伞里的乘车票', '地铁站 · 伞架', '木柄上系着蓝丝带。票背写着「从北口出来，车在等你。」'],
  [
    'n5b',
    '停在零点十七的腕表',
    '地铁站 · 玻璃展柜',
    '我送陆沉的表，快了七分钟。表停在 00:17，事故发生在 00:10。',
  ],
  [
    'n5c',
    '0719 失物登记表',
    '地铁站 · 档案柜',
    '陆沉报失了「男朋友」。表上贴着我们的合照，背面写着我家的地址。',
  ],
]

export const endings = [
  [
    '已被认领',
    '陆沉签完名，我手腕上多了一根细绳，绳子那端系着一张牛皮纸标签。',
    '他带我回了家，把我安放在床的左边。我的手能感到他的体温，嘴却再也没张开过。',
    '每晚他临睡前都要问我一句，「林澈，你今晚也愿意留下吗？」',
  ],
  [
    '保管期无限',
    '我把表单塞回抽屉。广播报完末班车，钟又跳回了零点十分。',
    '陆沉很熟练地替我换上新工牌，把杯子里凉掉的豆浆换成热的。',
    '「你好，我是今晚带你值班的陆沉。」他眼睛红了，嘴角却还是笑的。',
  ],
  [
    '北口见',
    '我附上两段录音，把「男朋友」改成「黑伞」。陆沉签收了伞。我手腕上的编号褪去，闸机亮起绿灯。',
    '「愿意。」陆沉说。隔了五年，他终于答了我那晚的问题。',
    '他朝我伸出手，等着。我牵住他，和他一起走出北口。',
    '雨里，一辆车靠边停下。司机摇下车窗，「两位，谁叫的代驾？」',
  ],
]

const shifts = [
  ['counter', '接听值班电话'],
  ['rack', '核对来电人的黑伞'],
  ['case', '检查银色腕表'],
  ['board', '查末班车到站记录'],
  ['files', '找出对应的登记表'],
  ['counter', '和陆沉核对失物'],
]

export function create({ model, room, inspect, panel, finish, record }) {
  let shift = 0
  let heldHand = false
  let readBack = false
  const target = () => shifts[shift][0]
  const together = (...args) => panel('visit', ...args)
  function advance(stage) {
    shift = Math.max(shift, stage)
    sound.tension([0.1, 0.2, 0.26, 0.38, 0.44, 0.64][shift])
    model?.update(shift)
  }
  function roam(hint) {
    room(hint)
  }
  const back = ['回到值班室', () => roam()]
  function begin() {
    shift = 0
    heldHand = readBack = false
    advance(0)
    together(
      '第五夜  /  夜城地铁 · 北街站',
      '陆沉，32 岁',
      [
        '我叫林澈。今晚第一次来北街站替班，跟夜班站务员陆沉一起核对失物。',
        '他替我别好胸牌，递来一杯热豆浆。「半勺糖，对吧？」我没告诉过他。',
        '值班台的电话响了。「你来接。先听失主怎么说，再找东西。」',
      ],
      [
        [
          '轻轻握住他的手',
          () => {
            heldHand = true
            roam('他用拇指敲了两下我的掌心。电话还在响。')
          },
        ],
        ['别好胸牌，开始值班', () => roam('先接电话。点击左上方目标可自动走近。')],
      ],
    )
  }
  function counter() {
    if (shift === 5) return reunion()
    sound.play('phone')
    advance(1)
    inspect(
      '内线  /  来电显示 0719',
      '「我把伞落在车上了。」',
      [
        '「黑伞，弯木柄。我男朋友系的蓝丝带，结太紧，解不开。车票卷在伞柄里。」',
        '男人压低声音。「能替我转给陆沉吗？有件事，我想亲口问他。」',
        '陆沉递给我一支铅笔。「先对外观，再查伞里藏了什么。」',
      ],
      [['记下来电人的证词', () => roam()]],
    )
  }
  function wrong(title, line, retry) {
    sound.play('click')
    inspect('退回  /  证词不符', title, [line], [['重新核验', retry], back])
  }
  function rack() {
    if (shift === 0) return inspect('伞架', '三把黑伞', ['每一把都还在滴水。先听听失主怎么说。'], [back])
    if (shift >= 2) return ticket()
    inspect(
      '来电记录  /  外观核验',
      '来电人丢的是哪一把？',
      ['证词里提到了木头、蓝丝带，还有一个解不开的结。三把黑伞的吊牌都写着「北街站」。'],
      [
        ['A　银弯柄，蓝丝带', () => wrong('材质不符', '来电人说是木柄。', rack)],
        ['B　木弯柄，蓝丝带', secret],
        ['C　木弯柄，蓝色橡皮圈', () => wrong('没有打结', '橡皮圈上没有那个解不开的结。', rack)],
        back,
      ],
    )
  }
  function secret() {
    inspect(
      '来电记录  /  隐匿物核验',
      '握住 B 号伞',
      ['伞尖往地上滴水。电话里那个人已经挂断了。该检查哪里？'],
      [
        [
          '解开丝带找车票',
          () => wrong('只有一道勒痕', '正因为结打不开，失主才把车票藏到了别处。', secret),
        ],
        ['展开伞布找车票', () => wrong('布面全是水', '票是卷起来的。哪里放得下这样细的纸卷？', secret)],
        ['拧下木柄末端', ticket],
        back,
      ],
    )
  }
  function ticket() {
    if (shift < 2) {
      advance(2)
      record('n5a')
      sound.play('unlock')
    }
    inspect(
      'B 号伞  /  证词吻合',
      '黑伞里的乘车票',
      [
        '票面印着「07 月 19 日，北街站，末班」。背面是我的字，「从北口出来，车在等你。」',
        '纸卷里还有一张维修小票。「银色男表，黑皮带。按顾客林澈要求，调快七分钟。」',
        '我记得修表师傅问过，为什么偏要快七分钟？因为从站台走到北口，正好七分钟。',
      ],
      [['收好乘车票', () => roam()]],
      'n5a',
    )
  }
  function display() {
    if (shift < 2)
      return inspect('玻璃展柜', '寄存的表', ['三只男表。需要失主的凭证才能取出。'], [back])
    if (shift >= 3) return watch()
    inspect(
      '展柜  /  查验维修凭证',
      '找到小票对应的表',
      ['维修单上的描述是银色男表，黑皮带。柜里只剩下三只还没被人取走。'],
      [
        ['银壳黑皮带，00:17', watch],
        ['银壳金属带，00:10', () => wrong('表带不符', '维修单写着黑色皮带。', display)],
        ['铜壳黑皮带，00:24', () => wrong('表壳不符', '来修的是银色男表。', display)],
        back,
      ],
    )
  }
  function watch() {
    if (shift < 3) {
      advance(3)
      record('n5b')
      sound.play('heartbeat')
    }
    inspect(
      '玻璃展柜  /  背盖刻字',
      '「陆沉，等我下班。」',
      [
        '是我送陆沉的表。分针停在 00:17，表镜上裂了一道缝。',
        '「你从站台掉下去那晚，我伸手去拉你。表磕在站台边，就停了。」',
        '陆沉指着西墙。「把时间校准，就能调出事故当晚的通话。」',
      ],
      [['去查当晚的记录', () => roam()]],
      'n5b',
    )
  }
  function board() {
    const trains = {
      3: '回库车　／　归档 0703',
      10: '末班车　／　归档 0719',
      17: '空车通过　／　归档 0717',
    }
    if (shift >= 4) return recordings()
    if (shift < 3) {
      const rows = Object.entries(trains).map(
        ([minute, train]) => '00:' + minute.padStart(2, '0') + '　' + train,
      )
      return inspect('西墙  /  07 月 19 日', '行车记录', rows, [back])
    }
    inspect(
      '西墙  /  行车记录',
      '把表拨回事故那一刻',
      ['腕表停在 00:17，维修单上说这块表快七分钟。滑动刻度，找出当时的列车。'],
      [['调取此刻的档案', retrieve], back],
    )
    const box = document.createElement('div')
    box.style.cssText = 'padding:16px;background:#0a191e;border:1px solid #405b5e;text-align:center'
    const display = document.createElement('output')
    display.style.cssText = 'color:#faba72;font:36px monospace;letter-spacing:.16em'
    const dial = document.createElement('input')
    dial.type = 'range'
    dial.min = '0'
    dial.max = '30'
    dial.value = '17'
    dial.setAttribute('aria-label', '校准腕表分钟数')
    dial.style.cssText = 'display:block;width:100%;height:44px;margin:0;accent-color:#efb679'
    const info = document.createElement('div')
    info.style.cssText = 'font-size:14px;color:#abd2c9;letter-spacing:.05em'
    info.setAttribute('role', 'status')
    function readTime() {
      display.value = '00:' + dial.value.padStart(2, '0')
      info.textContent = trains[dial.value] || '本站无列车停靠'
    }
    function retrieve() {
      if (dial.value !== '10') {
        sound.play('click')
        info.textContent = '核对失败。把分针从 17 往回拨七格。'
        return
      }
      advance(4)
      sound.play('unlock')
      recordings()
    }
    const row = document.createElement('div')
    row.style.cssText = 'display:flex;align-items:center;gap:10px;margin:8px 0'
    for (const delta of [-1, 1]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = delta < 0 ? '−' : '+'
      btn.setAttribute('aria-label', delta < 0 ? '减一分钟' : '加一分钟')
      btn.style.cssText =
        'font-size:22px;min-width:44px;min-height:44px;border:1px solid #567375;border-radius:8px;flex:none'
      btn.onclick = () => {
        dial.value = String(Math.max(0, Math.min(30, Number(dial.value) + delta)))
        readTime()
      }
      row.append(btn)
    }
    row.insertBefore(dial, row.lastChild)
    dial.oninput = readTime
    box.append(display, row, info)
    document.getElementById('text').append(box)
    readTime()
  }
  function recordings() {
    inspect(
      '0719  /  五年前的今天 · 录音转写',
      '末班车进站前后',
      [
        '00:09　林澈转接陆沉。刚才报失黑伞的声音，是我。',
        '「陆沉，我借了你的伞，今晚来还。明天我要去外地，你愿意跟我走吗？」',
        '00:10　急刹声。陆沉哭着打回值班台。「快帮我找找，求你了……」',
        '接线员问他丢了什么。他脱口而出，「我男朋友。」',
      ],
      [['保存两段录音', () => roam('录音已保存。东墙的 0719 抽屉开了。')]],
    )
  }
  function files() {
    if (shift < 4)
      return inspect(
        '东墙  /  档案柜',
        '抽屉锁着',
        ['抽屉接着一根细线，一直通到西墙的行车记录板。'],
        [back],
      )
    if (shift < 5) {
      advance(5)
      record('n5c')
      sound.play('shock')
    }
    inspect(
      '0719  /  五年前的今天',
      '遗失物品　男朋友',
      [
        '登记人　陆沉。失物特征　林澈，左眼下有颗痣，睡觉时喜欢抓着我的手。',
        '接线员把他的回答原样填进了失物栏。我挽起袖子，手腕上也印着 0719。',
        '抽屉里压着五年的交接单。每晚替班的人都是我。',
      ],
      [
        ['翻到背面', reverse],
        ['合上抽屉', () => roam()],
      ],
      'n5c',
    )
  }
  function reverse() {
    readBack = true
    inspect(
      '0719  /  登记细则',
      '填错的那一栏',
      [
        '「签收后，失物永归认领人。无人签收，每晚退回本站。」',
        '「误登为失物的人，凭当晚录音更正。原主签收实物后，误登者可离站。」',
        '我把两段录音对在一起。陆沉要找的是我，可那晚我弄丢的，是借他的那把伞。',
      ],
      [['记下更正办法', () => roam('去值班台，把登记表交给陆沉。')]],
    )
  }
  function reunion() {
    together(
      '值班台  /  最后一次核验',
      '「林澈，我认得你。」',
      [
        '陆沉把自己的名字写在认领人那一栏。笔尖悬在纸上，手抖得厉害。',
        heldHand
          ? '他又敲了两下我的掌心。我想起来，这是我们在人多的地方偷偷说喜欢的暗号。'
          : '他把我那杯豆浆推过来。「这么多年，你还是喝半勺糖。」',
        '「每晚你都问我，怎么知道你喝半勺糖。」他低下头。「可五年前你问我的那句话，我一直没来得及答。」',
      ],
      [['接过他的笔', decision]],
    )
  }
  function decision() {
    const choices = [
      ['签字，让他认领我', () => finish(0, decision)],
      ['暂不认领，退回档案柜', () => finish(1, decision)],
      readBack ? ['附上录音，把遗失物改成黑伞', () => finish(2, decision)] : ['再看一眼登记表背面', reverse],
    ]
    inspect(
      '0719  /  结案',
      '最后一栏，处理意见',
      [
        '闸机上亮着红字。「0719，失物不得自行离站。」',
        readBack
          ? '只要改对这一栏，我就能自己走到他身边。'
          : '表单正面只有两个选项。纸张背面有什么字透了过来。',
      ],
      choices,
    )
  }
  function notes() {
    const lines = ['值班守则　先核外观，再查隐匿物。']
    if (shift >= 1) lines.push('黑伞，弯木柄，蓝丝带。车票卷在伞柄中。')
    if (shift >= 2) lines.push('维修单　银壳，黑皮带，调快七分钟。')
    if (shift >= 3) lines.push('表停在 00:17。西墙行车记录对应东墙档案柜。')
    if (shift >= 4) lines.push('0719 录音　00:09 我借了陆沉的伞。00:10 陆沉报失了男朋友。')
    if (readBack) lines.push('附上录音更正失物，原主签收后，误登者就能离站。')
    inspect('林澈  /  调查手记', '失物招领处', lines, [back])
  }
  const actions = { counter, rack, case: display, files, board }
  return {
    begin,
    target,
    objective: () => shifts[shift][1],
    visit: (id) => actions[id](),
    notes,
    stop() {},
  }
}
