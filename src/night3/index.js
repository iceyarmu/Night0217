import { sound } from '../sound.js'
export { build } from './garage.js'

export const area = {
  eye: 1.59,
  spawn: [-1.36, 5.85],
  pitch: -0.1,
  yaw: 0.05,
  bounds: [-2.89, 2.89, -6.41, 6.51],
  obstacles: [
    [-3, -2.22, 0.2, 2.42],
    [2.18, 3, -0.36, 0.36],
    [-3, -2.18, -0.36, 0.36],
  ],
  corners: [
    [-1.83, 2.78],
    [-1.83, -0.78],
    [1.81, -0.78],
    [1.81, 0.79],
  ],
  spots: {
    coupe: { name: '红色轿车', at: [-2.22, 0.86, 1.32], stand: [-0.42, 2.36] },
    intercom: { name: '呼叫箱', at: [2.15, 1.45, 0.01], stand: [0.91, 0.53] },
    printer: { name: '缴费机', at: [1.26, 1.35, 6.8], stand: [1.26, 5.61] },
    sign: { name: '绿色出口', at: [0, 2.31, -7.35], stand: [0, -2.84] },
    barrier: { name: '道闸', at: [-1.97, 1.22, -6.98], stand: [-1.52, -5.45] },
  },
}

import './story.css'

export const clues = [
  ['n3a', '红色车钥匙', '红色轿车', '同一针歪线，连皮套里的半张星河酒店停车凭条都一样。'],
  ['n3b', '两张连座电影票', '红色轿车', '七排十八、十九座。我撕掉十八座的一个角，夹进尾灯。'],
  ['n3c', '缺口银戒', '道闸', '两个人都戴着同一枚戒指。口袋里那两下，只有我们知道。'],
]

export const endings = [
  [
    '倒车影像',
    '我们同时回头。栏杆落下，眼前横过一道雨刷。我被关在红车的倒车镜头里了。',
    '我看见散场的我们从电梯里走出来。江述低着头，正在偷看我妈发来的消息。',
    '我急得想喊自己的名字。整座车库响起一个温柔的女声。「倒车，请注意。」',
  ],
  [
    '熟悉的陌生人',
    '第二天，妈给他盛了碗没放香菜的饺子。他笑起来，和江述一模一样。',
    '桌子底下，我悄悄捏了他一下。他低下头，看清我的手，也照着捏了一下。',
    '我的手机亮了。地下二层的呼叫箱发来一段求救录音。没有人说话，只有两下很轻的敲击。',
  ],
  [
    '副驾驶',
    '上了地面，江述把车停在路边。他还在发抖。',
    '他把手藏进我的外套口袋，轻轻捏了一下。这回轮到他害怕了。',
    '我回了两下。一直到雨停，他才肯把手拿出来。',
  ],
]

export function create({ model, world, room, panel, inspect, record, finish }) {
  const body = document.body
  const objective = document.getElementById('objective')
  let toldMom = false
  let stage = 'mark'
  let watching = false
  const steps = {
    mark: ['coupe', '到红车旁做个记号'],
    leave: ['sign', '跟江述走向绿色出口'],
    again: ['coupe', '看看尾灯上有没有票根'],
    call: ['intercom', '接听柱子上的呼叫箱'],
    pass: ['printer', '去缴费机取出场券'],
    guard: ['sign', '替江述看住出口'],
    meet: ['barrier', '牵着他的手走到道闸'],
  }
  const target = () => steps[stage][0]
  const task = () => watching ? '把绿色出口放在画面正中' : steps[stage][1]
  function walk(next, tip) {
    stage = next
    delete body.dataset.shot
    room(tip)
  }
  function scene(shot, speaker, title, lines, choices) {
    body.dataset.shot = shot
    panel('visit', speaker, title, lines, choices)
  }
  function begin() {
    model?.reset()
    sound.tension(0.08)
    sound.play('notify')
    scene('date', '第三夜　·　午夜场散场后', '「你那位室友还来吗？」', [
      '妈又发来一条。「明天包饺子。小江不吃香菜，妈记着呢。」',
      '江述把伞收了，凑过来看我的手机。我们谈了三年恋爱，在我家里，他当了三年室友。',
      '「林澈，明天进门，你打算怎么介绍我？」',
    ], [
      ['回消息给妈「他是我男朋友。」', () => pocket(true)],
      ['「明天咱俩当面跟她说。」', () => pocket(false)],
    ])
  }
  function pocket(send) {
    toldMom = send
    sound.play(send ? 'send' : 'step')
    scene('pocket', '江述　·　商场地下二层', '「手给我。」', [
      send ? '消息旁转着一个小圈。车库里没信号。他盯着那行字看了很久，偷偷截了个图。' :
        '「行。那我就把那件写着最佳室友的短袖扔了。」他说完自己先笑了。',
      '他把我的手揣进衣袋，戒指上的小缺口蹭着我的掌心。第一次在电影院牵手，我怕被人看见，一紧张就捏他一下。',
    ], [['像那天一样，轻轻捏他一下', answer]])
  }
  function answer() {
    sound.play('squeezeTwice')
    scene('pocket', '隔着一层黑色的布', '一下。又一下。', [
      '他在口袋里回了两下。那是他的「我在」。',
      '「你手怎么这么凉？」我抬头看他。他正盯着前面那辆红车。',
      '「阿澈，我们刚刚是不是从这儿走过？」',
    ], [['拿电影票做个记号', () => walk('mark', '点左上角的目标可以自动走近。')]])
  }
  function mark() {
    inspect('车牌尾号 0719', '七排十八座', [
      '我的票是十八座，江述的是十九座。我撕下自己这张的右上角，递给他。',
      '「剩下的夹在车尾灯上。再碰到这辆车，咱们就拿你那一角对对看。」',
    ], [['把缺了角的票根夹好', () => {
      record('n3b')
      model?.ticket(true)
      walk('leave', '绿色出口就在前面。')
    }]], 'n3b')
  }
  function loop() {
    sound.play('thunder')
    scene('dark', '地下二层　·　出口', '我们跨过绿灯下的白线。', [
      '灯一盏盏灭了。黑暗里江述捏了我两下。',
      '走了十几步，脚底还是平的。一阵熟悉的倒车提示音响起来。',
      '「倒车，请注意。」',
    ], [['等灯亮起来', () => {
      world.returnToSpawn()
      model?.alarm()
      walk('again', '又是这辆红车。')
    }]])
  }
  function again() {
    sound.play('unlock')
    inspect('地下二层　·　原来的车位', '撕口严丝合缝。', [
      '江述把手里那一角贴上去。是我们刚夹好的票。',
      '我按了一下车钥匙。尾灯亮了两次。后备厢上躺着另一把一模一样的钥匙，连我缝歪的那一针都在。',
      '「阿澈，先别、别碰它。」他紧张得结巴了一下。柱子上的呼叫箱响了。',
    ], [['拉着江述去接听', () => {
      record('n3a')
      sound.play('phone')
      walk('call')
    }]], 'n3a')
  }
  function call() {
    sound.tension(0.45)
    inspect('紧急呼叫箱　·　通话中', '「阿澈，先别、别碰它。」', [
      '是江述的声音，连结巴的地方都一样。我转头看他。他紧紧抿着嘴。',
      '头顶的摄像头跟着我转。我伸出三根手指。喇叭里传出我的声音。「三。」',
      '江述把我拉出镜头。「刚才它学了钥匙。现在，它在学我们。」',
    ], [['按住通话键「我们怎么出去？」', directions]])
  }
  function directions() {
    scene('date', '车库广播　·　同行人数 02', '「请勿同时回头。」', [
      '「请各取一张出场券。取券时，须有一人看住绿色出口。两人都回头，闸门永久关闭。」',
      '出口在前，缴费机在身后。江述把我的手从他衣袋里拿出来。',
      '他朝亮着绿灯的方向站好。「你先去拿。我在这儿等你。」',
    ], [
      ['松开手，自己去取第一张', () => {
        model?.actor(false)
        walk('pass', '江述看着绿灯。身后的缴费机亮了。')
      }],
      ['我害怕，要他和我一起回头', () => end(0, directions)],
    ])
  }
  function pass() {
    sound.play('cabinet')
    inspect('出场券　·　已取 1 / 2', '第二张怎么也拉不出来。', [
      '屏幕写着「请换下一位」。下方是监控画面。江述背对我，站在绿灯底下。',
      '画面里，一个穿着我那件牛仔衬衫的人走到他身边。那个人转过脸，冲我笑了一下。是我。',
      '可我分明还站在缴费机前。',
    ], [['跑回去接替江述', () => walk('guard', '看着绿灯，让江述去拿第二张。')]])
  }
  function guard() {
    scene('date', '出口前　·　江述', '「这次，换你等我。」', [
      '我赶到时，灯下只有他一个人。我告诉他监控里还有一个我。',
      '「刚才有个声音跟你一模一样，叫我回头。」他低头，跟我十指相扣。',
      '「待会儿就算听见我喊你，也别回头。」',
    ], [['松开手，替他看住出口三秒', watch]])
  }

  function watch() {
    if (!model) return blackout()
    watching = true
    sound.play('heartbeat')
    model.watch((remaining) => {
      if (remaining <= 0) return blackout()
      objective.textContent = remaining > 3 ? '移回视线 · 绿色出口' :
        '看住出口  ' + remaining.toFixed(1) + ' 秒'
      document.getElementById('tips').textContent = remaining > 3 ? '点左上角重新对准绿灯' :
        remaining > 2 ? '背后的机器开始打印。' :
        remaining > 1 ? '「林澈。」江述在身后喊我。' : '「别回头！」另一个江述也在喊我。'
    })
    walk('guard')
  }
  function blackout() {
    watching = false
    model?.watch(null)
    model?.split()
    sound.play('shock')
    sound.tension(0.76)
    scene('dark', '出场券　·　已取 2 / 2', '绿灯灭了。', [
      '江述刚刚松开了我的手，绕到我背后去拿票。',
      '纸还在机器里撕扯。一只冰冷的手，从我身边伸了过来。无名指上那枚缺了口的戒指，硌得我生疼。',
      '「拿好了。快走。」是江述的声音。',
    ], [['借着车灯，看清牵我的人', hand]])
  }
  function hand() {
    sound.play('heartbeat')
    scene('pocket', '道闸前　·　同行人数 02', '是他的外套，他的手。', [
      '他把我往出口拉。我跟着走了两步，身后又响起一串跑得很急的脚步声。',
      '「林澈！你牵着谁呢？」',
    ], [['走到道闸，去看旁边的反光镜', () => walk('meet')]])
  }
  function mirror() {
    record('n3c')
    sound.play('shock')
    scene('twins', '出口反光镜　·　只准两人通行', '我看见了两个江述。', [
      '牵着我的人朝我做了个噤声的手势。两人手里各有一张出场券，无名指上各有一枚缺了口的银戒。',
      '「阿澈，先别、别碰它。」两个人同时开口。连停顿都一样。',
    ], [
      ['问他「明天去哪儿？」', ask],
      ['把牵着的手藏进他口袋', touch],
      ['拉着身边的人一起回头', () => end(0, mirror)],
    ])
  }
  function ask() {
    scene('twins', '出口反光镜', '「去你家，吃饺子。」', [
      toldMom ? '「你给阿姨发了消息。还没发出去。」两个人连我手机上的小圆圈都记得。' :
        '「你答应我了，要当面说。」两张嘴，一前一后，说完同一句话。',
      '镜面上有一点红光。头顶的摄像头又对准了我们。',
    ], [
      ['相信身边的人，跟他出去', () => end(1, mirror)],
      ['把牵着的手藏进他口袋', touch],
    ])
  }
  function touch() {
    sound.play('squeezeOnce')
    scene('pocket', '我的手在他衣袋里', '摄像头看不到这里。', [
      '我像三年前在电影院那样，轻轻捏了他一下。',
      '他也捏了一下。过了很久，还是只有那一下。他凑近我的耳朵。「好点了吗？」',
    ], [
      ['就牵着这只手，走出车库', () => end(1, mirror)],
      ['松手，朝背后伸出手', reach],
    ])
  }
  function reach() {
    sound.play('squeezeTwice')
    scene('pocket', '在我身后', '一下。又一下。', [
      '那个人把我的手揣进他外套口袋，回了我两下。这一次，他没急着带我走。',
      '「我还以为你不认得我了。」他的声音在抖。',
      '我接过他手里那张发皱的出场券。两张一起塞进去，栏杆升了起来。',
    ], [['「江述，跟我回家。」', dawn]])
  }
  function dawn() {
    sound.tension(0.04)
    sound.play(toldMom ? 'notify' : 'phone')
    scene('morning', toldMom ? '清晨　·　两条新消息' : '清晨　·　妈妈来电',
      toldMom ? '那条消息，终于发出去了。' : '「小江跟你在一块儿吗？」',
      toldMom ? [
        '妈回得很快。「知道了。你问问你男朋友，醋里放不放辣？」',
        '江述读了一遍，又把手机递回来。「中间那三个字，你念给我听听。」',
      ] : [
        '江述伸手要关免提。我把他的手拉回来。',
        '「妈，他就在旁边。我们有件事想一起告诉你。」',
      ], [[toldMom ? '靠到他耳边「男朋友。」' : '「妈，江述是我男朋友。」', () => end(2, mirror)]])
  }
  function end(index, replay) {
    sound.tension(index === 2 ? 0 : 0.25)
    body.dataset.shot = ['dark', 'date', 'morning'][index]
    finish(index, () => {
      sound.tension(replay === mirror ? 0.76 : 0.45)
      replay()
    })
  }
  const events = { mark, leave: loop, again, call, pass, guard, meet: mirror }
  function visit(id) {
    if (watching) {
      if (id === 'sign') return
      model?.watch(null)
      watching = false
      return end(0, guard)
    }
    if (id !== target()) return walk(stage, steps[stage][1] + '。')
    events[stage]()
  }
  function notes() {
    const lines = [
      '我叫林澈。明天，我要第一次以男朋友的身份，把江述介绍给我妈。',
      '在电影院，我捏他一下，他就回我两下。今天我们把手藏在他的衣袋里。',
    ]
    if (['call', 'pass', 'guard', 'meet'].includes(stage))
      lines.push('跟着出口走，又回到原处。车库里多了一把一模一样的钥匙。')
    if (['pass', 'guard', 'meet'].includes(stage))
      lines.push('这里会模仿看见、听见的东西。取券时要留一个人看着出口。')
    if (stage === 'meet') lines.push('江述去取第二张券了。灯一灭，就有人牵住了我。')
    inspect('林澈　·　调查手记', '请勿同时回头', lines, [['回到车库', () => walk(stage)]])
  }
  return {
    begin, target, objective: task, visit, notes,
    stop() {
      delete body.dataset.shot
      model?.reset()
    },
  }
}
