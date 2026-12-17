import { sound } from '../sound.js'
import './ward.css'
export { area, build } from './ward.js'

export const clues = [
  ['n8a', '值班记录', '值班台', '陈屿签过七次名。七份认领书只差家属一栏。'],
  ['n8b', '双重腕带', '转运床', '同名，同日。只有把两条腕带的破口拼到一起，才读得出病历号。'],
  ['n8c', '反录磁带', '录音机', '带上写着 0217。有人把一句临别的话倒着录了两遍。'],
]
export const endings = [
  [
    '第八次来电',
    '我签下江临的名字。他把我冻僵的手拢进风衣口袋，跟我一起回家。',
    '早上他还能记得我的口味，晚上已经忘了我睡哪边。最后消失的是他喊我「阿澈」的那一点笑意。',
    '凌晨两点十七，电话又响了。他先我一步接起来。',
    '「对，林澈先生的家属是我。我们……是怎么认识的？」',
  ],
  [
    '失物已领',
    '「这次，换你签字。」我把笔放进江临手里。他低头写了很久。我从玻璃上看见自己的倒影，一点一点变淡。',
    '桌上留下七封寄给林澈的信。天亮前，七个男人同时梦见了我。',
    '这一次他们看清我在车窗上写的那句话了。',
    '「到家了。你也早点睡。」',
  ],
  [
    '明天的事',
    '我们谁也没签那张旧表。江临跟我并肩坐到天亮。路过的护士拿走了空白的认领书。',
    '「还假装睡着？」我把头往他肩上挪了挪。「我是真困。」他打了个哈欠，连我也跟着打了一个。',
    '那天我们错过了第一班车，早餐店也歇业。他第一次因为迷路对我发了脾气。',
    '八点十七分，夜城新增两份就诊记录。患者主诉相同，最近总有一个男人让自己睡不好。',
  ],
]

const reports = [
  ['许川', 'card', '公寓的玻璃上多了一只手印。许川去擦，掌纹跟他的一模一样。'],
  ['周野', 'goggles', '周野说每次闭眼换气，第六道旁边就会多出一条路。'],
  ['江述', 'n3a', '停车场的录像里，江述一直牵着空气。他的右手却满是被人攥出的指印。'],
  ['沈川', 'n4c', '沈川在两张相邻的床单上，找到七年婚姻里才洗不掉的墨水渍。'],
  ['陆沉', 'n5c', '陆沉每天替同一个失主登记。失物的照片，是他最舍不得扔的那张。'],
  ['顾言', 'n6b', '顾言开的车从没离开过原地，计价器却跑完了横跨整座城的路。'],
  ['陈屿', 'n7a', '陈屿写下所有合租须知，只为让我多住一天。'],
]
const objectives = {
  desk: '查阅值班记录',
  trolley: '核对病人腕带',
  deck: '复原反录磁带',
  films: '比对三张胸片',
  doors: '进入认领室',
}

function element(parent, tag, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}

export function create({ panel, inspect, model, record, found, room, finish }) {
  let logged = false,
    paired = false,
    played = false,
    verified = false,
    recovered = false
  let offset = 0,
    position = 137,
    returnToTape = false
  const related = reports.filter(([, id]) => found(id))
  const target = () =>
    !logged
      ? 'desk'
      : !paired
        ? 'trolley'
        : !played || returnToTape
          ? 'deck'
          : !verified
            ? 'films'
            : 'doors'
  function returnToWard(hint) {
    if (model) model.playing = false
    room(hint)
  }
  const back = ['返回走廊', () => returnToWard()]
  function begin() {
    sound.tension(0.33)
    sound.play('phone')
    panel(
      'visit',
      '终夜  /  夜城市立医院',
      '「又是这家医院？」',
      [
        '凌晨两点十七，我被电话叫醒。医院通知我，男朋友江临半小时前已经去世，请我来确认身份。',
        '我伸手摸了摸旁边。江临的脸还是热的。他把我冰凉的手按回胸口。',
        '「第七回了，林澈。今晚我陪你去。」',
      ],
      [
        ['问他前六次去了哪里', history],
        ['拉住他的手，走进医院', () => returnToWard('他只牵住了我的小指。以前也这样。')],
      ],
    )
  }
  function history() {
    panel(
      'visit',
      '来院途中  /  江临',
      '「我每去一趟，就忘一点。」',
      [
        '「第一次忘了你家的门牌号。昨天我在车里等你，差点不知道哪个是你。」',
        '「那你还来？」',
        '他没回答，把银链从领口里拉了出来。坠子上刻着我的名字和地址。',
      ],
      [['替他扣好衣领', () => returnToWard('我想，这次得由我来记。')]],
    )
  }
  function desk() {
    logged = true
    record('n8a')
    const lines = [
      '陈屿的记录上有七个家属。许川、周野、江述、沈川、陆沉、顾言，最后一个是他自己。每个名字都压在同一张复写纸上。',
      '登记须知写着「认领人看到的永远是自己最怕失去的那张脸。请以腕带上的号码为准。」',
      '「将两带的透光孔全部对齐，读白色竖线里的三个数字。」',
    ]
    if (found('n7a'))
      lines.push('陈屿工牌背面那行小字，此刻显了出来。「录音中，回一声，停一下，再回两声。」')
    inspect(
      '档案 08  /  值班台',
      '同一张复写纸',
      lines,
      [['翻阅七夜证词', () => testimony(0)], back],
      'n8a',
    )
  }
  function testimony(page) {
    const ordered = [...related, ...reports.filter(([, id]) => !found(id))]
    const lines = ordered
      .slice(page * 3, page * 3 + 3)
      .map(([name, id, text]) => (found(id) ? '〔物证吻合〕' : '〔口供〕') + text)
    const buttons = page < 2 ? [['下一页', () => testimony(page + 1)]] : [['合上口供', desk]]
    if (page) buttons.push(['上一页', () => testimony(page - 1)])
    inspect('值班台  /  ' + (page + 1) + ' · 3', '七份证词', lines, [...buttons, back])
  }

  function trolley() {
    if (paired) {
      inspect(
        '住院部  /  病历 217',
        '两个江临',
        [
          '转运床上压着两条腕带。一条属于患者，一条属于陪护。两边姓名都是江临。',
          '接缝里那串数字是 217。',
        ],
        [back],
        'n8b',
      )
      return
    }
    const message = logged
      ? '滑动第二条腕带，让三对圆孔上下对齐。读白线里的三位数。'
      : '两条腕带都写着江临。下带能滑动，值班记录里也许有用法。'
    inspect(
      '转运床  /  蓝色腕带',
      '谁系错了腕带？',
      [message],
      [
        [
          '读取接缝',
          () => {
            if (offset !== 5) {
              error.textContent = '接缝漏光。三对圆孔都要上下重合。'
              sound.play('click')
              return
            }
            paired = true
            record('n8b')
            sound.play('unlock')
            inspect(
              '接缝  /  病历 217',
              '两个人，一个号码',
              [
                '号码浮出来的一刻，腕带上两行「江临」都褪了色。病历 217。患者姓名被笔尖划穿了。',
                '下面垫着一张旧纸条。「录音从尾巴听起。听见两短一长，就像在家里那样，回一下，停一停，再回两下。」',
              ],
              [back],
              'n8b',
            )
          },
        ],
        back,
      ],
    )
    const pane = element(document.getElementById('text'), 'div')
    pane.className = 'night8-reader'
    const upper = element(pane, 'div'),
      lower = element(pane, 'div')
    for (const row of [upper, lower]) {
      row.className = 'band'
      for (let j = 0; j < 9; j++) element(row, 'span')
    }
    const track = element(pane, 'input')
    track.type = 'range'
    track.min = 0
    track.max = 8
    track.value = offset
    track.setAttribute('aria-label', '滑动腕带')
    const error = element(pane, 'output')
    const redraw = () => {
      offset = Number(track.value)
      for (let i = 0; i < 9; i++) {
        upper.children[i].textContent = '·●·▾▾▾●·●'[i]
        lower.children[i].textContent = '5●3217●0●'[(i + offset + 4) % 9]
      }
      error.textContent = '位置 ' + (offset + 1) + ' / 9'
    }
    track.oninput = redraw
    redraw()
  }
  function deck() {
    returnToTape = false
    if (model) model.playing = true
    if (played) {
      tape()
      return
    }
    inspect(
      '急诊  /  卡座 02:17',
      '最后十七秒',
      ['转录机上写着「录音长度 02:17。磁带装反了，倒回最后十七秒的起点，按下播放。」'],
      [
        [
          '播放选段',
          () => {
            if (position !== 120) {
              sound.play('phone')
              cue.textContent =
                position > 120 ? '只听见结尾。再往前倒。' : '杂音里有人说，要从两分整开始。'
              return
            }
            record('n8c')
            played = true
            sound.play('knock')
            tape()
          },
        ],
        back,
      ],
    )
    const pane = element(document.getElementById('text'), 'div')
    pane.className = 'night8-reader'
    const at = element(pane, 'strong')
    const tapeLine = element(pane, 'div')
    tapeLine.className = 'tape-line'
    for (let i = 0; i < 41; i++)
      element(tapeLine, 'i').style.height =
        6 + Math.abs(Math.sin(i * 7.32) * Math.cos(i * 2.66)) * 41 + 'px'
    const seekRow = element(pane, 'div')
    seekRow.className = 'seek-row'
    const seek = element(seekRow, 'input')
    seek.type = 'range'
    seek.min = 57
    seek.max = 137
    seek.value = position
    seek.setAttribute('aria-label', '倒带')
    const cue = element(pane, 'output')
    const update = () => {
      const s = Number(seek.value)
      position = Number(seek.value)
      at.textContent = '0' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '  /  02:17'
      tapeLine.style.setProperty('--head', ((s - 57) / 80) * 100 + '%')
      cue.textContent = '移动滑块或点 −/+ 倒带'
    }
    for (const delta of [-1, 1]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'step-btn'
      btn.textContent = delta < 0 ? '−' : '+'
      btn.setAttribute('aria-label', delta < 0 ? '倒退一秒' : '快进一秒')
      btn.onclick = () => {
        seek.value = String(Math.max(57, Math.min(137, Number(seek.value) + delta)))
        update()
      }
      if (delta < 0) seekRow.prepend(btn)
      else seekRow.append(btn)
    }
    seek.oninput = update
    update()
  }
  function tape() {
    const lines = [
      '「我是江临。七月十九日，林澈走了。那天夜里，我守在他床边，一遍又一遍想，要是他能再喊我一声……」',
      '「两点十七分，他真的喊了。七间病房同时亮灯。七个世界里，有七个人也在想他。」',
      '磁带末尾响起两短一长。我把手放在话筒旁。',
    ]
    if (found('oldphone')) lines.push('旧手机里的声音一分不差。连许川的呼吸声都在。')
    const actions = recovered ? [['重听另一面', reverse]] : [['敲回暗号', () => reply('')]]
    inspect('反录磁带  /  江临', '「我知道是我把你想回来的。」', lines, [...actions, back], 'n8c')
  }
  function reply(seq) {
    if (seq.length === 4) {
      if (seq === '●│●●') {
        recovered = true
        sound.play('unlock')
        reverse()
      } else {
        sound.play('heartbeat')
        inspect(
          '录音机  /  回声',
          '门没有应声',
          ['腕带下压着的纸条写着「回一下，停一停，再回两下」。'],
          [['重新敲击', () => reply('')], back],
        )
      }
      return
    }
    const add = (s) => {
      if (s === '●') sound.play('step')
      reply(seq + s)
    }
    inspect(
      '录音机  /  四拍',
      '回应另一个我',
      [
        '两短一长。录音机在等我的回答。停顿也算一拍。',
        '〔 ' + seq.padEnd(4, '·').split('').join('　') + ' 〕',
      ],
      [['敲一下', () => add('●')], ['停一拍', () => add('│')], back],
    )
  }
  function reverse() {
    inspect(
      '反录磁带  /  B 面',
      '是谁先想起谁的？',
      [
        '磁带里传出我的声音。「江临，你要是再忘记我，就问我一个以前从没问过的问题。」',
        '「你总说我爱吃什么，住在哪儿。这些都能从记忆里抄。你问问我，明天想去哪里。」',
        '录音停止前，有人很小声地说了一句「明天见」。',
      ],
      [back],
    )
  }
  function films() {
    if (!paired || !played || !logged) {
      inspect(
        '检验科  /  阅片灯',
        '三张片子',
        ['三张片子上都是同一颗心脏。值班记录、腕带号码和录音能帮助我判断。'],
        [back],
      )
      return
    }
    function choose(id) {
      if (id !== 'B') {
        inspect(
          '检验科  /  图像重叠',
          '号码不符',
          ['片子上的数字与两条腕带的接缝不同。腕带留下的号码是 217。'],
          [['重新比对', films], back],
        )
        return
      }
      verified = true
      if (model) model.open = true
      sound.play('unlock')
      inspect(
        '检验科  /  217',
        '家属栏，江临',
        [
          '片子底下露出一行字。「患者 林澈。家属 江临。」',
          '每个夜晚，都有人在这里签字放我走。每多签一次，夜城就从他们的记忆里扣掉一件与我有关的事。',
          '玻璃里那扇门，向两边打开了。',
        ],
        [['走向认领室', () => returnToWard('门开了。走廊里响起了第八个人的脚步。')]],
      )
    }
    inspect(
      '阅片灯  /  七月十九日',
      '认出我的病历',
      ['腕带的数字和哪一张片子吻合？'],
      [
        ['A · 201', () => choose('A')],
        ['B · 217', () => choose('B')],
        ['C · 219', () => choose('C')],
        back,
      ],
    )
  }
  function doors() {
    if (!verified) {
      inspect('认领室  /  08', '一线光', ['电子锁上写着「请先在阅片灯核对病历」。'], [back])
      return
    }
    sound.tension(0.74)
    panel(
      'visit',
      '认领室  /  08',
      '「你也看见我了吗？」',
      [
        '床上的男人和身边的江临有着同一张脸。我绕到江临那侧再看，床上躺着的竟是我。',
        '「每个人都在认领自己最怕失去的那个人。」',
        '江临拉开风衣，银链下面叠着七张小纸条。他连我的名字要念第几声，都已经写下来了。',
      ],
      [['把认领书铺开', decide], back],
    )
  }
  function decide() {
    sound.tension(0.64)
    const choices = [
      ['由我认领江临', () => end(0)],
      ['请江临认领我', () => end(1)],
    ]
    if (recovered) choices.push(['收起笔，问他明天想去哪儿', () => end(2)])
    else
      choices.push([
        '还有一面磁带，回去听',
        () => {
          returnToTape = true
          returnToWard('再调查录音机，试着回应敲门声。')
        },
      ])
    const report = related.length
      ? '夹页里有 ' +
        related.length +
        ' 份被我找到物证的口供。最上面一张，签着' +
        related[0][0] +
        '的名字。'
      : '认领书上有七层笔迹。再写一次，最底下的纸就会破。'
    panel(
      'visit',
      '终夜  /  签字',
      '请确认家属身份',
      [report, '江临握着我的手。「阿澈，我快不记得你了。你替我决定，好不好？」'],
      choices,
    )
  }
  function end(index) {
    sound.play(['phone', 'heartbeat', 'unlock'][index])
    sound.tension(0.09)
    finish(index, decide)
  }
  function notes() {
    const lines = ['认领时，每个人都会看见自己最怕失去的那张脸。']
    if (logged) lines.push('腕带圆孔两两对齐。七份认领书都来自同一晚。')
    if (paired) lines.push('腕带上的病历号是 217。我的回应是一下，停一拍，再两下。')
    if (played)
      lines.push(recovered ? '明天，是记忆还没去过的地方。' : '录音里有两短一长的敲门声。另一面还没听。')
    inspect(
      '林澈  /  调查手记',
      '夜城市立医院',
      lines,
      logged ? [['翻阅七夜证词', () => testimony(0)], back] : [back],
    )
  }
  const actions = { desk, trolley, deck, films, doors }
  return {
    begin,
    visit(id) {
      actions[id]()
    },
    target,
    objective: () => objectives[target()],
    notes,
    stop() {
      if (model) model.playing = false
    },
  }
}
