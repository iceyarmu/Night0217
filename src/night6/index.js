import { sound } from '../sound.js'
export { build } from './car.js'

const seat = [0, 0]
export const area = {
  fixed: true,
  eye: 1.3,
  spawn: seat,
  pitch: -0.102,
  bounds: [0, 0, 0, 0],
  corners: [],
  obstacles: [],
  spots: {
    ticket: { name: '湿车票', at: [-0.405, 1.067, -0.947], stand: seat },
    wheel: { name: '方向盘', at: [0, 1.104, -0.48], stand: seat },
    radio: { name: '收音机', at: [0.476, 0.985, -0.65], stand: seat },
    mirror: { name: '后视镜', at: [0.227, 1.487, -0.596], stand: seat },
    glove: { name: '手套箱', at: [1, 0.853, -0.685], stand: seat },
    wiper: { name: '雨刮器', at: [-0.285, 1.028, -0.57], stand: seat },
  },
}
export const clues = [
  [
    'n6a',
    '浸湿的乘车票',
    '驾驶室 · 挡风玻璃',
    '站北口的旧车票，缠着黑伞上的蓝丝带。曾有人叮嘱我，雨夜过桥，不走河堤。',
  ],
  [
    'n6b',
    '后视镜里的合照',
    '驾驶室 · 后视镜',
    '我把一枚戒指套在顾言的小指上。镜里映出一串倒过来的电台频率，1.79。',
  ],
  ['n6c', '公寓门禁卡', '副驾 · 手套箱', '缺角的白卡，红绳断了，背面贴着一张兰庭公寓的合租广告。'],
]
export const endings = [
  [
    '乘客已送达',
    '我照着导航的指示停车，给后座解了锁。黑伞一下子撑开，雨水往车里灌。',
    '「还好你在。」他伸手，和顾言十指相扣。两个人都穿着那套我精挑细选的结婚西服。',
    '他们走后，手机里弹出乘客评价。「代驾师傅长得真像我爱人。」',
  ],
  [
    '包车到天亮',
    '我和顾言约好了，天亮就去登记。在那之前，每过一座桥，我们就接一次吻。',
    '吻到第七十三次时，他用领带遮住我的眼睛，低声求我别再数了。',
    '那块倒着走的电子表，从来就没有过早上六点。',
  ],
  [
    '只送到这里',
    '到北口时，我把票还给后座那个浑身湿透的自己。我对他说，「你先走吧，他会晚一点到。」',
    '顾言在路灯下吻我。雨点穿过他的后背，落在我的脸上。他松开沾满水汽的手，低声说，「这回不用再来接我了。」',
    '清晨，我在公交车上醒来。身边的座位空着，掌心里有两枚尺寸正好的戒指。',
    '我刷开兰庭公寓的门。一个穿白衬衣的男人探出半张脸，「是来看房的吗？」',
  ],
]

const tasks = [
  ['ticket', '捡起湿车票'],
  ['wiper', '清除挡风玻璃积水'],
  ['wheel', '通过第一个路口'],
  ['mirror', '确认后座乘客'],
  ['radio', '寻找深夜电台'],
  ['wheel', '通过第二个路口'],
  ['glove', '打开手套箱'],
  ['wheel', '决定终点'],
]
export function create({ model, room, panel, inspect, finish, record, found }) {
  let step = 0,
    close = false,
    frequency = 885,
    attempts = 0
  const target = () => tasks[step][0]
  function resume(hint) {
    document.getElementById('objective').textContent = tasks[step][1]
    room(hint)
  }
  const back = ['回到驾驶座', () => resume()]
  function begin() {
    model?.wipe(false)
    model?.passenger(false)
    model?.junction(0)
    model?.radio('88.5')
    sound.tension(0.3)
    panel(
      'visit',
      '第六夜  /  地铁北口',
      '顾言，35 岁',
      [
        '凌晨两点，我在地铁北口醒来。手机上有条自己设的提醒。「接今晚第一单，就能见到顾言。」',
        '代驾单号 0719，目的地是城郊殡仪馆。车牌我没看，手已经拉开了这辆黑色轿车的门。',
        '车主倚在副驾上。他把湿漉漉的领带扯松，熟练地替我拉过安全带。「林师傅，开慢点。我想多看你一会儿。」',
        '见我盯着他的小指，顾言摘下戒指，迎着顶灯转给我看。内圈刻着我的小名「阿澈」。',
      ],
      [
        [
          '握住他的手，问戒指的事',
          () => {
            close = true
            resume('「你订小了一号，我只能戴在小指上。」')
          },
        ],
        ['接下这笔订单', () => resume('拖动环顾 · 点击左上角目标可转向线索')],
      ],
    )
  }
  function ticket() {
    if (step === 0) {
      record('n6a')
      step++
    }
    inspect(
      '北口  /  末班车',
      '蓝色丝带',
      [
        found('n5a')
          ? '我认出了陆沉那把黑伞上的蓝丝带。北口的票根，怎么又回到了这里？'
          : '挡风玻璃下塞着一张旧车票。蓝色丝带上还缀着一小片黑伞布。',
        '票背有一行被水泡开的铅笔字。「雨夜过桥。河堤的涵洞，水会漫过车顶。」',
        '顾言用拇指替我抹掉眼角的水。我愣了一下。雨根本没落到我脸上。',
      ],
      [back],
      'n6a',
    )
  }
  function wiper() {
    if (!step) return inspect('雨刮器', '有东西卡住了', ['一小截蓝丝带。车票被压在刮片下面。'], [back])
    if (step > 1)
      return inspect(
        '雨刮器',
        '玻璃上留下三个字',
        ['「送我回去。」笔画都朝车里，像是我自己写的。'],
        [back],
      )
    inspect(
      '第一个路口  /  暴雨',
      '看不清路牌',
      ['导航提示我左转，去河堤路。顾言忽然伸手挡住了屏幕。', '「你上次也听它的。」他说。'],
      [
        [
          '打开高速雨刮',
          () => {
            model?.wipe()
            step++
            resume('左转河堤路 · 右转星河桥')
          },
        ],
        back,
      ],
    )
  }
  function drive(direction, stage) {
    sound.play('thunder')
    step = stage
    model?.drive(direction)
    model?.junction(stage === 3 ? 1 : 2)
    if (stage === 3) model?.passenger(true)
    resume(stage === 3 ? '乘客数发生变化　1 → 2' : '手套箱里传来两声闷响。')
  }
  function wheel() {
    if (step === 2)
      return inspect(
        '第一个路口  /  雨夜',
        '导航要求左转',
        ['左边是河堤路，右边是星河桥。雨里有个人在招手，手里打着一把黑伞。'],
        [
          [
            '左转，沿河堤行驶',
            () =>
              loop(
                '水漫进来之前',
                '积水碰到鞋尖的一瞬间，我又回到红灯前。票背的字浓了一点。「雨夜过桥。」',
              ),
          ],
          ['右转，上星河桥', () => drive(-1, 3)],
          back,
        ],
      )
    if (step === 5)
      return inspect(
        '第二个路口  /  桥下',
        '后座有人说话',
        [
          '「师傅，送我去郊外。看见烧纸的地方就停。」那声音跟我一模一样。',
          '顾言轻轻拉住我的袖口。「你还记得刚刚电台里怎么说的吗？」',
        ],
        [
          ['左转，进兰庭巷', () => drive(1, 6)],
          [
            '右转，沿导航去郊外',
            () => loop('同一座桥', '又是那盏红灯。广播里只剩顾言的声音，反复念着「兰庭巷」。'),
          ],
          back,
        ],
      )
    if (step === 7) return confession()
    inspect('驾驶座  /  红灯', '等一等再走', [tasks[step][1] + '。我得弄清这件事。'], [back])
  }
  function loop(title, line) {
    sound.play('shock')
    inspect('导航  /  正在重新规划', title, [line], [['重新选路', wheel], back])
  }
  function mirror() {
    if (step < 3)
      return inspect(
        '后视镜',
        '空着的后排',
        ['座椅上有一小摊水。镜框边夹着一张背面朝外的拍立得。'],
        [back],
      )
    if (step === 3) {
      record('n6b')
      step++
      sound.play('heartbeat')
    }
    inspect(
      '后视镜  /  拍立得',
      '车里有两个我',
      [
        '后排坐着一个穿白衬衣的男人。他在镜子里抬起头，左眼下也有一颗痣。',
        '镜框旁的合照里，我正给顾言戴戒指。顾言在笑，眼睛却红着。',
        '他在拍立得背面写了求助频道。我从镜面读到「1.79 MF」。连小数点也得倒过来。',
      ],
      [back],
      'n6b',
    )
  }
  function radio() {
    if (step < 4)
      return inspect('车载电台', '只有杂音', ['广播主持人说，今晚的点歌号码写在合照背面。'], [back])
    if (step > 4) return broadcast()
    inspect(
      '车载电台  /  FM',
      '找回被盖住的声音',
      ['镜面里是「1.79 MF」。我把旋钮往回拨，顾言的声音偶尔会从沙沙声里钻出来。'],
      [
        [
          '收听这个频道',
          () => {
            if (frequency === 971) {
              step++
              sound.play('send')
              return broadcast()
            }
            attempts++
            hint.textContent =
              attempts >= 2
                ? '把整串文字倒读，试试 FM 97.1。'
                : frequency < 971
                  ? '往高频找。'
                  : '频率太高了。'
          },
        ],
        back,
      ],
    )
    const control = document.createElement('input')
    const display = document.createElement('output')
    const hint = document.createElement('p')
    control.type = 'range'
    control.min = 875
    control.max = 1080
    control.value = frequency
    control.style.cssText = 'width:100%;height:44px;accent-color:#99e3ee;margin:12px 0;touch-action:pan-y'
    control.setAttribute('aria-label', '电台频率')
    display.style.cssText =
      'display:block;text-align:center;font:24px monospace;color:#99e3ee;margin-top:18px'
    function update(delta) {
      control.value = Number(control.value) + delta
      frequency = Number(control.value)
      const value = (frequency / 10).toFixed(1)
      display.textContent = 'FM ' + value
      model?.radio(value)
      hint.textContent = frequency === 971 ? '呼吸声突然清晰了。' : ''
    }
    const row = document.createElement('div')
    row.style.cssText = 'display:flex;align-items:center;gap:10px'
    for (const direction of [-1, 1]) {
      const key = document.createElement('button')
      key.textContent = direction < 0 ? '−' : '+'
      key.style.cssText =
        'font-size:22px;min-width:44px;min-height:44px;border:1px solid #587389;border-radius:8px;flex:none'
      key.onclick = () => update(direction)
      row.append(key)
    }
    row.insertBefore(control, row.lastChild)
    control.oninput = () => update(0)
    update(0)
    document.getElementById('text').append(display, row, hint)
  }
  function broadcast() {
    inspect(
      'FM 97.1  /  去年 7 月 19 日',
      '一条没有发出的语音',
      [
        '「阿澈，我把门卡放手套箱了。今天我陪你去看房子，过桥往兰庭巷拐。你别再一个人住了，好不好？」',
        '接着是急促的雨声、撞碎的玻璃、我的尖叫。一段新闻接了进来。',
        '「河堤涵洞积水，副驾乘客顾某遇难。司机林某获救后，始终坚称车上还有第三个人。」',
      ],
      [back],
    )
  }
  function glove() {
    if (step < 6)
      return inspect('手套箱', '打不开', ['顾言的膝盖顶着盖子。「等进了巷子，我有东西给你。」'], [back])
    if (step === 6) {
      sound.play('unlock')
      step++
      record('n6c')
    }
    inspect(
      '手套箱  /  合租广告',
      '断开的红绳',
      [
        '缺了一个角的门禁卡。背面写着「兰庭公寓，两居室，招一名男性室友」。',
        '断开的红绳下压着一沓代驾单。日期一天接一天，单号全是 0719。最上面那张是我的笔迹。',
        '「我每天醒来都会忘。后座那个我想陪顾言走，我想带他回来。想结束这一夜，就把车票还给他，送他回北口。」',
      ],
      [back],
      'n6c',
    )
  }
  function confession() {
    panel(
      'visit',
      '第三个路口  /  02:17',
      '「我等你开口好久了。」',
      [
        close
          ? '顾言把戒指放在我手心。「这次帮我换大一号，好吗？」'
          : '顾言抬起小指，指根有一圈很深的戒痕。',
        '后座的我伏在椅背上。「我想回到出事以前，陪他去看房。可我醒的时候，他已经在殡仪馆了。」',
        '「那天我躺在医院，没能送他。今晚让我陪他走完最后一程，行吗？」',
        '顾言替我擦掉眼泪。「阿澈，你每晚都来接我。今晚，你想送谁回去？」',
      ],
      [['替他解开安全带', decision]],
    )
  }
  function decision() {
    inspect(
      '导航  /  请选择终点',
      '本次行程还剩十米',
      [
        '路边，穿黑西服的男人撑着伞。后座的我说，「让我下车吧。」',
        '导航仪上，终点旁多了一行很小的字。「订单结束，乘客将离开。」',
      ],
      [
        ['靠边，放后座乘客下车', () => finish(0, decision)],
        ['继续开，带顾言兜风', () => finish(1, decision)],
        ['回北口，注销这笔订单', () => finish(2, decision)],
      ],
    )
  }
  function notes() {
    const lines = ['订单 0719 · 地铁北口至城郊殡仪馆']
    if (step) lines.push('黑伞上的票提醒我，雨夜过桥。')
    if (step >= 4) lines.push('镜面频率「1.79 MF」，请从右往左读。')
    if (step >= 5) lines.push('电台说过桥后去兰庭巷。')
    if (step >= 7) lines.push('把车票还给后座的我，送他回北口，才能注销这笔订单。')
    inspect('林澈  /  调查手记', '午夜代驾', lines, [back])
  }
  const actions = { wiper, glove, ticket, wheel, mirror, radio }
  return {
    begin,
    notes,
    target,
    objective: () => tasks[step][1],
    visit: (id) => actions[id](),
    stop() {},
  }
}
