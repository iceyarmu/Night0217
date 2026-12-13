import { sound } from '../sound.js'
export { build } from './kitchen.js'

export const area = {
  eye: 1.51,
  spawn: [-0.27, 2.48],
  pitch: -0.15,
  bounds: [-3.08, 3.08, -2.33, 3.15],
  obstacles: [
    [-0.46, 1.27, -1.68, 0.54],
    [2.61, 3.5, 1.33, 3.4],
    [-3.5, -2.79, 0.83, 2.31],
  ],
  corners: [
    [-0.9, -2.06],
    [-0.94, 0.92],
    [1.79, -2.08],
    [1.73, 0.94],
  ],
  spots: {
    rules: { name: '合租须知', at: [-2.56, 1.34, -2.56], stand: [-2.32, -1.32] },
    supper: { name: '餐桌', at: [0.4, 0.91, -0.62], stand: [0.34, 1.1] },
    badge: { name: '衣架', at: [-3.18, 1.24, 1.58], stand: [-1.82, 1.56] },
    shoes: { name: '鞋柜', at: [2.61, 0.5, 2.29], stand: [1.56, 2.03] },
    chain: { name: '门链', at: [-0.34, 1.33, 3.35], stand: [-0.24, 2.19] },
    phone: { name: '座机', at: [2.61, 1.04, -2.81], stand: [2.41, -1.7] },
  },
}

export const clues = [
  [
    'n7a',
    '陈屿的医院工牌',
    '衣架',
    '夜城市立医院。卡背贴着一张七月十九日的交班条，陈屿签退后又签了一次到。',
  ],
  [
    'n7b',
    '缝补过的蓝拖鞋',
    '鞋柜',
    '左脚鞋底缝了一颗歪歪扭扭的黄星星。只有踩过雨水，星星才会印在地板上。',
  ],
  ['n7c', '退租副本', '冰箱门', '背面透着两个红手印。最后一行很浅，退租须由提出续约的人亲手开门。'],
]

export const endings = [
  [
    '多添一双筷子',
    '我说愿意续租。陈屿低下头，嘴唇贴着我的手背，很久才肯松开。',
    '下一次有人来敲门时，我正给新室友做自我介绍。他的箱子上也写着林澈。',
    '陈屿把那只多出来的碗从橱柜里取了下来。',
  ],
  [
    '一个人的出租屋',
    '我摘下门链，独自走进了雨里。再回头，门牌上的两个名字都掉了。',
    '几个月后，夜城市立医院寄来一个包裹。里面只有一只左脚拖鞋，外加七张陈屿写给我的退租申请。',
    '七张都批了，可每次都是我自己开的门。第八张申请上，地址已经填好了。兰庭公寓，0719。',
  ],
  [
    '按次付租',
    '陈屿取下门链，替我开了门。「明天，要是你还愿意见我，我在楼下等你。」门外的人抱了他一下。那件白衬衫慢慢空了，落在门槛上。',
    '楼下的早餐铺刚亮灯。他向我伸出手，又迟疑着缩回去。我先牵住了他。',
    '「那我们以后怎么算？」他问。',
    '「一次约会，付一顿早饭。你看，明天的房租我还没交。」',
  ],
]

const original = [
  '夜班回来，工牌挂在门边。',
  '两个人只摆两副碗筷。',
  '蓝拖鞋留给陈屿。',
  '谁都可以提出退租。',
]
const altered = [original[0], '每晚给第三个人留饭。', original[2], '只有陈屿可以提出退租。']
const names = {
  rules: '读冰箱上的须知',
  badge: '检查衣架上的工牌',
  shoes: '查看蓝拖鞋',
  supper: '分辨多出的碗',
  phone: '接听座机',
  chain: '回到门边',
}

export function create({ model, room, panel, inspect, finish, record, found }) {
  let read = false,
    badge = false,
    shoe = false,
    meal = false,
    call = false,
    copy = false,
    kiss = false
  const picked = new Set()
  const target = () => {
    if (!read) return 'rules'
    if (!badge) return 'badge'
    if (!shoe) return 'shoes'
    if (!meal) return 'supper'
    if (!call) return 'phone'
    return copy ? 'chain' : 'rules'
  }
  const objective = () => (call && !copy ? '核对变动的条款' : names[target()])
  function roam(hint) {
    document.getElementById('objective').textContent = objective()
    room(hint)
  }
  const back = ['回到厨房', () => roam()]
  const face = (tag, title, lines, choices) => panel('visit', tag, title, lines, choices)
  function begin() {
    sound.tension(0.18)
    face(
      '第七夜  /  兰庭公寓 0719',
      '今晚吃两个人的饭',
      [
        '合租第七个月，我决定搬走。陈屿夜夜在家等我吃饭，却从不肯承认。昨晚我在医院提起，他只说自己整夜都在急诊。',
        '今晚他又光着脚站在灶台前。刚才捞面烫红了右手拇指，我替他把袖子挽高了些。',
        '「林澈，再看一遍合租须知吧。看完，还想搬吗？」',
      ],
      [
        [
          '亲一下他的手腕',
          () => {
            kiss = true
            roam('他没躲。冰箱上那张纸，边角已经翘了起来。')
          },
        ],
        ['把退租申请递给他', () => roam('他把纸折好，塞进了冰箱门上的便签下面。')],
      ],
    )
  }
  function rules() {
    if (!meal) {
      read = true
      inspect(
        '冰箱门  /  入住时的笔迹',
        '合租须知',
        original.map((s, i) => '一二三四'[i] + '　' + s),
        [['抄进调查手记', () => roam('我记下了四条。屋里开始有了葱油的香味。')]],
      )
    } else if (!call) {
      inspect('冰箱门', '水汽', ['字迹洇开了。一串电话铃声从灶台那边传来。'], [back])
    } else if (!copy) compare()
    else inspect('冰箱门  /  复写纸', '退租副本', [clues[2][3]], [back])
  }
  function coat() {
    badge = true
    record('n7a')
    inspect(
      '衣架  /  陈屿的工牌',
      '值夜班的人',
      [
        '急诊科，陈屿，二十八岁。背面有两次打卡记录，一次签退，一次上班。时间相同，七月十九日凌晨两点十七分。',
        '挂绳上别着我送他的左手练习筷。他是左撇子，刚认识时总拉我坐在他的右边，免得吃饭时胳膊打架。',
        found('oldphone')
          ? '和许川那部旧手机里的最后一次通话，刚好是同一分钟。'
          : '工牌边角磨得发白。照片上的他比现在爱笑。',
      ],
      [['把工牌挂回去', () => roam()]],
      'n7a',
    )
  }
  function cabinet() {
    shoe = true
    record('n7b')
    inspect(
      '玄关  /  鞋柜',
      '那双蓝拖鞋',
      [
        '搬来那天，陈屿踩到了钉子。我用黄线给左脚鞋底补了颗星星。他拍了照，发了条只有我能看的动态。',
        '「我喜欢的那个男生，今天把我扎了六针。」',
        '拖鞋还在柜边，鞋底干干的。旁边压着他的购物清单。「林澈的蓝边碗磕了个角，找个一样的补上。」',
      ],
      [['记住星星的位置', () => roam()]],
      'n7b',
    )
  }
  function supper() {
    if (meal)
      return inspect(
        '餐桌',
        '两只碗',
        ['第三只碗已经收走。我刚坐过的位置上，却多了一根还没擦干的手指印。'],
        [back],
      )
    if (!read || !badge || !shoe)
      return inspect(
        '餐桌',
        '三碗葱油面',
        ['我数了三遍，确实多了一碗。要弄清哪碗是给谁的，我得看看须知、衣架和鞋柜。'],
        [back],
      )
    inspect(
      '餐桌  /  两名房客',
      '收走哪一碗？',
      [
        '三碗面，汤还在冒热气。陈屿轻轻推开我的手。「别拿错了。留了谁的饭，谁就能在这里过夜。」',
        '我的碗有固定的颜色。陈屿习惯把筷子摆在顺手的那一边。',
      ],
      [
        ['蓝边碗，筷子在右', () => mistake('这是我最喜欢的蓝边碗。镜子里，我整个人开始变淡。')],
        ['白瓷碗，筷子在左', () => mistake('陈屿用左手捉住了我的手。「你舍得让我饿着？」')],
        ['白瓷碗，筷子在右', eclipse],
        ['翻看调查手记', notes],
      ],
    )
  }
  function mistake(line) {
    sound.play('heartbeat')
    inspect(
      '餐桌  /  还来得及',
      '碗沿一烫',
      [line, '我赶紧把碗放回原处。'],
      [['重新分辨', supper], back],
    )
  }
  function eclipse() {
    meal = true
    model?.turn()
    sound.tension(0.69)
    sound.play('thunder')
    face(
      '02:17  /  停电',
      '「你真的想走？」',
      [
        '我一端起碗，灯就灭了。钥匙转了半圈。黑暗里有人低声说「出去等我」，接着门链响了。',
        kiss
          ? '一只手握住了我。袖口湿得能拧出水。刚才亲他时，分明还是干的。'
          : '一只手握住了我，湿袖口带着雨味。「林澈，我想跟你续约。」',
        '应急灯亮了。他右手拇指上没有烫痕。座机响起来，来电显示，陈屿。',
      ],
      [
        [
          '松开他的手',
          () => {
            sound.play('phone')
            roam('座机亮了。有人在门外拨电话。')
          },
        ],
      ],
    )
  }
  function handset() {
    if (!meal)
      return inspect(
        '厨房  /  座机',
        '七个未接来电',
        ['来电人都是陈屿。我回拨过去，听筒里只有瓷碗落在桌面上的声音。'],
        [back],
      )
    call = true
    sound.play('phone')
    inspect(
      '来电  /  陈屿',
      '「别让他替你答应。」',
      [
        '「我刚下夜班，没带钥匙。你答应过，先给我开门的。」',
        '「他趁着停电改了两条须知。你圈出来，把纸揭掉，底下有你签过字的副本。」',
        '门外的人没进过屋，怎么知道停电时发生了什么？',
      ],
      [
        [
          '放下听筒',
          () => {
            sound.play('knock')
            roam()
          },
        ],
      ],
    )
  }
  function compare(warning = '') {
    const choices = altered.map((s, i) => [
      (picked.has(i) ? '● ' : '○ ') + s,
      () => {
        if (picked.has(i)) picked.delete(i)
        else if (picked.size < 2) picked.add(i)
        else return compare('已经圈了两处。点已选条款可以取消。')
        compare()
      },
    ])
    choices.push(
      [
        '揭开所选位置的纸条',
        () => {
          if (picked.size !== 2) return compare('需要圈出两处改动。')
          if (!picked.has(1) || !picked.has(3)) {
            picked.clear()
            return compare('纸没有松动。回看手记，再检查原本的字迹。')
          }
          copy = true
          model?.restore()
          record('n7c')
          sound.play('cabinet')
          inspect(
            '复写纸  /  两个红手印',
            '第三份合同',
            [
              '改字的纸片下压着三份合同。我的，陈屿的，还有一份租户栏里写着「林澈想象中的陈屿」。',
              '第三份有一条附加约定。「若有人以爱为由要求续约，须由那个人亲手打开门，放对方离开。」',
              '纸上按着两枚指印。一枚是陈屿的，另一枚是我的。',
            ],
            [['收好退租副本', () => roam('门里和门外，同时有人叹了口气。')]],
            'n7c',
          )
        },
      ],
      ['对照手记', notes],
      back,
    )
    inspect(
      '冰箱门  /  ' + picked.size + ' 处已选',
      '圈出两条新规则',
      [warning || '墨迹还没干。点击条款做记号，再揭开覆在上面的纸。'],
      choices,
    )
  }
  function chain() {
    if (!copy)
      return inspect(
        '玄关  /  安全链',
        '门外的脚步',
        [
          meal
            ? '「快一点。」门外的男人说。门里的人不出声，只把手从门把上移开。'
            : '门后有一道指甲划出来的字。「回家以前，别忘了问他想不想走。」',
        ],
        [back],
      )
    face(
      '玄关  /  两个陈屿',
      '谁先回了家？',
      [
        '门缝里伸进一只手。右手拇指上起了个水泡，正是今晚捞面烫到的地方。',
        '一串湿鞋印从门口走到灶台，左脚印里压着星星。另一串赤脚湿印从灶台走向门外。',
        '屋里的人穿着蓝拖鞋。门外那个说自己刚下班的人，才是刚才陪我做饭的陈屿。',
      ],
      [
        ['问屋里的人为什么说谎', confess],
        ['问门外的人怎么认识我', outside],
        ['查看签过字的副本', notes],
      ],
    )
  }
  function outside() {
    inspect(
      '门外  /  不会下班的人',
      '「因为你每天都在想我。」',
      [
        '「电话里我骗了你。说自己刚下班，你就肯给我开门了吧？」',
        '「你许愿说，想要一个不用值夜班的陈屿。那天起，我每晚都在这里给你做饭。」',
        '「你把我的碗收走了。我还能回家吗？」',
      ],
      [
        ['转身看向屋里', confess],
        ['重新辨认脚印', chain],
      ],
    )
  }
  function confess() {
    face(
      '屋内  /  陈屿',
      '「那两条，是我改的。」',
      [
        '「我下班回来，看见另一个我替我煮了面。我让他出去等，想试试你会留下谁。」',
        '「可你把他的碗收了，又要搬走。我慌了，趁黑改了两条。给他留饭，再让你走不了。」',
        '他松开了手。「我一直骗你，说我不在乎。林澈，我想跟你续约。我还想亲口问问你愿不愿意。」',
      ],
      [
        ['给第三个人留饭，续签合同', () => finish(0, confess)],
        ['自己摘下门链，独自离开', () => finish(1, confess)],
        ['把副本交给想续约的陈屿', consent],
        back,
      ],
    )
  }
  function consent() {
    inspect(
      '附加约定  /  谁来开门',
      '我把手从门链上移开',
      [
        '「陈屿，我想过很多次，能不能等你下班，正经约一次会。」',
        '我指着副本最后一行。「可我得先知道，如果我说想走，你会怎么做？」',
      ],
      [
        [
          '请门里的你送我出门，明天再约我',
          () => {
            sound.play('unlock')
            finish(2, confess)
          },
        ],
        [
          '请门外的你替他作决定',
          () =>
            inspect(
              '门链',
              '锁没动',
              ['门外的陈屿伸手碰了碰门链。「想把你留下来的那个人，得自己松手。」'],
              [['再读一遍副本', consent], back],
            ),
        ],
        ['回到刚才', confess],
      ],
    )
  }
  function notes() {
    const lines = read ? ['入住时的约定', ...original] : ['刚搬来时，我和陈屿一起签过一份合租须知。']
    if (badge) lines.push('陈屿用左手吃饭。')
    if (shoe) lines.push('我用蓝边碗。陈屿的左脚鞋底补过一颗星。')
    if (call) lines.push('新须知有两处改动。停电前捞面的人赤着脚，烫红了右手拇指。')
    if (copy) lines.push(clues[2][3])
    const choices = [back]
    if (call && !copy) choices.unshift(['回去圈选条款', () => compare()])
    if (copy) choices.unshift(['回到门边', chain])
    inspect('林澈  /  调查手记', '合租第七个月', lines, choices)
  }
  const actions = { rules, supper, badge: coat, shoes: cabinet, chain, phone: handset }
  return {
    begin,
    visit(id) {
      actions[id]()
    },
    target,
    objective,
    notes,
    stop() {
      sound.tension(0)
    },
  }
}
