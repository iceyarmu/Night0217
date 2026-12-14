import { sound } from './sound.js'
import { found, record, openArchive } from './archive.js'

const $ = (id) => document.getElementById(id)

const boardLines = [
  '! 【安全须知】 01 本池共设六条泳道，凌晨闭馆后全馆清场。｜ 02 非工作人员严禁擅入深水机房与循环检修区。｜ 03 逾期未取失物，统一暂存至 {code:0719} 储物柜。',
  '! 【晚班救生教练值班公示】 原晚班教练：{name:周野}（工号 014）——这一行被红油笔狠狠划掉了。下方新填着「当前值守：临时外聘代班」。',
  '! 【物业人事与停业通知】 原教练{name:周野}已于 {code:7 月 19 日} 办结离职。接商业中心通知，本馆自{warn:明晨 06:00 起停业整顿清场}，请所有滞留人员即刻清空 {code:0719} 失物柜。',
]

const objectives = {
  rules: '查看池边值班公示与须知',
  clock: '查看北墙电子钟',
  chair: '检查红漆救生椅',
  locker: '破解 0719 储物柜密码',
  start: '趁他还在机房，去第六出发台下水',
  goggles: '潜入深水区寻找沉底黑泳镜',
  seven: '顺着标记游向水底 7 号检修口',
}

export function nightSwim({
  world,
  room,
  panel,
  inspect,
  home,
  playCinema,
  stopCinema,
  shakeStory,
  next,
}) {
  let read = false,
    seenClock = false,
    seenChair = false,
    unlocked = false,
    goggles = false,
    under = false
  let air = 100,
    ticker,
    previous,
    crisisTimer

  function stopPoolCrisis() {
    clearInterval(crisisTimer)
    crisisTimer = null
  }

  function target() {
    if (under) return goggles ? 'seven' : 'goggles'
    if (!read) return 'rules'
    if (!seenClock) return 'clock'
    if (!seenChair) return 'chair'
    if (!unlocked) return 'locker'
    return 'start'
  }

  function roam(hint) {
    stopPoolCrisis()
    $('objective').textContent = objectives[target()]
    room(hint)
  }

  const back = ['回到泳馆', () => roam()]

  function begin() {
    stopPoolCrisis()
    sound.tension(0.14)
    const hasN1Key = found('key') || found('card') || found('oldphone')
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'linche.jpg',
          scene: '第二夜 · 夜城商业中心 B3',
          who: '林澈',
          role: 'me',
          voice: hasN1Key ? 'n2_intro_1a' : 'n2_intro_1b',
          text: hasN1Key
            ? '昨晚刚搬进兰庭公寓 {code:704}，就撞进了前租客{name:许川}与「{who:老K}」的暗流。天亮收拾旧书和纸箱时，我又翻出了一张印着「{clue:夜城商业中心 B3 泳馆 · 0719}」的蓝绿体验卡，背面用铅笔潦草写着：停电后取。'
            : '搬进兰庭公寓 {code:704} 的第二天，我在前租客留下的旧书夹页里翻出了一张蓝绿卡片——「{clue:夜城商业中心 B3 泳馆 · 0719}」，背面用铅笔写着一行小字：停电后取。',
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_intro_2',
          text: '本来这两天也正给客户找水下人像的试拍场地，我按捺不住好奇心，傍晚挎着相机去了趟 B3 老恒温泳馆踩点。刚在更衣区门口盯着 {code:0719} 柜子多看了两眼，一个自称晚班教练「{name:周野}」的男人就搭上了话。',
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_intro_3',
          text: '他二十九岁，肩宽腰窄、浑身练得极硬朗，嗓音沙哑带股野气。我明显察觉他余光扫见了我指间露出的 {code:0719} 卡片，眼神沉了一瞬，却不动声色笑着约我今晚闭馆后免费包场拍片、顺便教我换气——怎么看，我们俩都在借着这场深夜约会互相试探。',
        },
        {
          bg: 'nightpool.webp',
          sfx: 'splash',
          tension: 0.24,
          scene: '02:17 · 地下三层泳馆',
          who: '林澈',
          role: 'me',
          voice: 'n2_intro_4',
          text: '凌晨两点十七分，空旷寂静的泳馆泛着幽蓝水波。黑发滴水的男人伏在池边，额头架着黑泳镜，红绳金属哨垂在滚烫紧实的胸口，冲我挑起眉梢。',
        },
        {
          who: '周野',
          role: 'name',
          voice: 'n2_intro_5',
          text: '「真准时啊，林摄影师。白天人多眼杂，现在闭馆了，整个池子都是咱俩的——衣服换好没有，还是想我帮你脱？」',
          choices: [
            {
              label: '蹲到池边举起相机：「少占便宜。我先给你拍两张湿身照，算付你今晚包场费？」',
              branch: [
                {
                  who: '周野',
                  role: 'name',
                  voice: 'n2_intro_6a',
                  text: '他低笑一声，湿淋淋的小臂撑着瓷砖凑近半寸，水珠砸在我手背上：「行啊，小狗嘴还挺甜。先别急着按快门，我去机房把顶灯关了只留水底灯，拍出来才够味——你先热热身，更衣区那边锁着，别乱翻。」',
                },
              ],
            },
            {
              label: '耳根微热，顺势试探：「你白天看我那张 0719 体验卡看得挺仔细，这泳馆闭馆后真没别人？」',
              branch: [
                {
                  who: '周野',
                  role: 'name',
                  voice: 'n2_intro_6b',
                  text: '他眼底锋利地一闪，随即笑得漫不经心，翻身上岸揉了把湿发：「职业习惯罢了，怕你拿错过期卡进不来。放心，今晚就咱俩。我先去后面机房把顶灯调暗，你在这儿热热身，更衣区锁着，别乱翻。」',
                },
              ],
            },
          ],
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_intro_7',
          text: '他转身走进机房通道，沉重的铁门在身后轻轻合上。看着他特意叮嘱别碰的更衣区，还有南墙那块显眼的值班公示栏，我捏紧相机带——正好趁他调灯光这几分钟，把这座泳馆查个底朝天。',
        },
      ],
      onDone: () => {
        roam('趁他还在机房调灯，先去南墙看看泳馆的值班公示栏与安全须知')
      },
    })
  }

  function readRules() {
    read = true
    sound.speak('n2_spot_rules')
    inspect(
      '泳馆南墙  /  值班公示栏',
      '原晚班教练「周野」早已离职',
      [
        ...boardLines,
        '我盯着公示栏那道刺眼的红杠愣住了——如果真正的晚班教练{name:周野}早在 {code:7 月 19 日} 就办结离职，现在只有临时外聘代班……那刚才伏在池边自称「{name:周野}」的男人，{warn:为什么要冒充一个离职教练的名字}？！',
      ],
      [['记下异常，去查北墙电子钟和救生椅', () => roam('去看看北墙的电子钟和池边的红漆救生椅')]],
    )
  }

  function clock() {
    seenClock = true
    sound.speak('n2_spot_clock')
    inspect(
      '池北墙  /  红色电子钟',
      '卡死在 02:17 的跳闸时刻',
      [
        '高悬的红色 LED 电子钟纹丝不动，数字牢牢停在 {code:02:17}。',
        '钟底下贴着一张物业电工今天傍晚签字的黄纸检修条：',
        '! 【B3 泳馆电力检修记录】 夜间配电总闸于 {code:02:17} 异常跳停。因明晨 06:00 起停业整顿，暂不抢修主照明，仅保留水底应急灯。',
        '难怪 704 那张卡片背面写着「{clue:停电后取}」，而明天早上六点泳馆就要彻底清场——他挑今晚凌晨约我过来，绝不是为了拍什么水下样片！',
      ],
      [back],
    )
  }

  function chair() {
    seenChair = true
    record('whistle')
    sound.play('whistle')
    sound.speak('n2_spot_chair')
    inspect(
      '高脚救生椅  /  踏板夹缝',
      '真周野遗落的旧工牌与红绳哨',
      [
        '红漆救生椅的踏板夹缝里，卡着一只一模一样的{clue:红绳金属哨}，下面压着一张被水汽浸得微卷的塑封工作证。',
        '! 【B3 恒温泳馆工作证】 姓名：{name:周野}｜ 岗位：晚班救生教练（工号 014）｜ 背面物业退卡注记：{code:7 月 19 日离职交接}',
        '证件照上是一个圆脸、戴黑框眼镜的三十多岁中年男人——跟刚才在池边撩我的宽肩野性帅哥，{warn:压根不是同一个人}！',
        '眼前这个男人，是顶替了离职教练的身份，藏身在地下三层泳馆里！',
      ],
      [['收好旧工牌与哨子，去查 0719 储物柜', () => roam('拿到了原教练离职日，去更衣区查 0719 储物柜')]],
      'whistle',
    )
  }

  function openLocker() {
    unlocked = true
    record('plan')
    sound.play('unlock')
    sound.speak('n2_spot_locker')
    const extra = found('key')
      ? '柜子最里层还有一只带铜锁的小暗盒——我掏出在 704 纸箱里捡到的 {code:0719} 红牌黄铜钥匙一拧，咔哒弹开！里面压着一张{name:许川}笔迹的便签：「{clue:周凛案原始黑账与监控备份已转入泳池 7 号口——老K 若派人清场，先保人}」。原来第一夜的许川和今晚的他，查的竟是同一伙人！'
      : '柜子底层只剩一只空了的黑色防水袋套，显然最关键的东西，他根本没敢放在容易被清场搜走的更衣柜里。'
    inspect(
      '0719 柜  /  私人暗藏物',
      '前地下拳手「周凛」与 7 号检修口',
      [
        '密码 {code:1719} 验证通过！柜门弹开，扑面而来一股淡淡的机油与跌打药酒味。里面塞着一卷洗得发白却仍渗着陈旧血渍的{clue:拳击缠手绷带}，以及一张边角磨毛的地下拳馆旧赛程名片——',
        '! 正面印着他的冷峻侧脸和真名：{name:周凛}。背面急促写着一行钢笔字：「{warn:老K 做局收买裁判下黑手，别回拳馆，立刻藏身}」。',
        '我脑子里猛地炸开半年前看过的一条夜城社会新闻：地下黑拳场爆出恶性伤人案，拳手{name:周凛}被指在台上失手将对手打成重伤后潜逃——原来根本不是他失手，而是被{who:老K}做局扣了黑锅！',
        '柜门内侧还用透明胶封着一张防水{clue:泳道结构图}，红笔在{clue:第 6 泳道深水区尽头}圈出数字 {code:7}：「{warn:7 号废弃循环检修口｜池底标记：沉底黑泳镜}」。',
        extra,
        '全串起来了！明早六点清场，他今晚必须把藏在水底的东西取走转移——白天见我拿着 0719 卡片来踩点，他既想试探我的底细，又想借我这个扛相机包拍片的摄影师，掩护他凌晨带东西走出商业中心！',
      ],
      [['记下水底位置，趁机去第六出发台下潜', () => roam('机房水泵还在轰鸣，趁他没回来，去第六出发台潜下去看看')]],
      'plan',
    )
  }

  function locker() {
    if (unlocked) return openLocker()
    const choices = [
      [
        '输入四位密码',
        () => {
          if (input.value === '1719') return openLocker()
          sound.play('click')
          shakeStory?.()
          tip.textContent =
            input.value === '0217' || input.value === '0719'
              ? '不对——看清防忘贴：只要「停电时刻的分钟数」拼上「原教练离职那天的日期」。'
              : '红灯闪了两下。核对一下北墙电子钟停电的分钟数，以及救生椅旧工牌上的离职日期。'
          input.select()
        },
      ],
      back,
    ]
    inspect(
      '更衣区  /  0719 储物柜',
      '电子密码锁',
      [
        '一排铁皮柜里，只有标着红字 {code:0719} 的这只换装了电子密码锁。锁沿贴着一张极小的防水防忘条：',
        '! 【密码记号】 {clue:停电时刻的分钟数（两位） ＋ 原教练离职的日期（两位）}',
        '如果还没凑齐这两组数字，先去查看北墙电子钟和南墙公示栏 / 救生椅旧工牌。',
      ],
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

  function start() {
    if (!read || !seenClock || !seenChair || !unlocked) {
      return inspect(
        '第六出发台',
        '先别急着下水',
        [
          '深水区幽蓝昏暗，什么都看不清。贸然下水太危险——先趁他还在机房，把{clue:值班公示栏、电子钟、救生椅和 0719 储物柜}都查清楚再决定。',
        ],
        [back],
      )
    }
    panel(
      'visit',
      '第六出发台  /  深水区',
      '机房的门还没开',
      [
        '通道深处传来低沉的循环水泵轰鸣，{name:周凛}还在机房调配电箱，至少还有一两分钟才会回来。',
        '我把相机包先留在池边暗处，深吸一口气望向泛着冷蓝微光的第六泳道——他冒着暴露风险也要在明早清场前带走的秘密，就沉在这片深水底下。',
        '! 【潜水提示】 下潜后留意顶部氧气条，可随时点击「上浮换气 ↑」回到岸边；调查水底线索时氧气暂停消耗。',
      ],
      [['深吸一口气，潜入第六道深水区', dive], back],
    )
  }

  function changeDepth(submerged) {
    clearInterval(ticker)
    under = submerged
    document.body.classList.toggle('diving', under)
    sound.environment(under ? 'dive' : 'pool')
    sound.tension(under ? 0.72 : 0.28)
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
      air = Math.max(0, air - elapsed / 440)
      oxygen()
      if (air <= 0) surface('肺快炸了，我急忙浮出第六道大口换气。')
    }, 120)
    roam(goggles ? '顺着黑泳镜拴着的尼龙绳，游向水底 7 号检修口。' : '水底幽蓝昏暗，先找到作为定位标记的沉底黑泳镜。')
  }

  function surface(hint = '浮回第六出发台，大口恢复了呼吸。') {
    changeDepth(false)
    sound.play('gasp')
    roam(hint)
  }

  function takeGoggles() {
    goggles = true
    record('goggles')
    sound.play('bubble')
    sound.speak('n2_spot_goggles')
    inspect(
      '深水池底  /  定位标记',
      '一副沉底的黑泳镜',
      [
        '池底蓝瓷砖上静静压着一副{clue:黑色泳镜}，镜带绑着一小块铅坠，刚好沉在第六泳道深水区底端。',
        '镜带内侧刻着极小的数字 {code:0719}，铅坠拴着一根细尼龙绳，笔直指向前方两米处池底那块刻着数字 {code:7} 的金属循环检修盖！',
      ],
      [['顺着尼龙绳游向 7 号检修口', () => roam()]],
      'goggles',
    )
  }

  function seven() {
    clearInterval(ticker)
    sound.tension(0.9)
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'underwater.webp',
          sfx: 'shock',
          shake: true,
          scene: '02:31 · 深水 7 号检修口',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_1',
          text: '我刚掀开 7 号金属检修盖、拽出里面那只沉甸甸的双层透明防水袋——里面封着一本{clue:贴着他照片的假护照，以及一枚刻着「0719」的加密金属 U 盘}！',
        },
        {
          fx: 'flash',
          shake: true,
          sfx: 'splash',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_2',
          text: '几乎同一秒，池面上方骤然炸响铁门被踹开的巨响！十几道刺眼雪白的强光手电光柱撕裂水面，穿透波光直直扫进深水区——岸上瞬间冲进来一整排穿黑西装的人！',
        },
        {
          bg: 'n2-breath.jpg',
          fx: '',
          sfx: 'heartbeat',
          scene: '02:32 · 池底阴影 · 氧气告急',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_3',
          text: '没等我反应过来，一条滚烫有力的手臂猛地从背后揽住我的腰，将我死死拖进池壁死角！我肺里的空气瞬间见底，呛出一串气泡，眼前发黑——',
        },
        {
          sfx: 'bubble',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_4',
          text: '眼前这个男人瞳孔一沉，滚烫的手掌直接扣住我的后颈，低头狠狠贴上我微张的唇瓣！带着泳池微凉与他惊人热度的空气顺着唇缝渡了过来，我的心跳在耳膜里轰鸣得震耳欲聋，耳根在水下瞬间烧透！',
        },
        {
          who: '周野',
          role: 'name',
          voice: 'n2_under_5',
          text: '趁强光扫向浅水区，他托着我的腰贴着池壁死角极轻地浮出半张脸换气，沙哑的气音几乎擦着我湿透的耳廓：「嘘……别出声，岸上那帮人不是保安。把防水袋给我——现在跟我装作不认识，兴许还能保住你。」',
        },
      ],
      onDone: () => {
        poolPatience = 2
        poolConfront(0)
      },
    })
  }

  const poolRounds = [
    {
      tag: '池壁死角  /  逼问真相 (1/2)',
      title: '你根本不是周野',
      voice: 'n2_lie_1',
      rebuttalVoice: 'n2_reb_1',
      lie: '? {name:假周野}压低嗓音：「别问了林摄影师，{warn:我就是这儿看场子的周野}，欠了点赌债被债主找上门而已。把袋子给我，我一个人把他们引走！」',
      prompt: '出示你搜集到的铁证，撕破他的假身份：',
      valid: ['whistle'],
      rebuttal: [
        '> {me:林澈}贴着瓷砖咬字极轻：「别装了！值班公示栏和救生椅夹缝里的旧工牌我都看见了——真{name:周野} {code:7 月 19 日} 就离职了，证件照是个圆脸中年大叔！你根本不是他！」',
        '水面微光映出他陡然发沉的眉眼。他喉结滚了滚，终于哑声认了：「……眼神真毒。行，我叫{name:周凛}。半年前被人逼得走投无路，才顶了离职教练的身份躲在 B3。」',
      ],
    },
    {
      tag: '池壁死角  /  逼问真相 (2/2)',
      title: '为什么偏偏今晚约我？',
      voice: 'n2_lie_2',
      rebuttalVoice: 'n2_reb_2',
      lie: '? {name:周凛}盯着我怀里的防水袋：「算你聪明。{warn:今晚约你包场真就是见色起意，跟他们没关系}。袋子里只有我的假护照，给我，我马上从检修梯走！」',
      prompt: '戳穿他 0719 柜里的秘密、以及老K 团伙追杀的真正原因：',
      valid: ['plan'],
      rebuttal: [
        '> {me:林澈}攥紧防水袋里的金属 U 盘：「少糊弄我！0719 柜里染血的缠手绷带和旧名片我都翻到了——半年前地下拳场伤人案，你是被{who:老K}做局栽赃的！白天你看见我手里的 0719 卡片，既想试探我，又想借明早清场前让我背相机包掩护你带出这份黑账 U 盘！岸上那些人是冲着灭口来的！」',
        '他盯着我亮得惊人的眼睛，忽然低低叹了口气，滚烫的指腹极轻地擦过我湿漉漉的脸颊：「小狗怎么聪明得要命……本来想离开夜城前，哪怕借着试探的由头，也跟你正经约最后一次会。」',
      ],
    },
  ]

  let poolPatience = 2
  function poolConfront(roundIdx, warnMsg = '') {
    stopPoolCrisis()
    const r = poolRounds[roundIdx]
    const ev = [
      ['whistle', '出示【值班公示栏 & 救生椅真周野旧工牌（7 月 19 日离职）】'],
      ['plan', '出示【0719 柜染血缠手绷带、周凛名片 & 池底老K 黑账 U 盘】'],
      ['goggles', '出示【池底沉底黑泳镜】'],
    ]
    const choices = ev.map(([id, labelText]) => [
      labelText,
      () => {
        if (r.valid.includes(id)) {
          sound.play('unlock')
          sound.speak(r.rebuttalVoice)
          if (roundIdx === 0) {
            panel('visit', '假面撕开', '他叫周凛', r.rebuttal, [
              ['继续追问他隐瞒的真相', () => poolConfront(1)],
            ])
          } else {
            sound.play('shock')
            panel('visit', '手电逼近第六道！', '只剩二十五秒！', r.rebuttal, [
              ['水上手电扫过来了！（进入 25 秒水下抉择）', startPoolCrisis],
            ])
          }
        } else {
          poolPatience--
          sound.play('shock')
          if (poolPatience <= 0) {
            sound.speak('n2_fail_0')
            panel(
              'visit',
              '水花暴露  /  手电锁死',
              '「第六道水里有动静！」',
              [
                '争执带起一圈明显的水花，岸上一道刺眼的强光手电瞬间定格在我们头顶！',
                '> {name:周凛}脸色一变，一把将我往池壁后推：「糟糕，暴露了——」',
              ],
              [['继续', () => finish(0)]],
            )
            shakeStory?.()
            return
          }
          poolConfront(roundIdx, '这条线索没切中要害！岸上脚步越来越近（剩余容错 ' + poolPatience + '/2）')
          shakeStory?.()
        }
      },
    ])
    panel('visit', r.tag, r.title, [r.lie, r.prompt], choices)
    const hud = document.createElement('div')
    hud.className = 'confront-hud'
    const left = document.createElement('span')
    left.textContent = warnMsg || '水下对峙 ' + (roundIdx + 1) + ' / 2　·　岸上黑衣人正在巡查'
    if (warnMsg) left.style.color = '#ff8489'
    const pips = document.createElement('div')
    pips.className = 'pips'
    for (let i = 0; i < 2; i++) {
      const dot = document.createElement('i')
      if (i >= poolPatience) dot.className = 'lost'
      pips.append(dot)
    }
    hud.append(left, pips)
    $('text').prepend(hud)
    if (!warnMsg && r.voice) sound.speak(r.voice)
  }

  function startPoolCrisis() {
    stopPoolCrisis()
    sound.tension(0.96)
    sound.play('heartbeat')
    sound.speak('n2_crisis')
    let remaining = 250
    let lastBeat = 250
    panel(
      'visit',
      '水下生死 25 秒  /  强光扫射',
      '手电光柱正压向第六道！',
      [
        '水面之上，厚重的皮鞋声停在第六道出发台边，雪白的光柱像刀一样切进深水，离我们的藏身死角只剩不到三米！',
        '> {name:周凛}紧贴着我湿透的后背，沙哑的气音擦过我发烫的耳根：「{me:林澈}，选一个——要么拉紧我，趁光移开潜去尽头检修梯一起冲出去；要么你现在甩开我喊人，把一切推到我头上。」',
        '屏息极限正在逼近，我必须在 25 秒内做出决断：',
      ],
      [
        [
          '把防水袋死死塞进贴身防水袋，紧扣住他的手腕潜向检修梯一起逃！',
          () => {
            stopPoolCrisis()
            finish(1)
          },
        ],
        [
          '不帮他藏假护照！趁手电移开潜回浅水区拉响消防手动警报，逼退打手让警方接管！',
          () => {
            stopPoolCrisis()
            finish(2)
          },
        ],
        [
          '太危险了，甩开他的手直接浮出水面大喊求救',
          () => {
            stopPoolCrisis()
            finish(0)
          },
        ],
      ],
    )
    const hud = document.createElement('div')
    hud.className = 'timer-hud'
    hud.innerHTML =
      '<div class="timer-row"><span>强光手电扫至第六道倒计时</span><strong id="crisisClock">25.0s</strong></div><div class="timer-track"><div class="timer-bar" id="crisisBar"></div></div>'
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
        stopPoolCrisis()
        shakeStory?.()
        finish(0)
      }
    }, 100)
  }

  const endingScripts = [
    {
      title: '沉底',
      subtitle: '强光锁死水面的那一刻，泳池变成了一座密不透风的水牢。',
      steps: [
        {
          bg: 'underwater.webp',
          fx: 'flash',
          shake: true,
          sfx: 'splash',
          tension: 0.94,
          scene: '02:34 · 强光锁死',
          who: '林澈',
          role: 'me',
          voice: 'n2_e0_0',
          text: '憋气到了极限，慌乱挣扎带起一片剧烈的水花！岸上五六道刺眼的战术手电光柱瞬间齐刷刷钉死在第六泳道水面！',
        },
        {
          who: '岸上打手',
          role: 'who',
          voice: 'n2_e0_1',
          text: '「在这儿！水里藏着两个！抄家伙把人拽上来！」',
        },
        {
          bg: 'n2-end0.jpg',
          fx: '',
          sfx: 'shock',
          scene: '02:35 · 池边围堵',
          who: '林澈',
          role: 'me',
          voice: 'n2_e0_1b',
          text: '冰冷的池水呛进喉咙，我刚被拖上湿滑的蓝瓷砖咳得直不起腰，浑身滴水的{name:周凛}已经猛地挣开钳制，半跪着死死挡在了我身前。',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_e0_2',
          text: '他嘴角磕出一道血丝，却仍冷冽地抬头盯着领头的西装男：「账本 U 盘在我身上，这摄影师是今晚来借场地拍片的外人，放他走！」',
        },
        {
          who: '西装头目',
          role: 'who',
          voice: 'n2_e0_3',
          text: '西装男缓缓踱步过来，强光直直打在我发白的脸上：「外人？带着 0719 体验卡踩点、又从 7 号口摸出防水袋的，不正是这位小摄影师吗？老K 说了，B3 今晚见了光的人，一个都别留活口。」',
          choices: [
            {
              label: '咬牙死死盯着他：「我已经把照片和定位同步到云端了！」',
              branch: [
                {
                  who: '西装头目',
                  role: 'who',
                  voice: 'n2_e0_4a',
                  text: '他轻蔑地抬脚踩碎我掉在池边的备用手机：「地下三层连 4G 都没有，小兄弟，骗人前先看看信号格。」',
                },
              ],
            },
            {
              label: '伸手攥住周凛滴水的衣角：「对不起，是我太冲动连累了你……」',
              branch: [
                {
                  who: '周凛',
                  role: 'name',
                  voice: 'n2_e0_4b',
                  text: '他微侧过头，滚烫的指尖在身后极快地捏了捏我的手背，声音低沉狠戾：「别说傻话。只要还没上车，我就还有办法替你撕开一条口子。」',
                },
              ],
            },
          ],
        },
        {
          darkBg: true,
          fx: 'dark',
          sfx: 'thunder',
          tension: 0.3,
          scene: '02:40 · 地下三层闭馆',
          who: '林澈',
          role: 'me',
          voice: 'n2_e0_5',
          text: 'B3 泳馆沉重的卷帘门在身后缓缓合拢。幽蓝的水波依旧晃动着，却再也没人知道今晚凌晨这里曾亮过两道年轻的身影。',
        },
      ],
    },
    {
      title: '水面之下，别出声',
      subtitle: '躲过岸上强光的那一刻，滚烫的体温比夜泳的水温更让人失控。',
      steps: [
        {
          bg: 'underwater.webp',
          fx: 'dark',
          sfx: 'bubble',
          tension: 0.9,
          scene: '02:33 · 潜行脱身',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_0',
          text: '我把双层防水袋死死塞进贴身防水袋，反手紧扣住{name:周凛}滚烫宽厚的手腕，冲他用力点了下头！',
        },
        {
          sfx: 'swim',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_0b',
          text: '岸上手电光柱刚刚偏离第六道半米，{name:周凛}眼底骤然亮起一簇野性的火光。他单臂揽紧我的腰，贴着池底暗影猛力蹬壁，借着水泵轰鸣无声翻过检修爬梯，闪身钻进了反锁着的员工瓷砖暗廊！',
        },
        {
          who: '岸上打手',
          role: 'who',
          shake: true,
          sfx: 'step',
          voice: 'n2_e1_1',
          text: '铁门外，沉重的皮鞋声擦着门板走过，有人狠狠踹了一脚隔壁配电箱骂道：「妈的，水底空的！他肯定早就把东西转移走了！全员上地面出口堵！」',
        },
        {
          bg: 'n2-end1.jpg',
          fx: '',
          tension: 0.32,
          scene: '02:48 · 昏暗瓷砖暗角',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_1b',
          text: '脚步声彻底远去。潮湿的蓝青瓷砖墙角只亮着一盏微弱的暖黄应急灯。我背靠冰凉墙面大口喘息，湿透的白衬衫紧贴着锁骨——下一秒，浑身滴水的{name:周凛}迈步逼近，紧绷的小臂「啪」地撑在我耳侧瓷砖上，把我彻底圈进了滚烫的阴影里。',
        },
        {
          who: '周凛',
          role: 'name',
          sfx: 'heartbeat',
          voice: 'n2_e1_2',
          text: '水珠顺着他利落的下颌砸在我领口。他垂眼盯着我泛红发亮的眼眶，滚烫的拇指极轻地擦过我唇角一滴池水，哑着嗓子低笑：「{me:林澈}，刚才在水底渡气的时候，你抓我手腕抓得那么紧——现在怎么反倒不敢看我了？」',
          choices: [
            {
              label: '指尖勾住他胸前的红绳哨把人往下一拉：「少得意。刚在水底谁先亲过来的？」',
              branch: [
                {
                  who: '周凛',
                  role: 'name',
                  sfx: 'heartbeat',
                  voice: 'n2_e1_3a',
                  text: '红绳一紧，他顺势俯下身，额头几乎抵着我的额头，呼吸滚烫得惊人：「那是给你渡气——不过现在岸上没人了，林摄影师，想不想试试不为了换气的吻？」',
                },
                {
                  who: '林澈',
                  role: 'me',
                  voice: 'n2_e1_3a2',
                  text: '还没等我开口，他掌心已经托住我湿凉的后颈低头吻了下来——带着泳池微凉的水汽与滚烫克制不住的力道，撞得我背贴着瓷砖彻底失了声。',
                },
              ],
            },
            {
              label: '耳根烧透，偏头推他湿透的胸膛：「先把你的防水袋拿走，谁说要跟你跑路了！」',
              branch: [
                {
                  who: '周凛',
                  role: 'name',
                  voice: 'n2_e1_3b',
                  text: '他任由我推着滚烫结实的胸口，纹丝不动，反而反手攥住我微凉的手腕贴在自己狂跳的心口上：「听见没？躲了半年都没跳这么快过。这单黑账一翻盘，你跑不掉的，小狗。」',
                },
                {
                  who: '林澈',
                  role: 'me',
                  voice: 'n2_e1_3b2',
                  text: '他低头极轻地吻在我发烫的耳廓上，滚烫的吐息激得我指尖微微一颤。',
                },
              ],
            },
            {
              label: '抬头认真望着他：「U 盘里能洗清你的冤屈吗？以后别再躲在地下三层了。」',
              branch: [
                {
                  who: '周凛',
                  role: 'name',
                  voice: 'n2_e1_3c',
                  text: '他眼底那层漫不经心的野气瞬间软了下来，把额头轻轻靠在我肩窝里叹了口气：「够了。把这东西交上去，我就不用再顶着别人的名字见不得光。到时候，我用真名{name:周凛}，正大光明请你喝街口第一杯热豆浆。」',
                },
                {
                  who: '林澈',
                  role: 'me',
                  voice: 'n2_e1_3c2',
                  text: '他摘下脖子上磨得发亮的红绳金属哨，郑重挂到我颈间，指腹温柔擦过我锁骨：「算我押在你这儿的定金。」',
                },
              ],
            },
          ],
        },
        {
          bg: 'n2-end2.jpg',
          sfx: 'unlock',
          tension: 0.04,
          scene: '06:10 · 清晨街口',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_3d',
          text: '黎明换班的空隙，他换上干爽卫衣，扛起我的相机包像最普通的夜拍搭档一样揽着我走出了 B3 岗亭。天边透出蓝金晨光，街口早点铺刚掀开蒸笼，他把滚烫的豆浆推到我手边，趁热雾遮挡，隔着木桌轻轻勾住我的小指。',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_e1_4',
          text: '「记好了，林摄影师——以后约会，叫我{name:周凛}。顺便提醒你，{who:老K}在夜城的暗线不止 704 和 B3 泳馆，接下来别一个人往地下车库那种地方钻。至于今晚这笔包场费……你打算拿几顿早饭抵？」',
        },
      ],
    },
    {
      title: '天亮前上岸',
      subtitle: '刺耳的消防警报救了所有人，也把未说完的话留给了天亮后的街口。',
      steps: [
        {
          bg: 'underwater.webp',
          fx: 'dark',
          sfx: 'swim',
          tension: 0.9,
          scene: '02:33 · 反手破局',
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_0',
          text: '我没答应帮他藏假护照，也没打算把命押在漆黑的地下暗廊！趁岸上手电光柱刚扫开半秒，我猛地蹬开池壁，顺着水底暗影潜向浅水区扶梯，翻身上岸一锤敲碎墙边的全馆联动消防警报！',
        },
        {
          bg: 'n2-end3-alarm.jpg',
          fx: 'siren',
          shake: true,
          sfx: 'shock',
          scene: '02:34 · 红光警报',
          who: '岸上打手',
          role: 'who',
          voice: 'n2_e2_1',
          text: '刺耳的蜂鸣与红灯瞬间炸响整个地下三层！黑衣人们乱作一团狂奔逃散：「操！消防联动自动报警了，上面保安和警察两分钟就到！撤，快撤！」',
        },
        {
          sfx: 'splash',
          tension: 0.4,
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_1b',
          text: '闪烁的红光与水雾里，湿透的{name:周凛}从深水区翻身上岸。他不仅没怪罪我，反而几步冲过来，把那枚装着{who:老K}黑拳账本与原始监控的加密 U 盘，连同自己脖子上的红绳金属哨，一起重重按进了我掌心。',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_e2_2',
          text: '潮湿的指尖擦过我手心，他眼底燃着野性又克制的笑意：「真够狠的，林摄影师。这 U 盘交到警察手里比攥在我手里安全得多——替我交给他们，剩下的账，我自己去收。」',
        },
        {
          sfx: 'step',
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_2b',
          text: '话音刚落，他撑着金属安全护栏利落一翻，身影干脆地融进了检修通道的暗影里。',
        },
        {
          bg: 'n2-end2.jpg',
          fx: '',
          tension: 0.12,
          scene: '06:15 · 晨光街口',
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_3',
          text: '警车两分钟后接管了地下三层。那枚 U 盘里的铁证让带队刑警如获至宝——当我试探问起「{name:周凛}」时，警官说若黑拳做局属实，这份备份足以洗清他的冤屈。',
          choices: [
            {
              label: '「警官，从 704 到 B3 泳馆，这个叫老K 的地下团伙……后面还牵扯多大？」',
              branch: [
                {
                  who: '刑警队长',
                  role: 'doc',
                  voice: 'n2_e2_3a',
                  text: '警官神色微凝地合上证物袋：「这案子牵出夜城好几处地下据点，水深得很。小伙子你已经帮了大忙，接下来好好拍你的照片，别再往暗处钻了。」',
                },
              ],
            },
            {
              label: '低头握紧口袋里微凉的红绳哨，什么也没多问',
              branch: [
                {
                  who: '林澈',
                  role: 'me',
                  voice: 'n2_e2_3b',
                  text: '我把相机挂回胸前，推开商业中心大门，迎面撞进暴雨初歇后清冽的晨风里。',
                },
              ],
            },
          ],
        },
        {
          sfx: 'notify',
          tension: 0.02,
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_4',
          text: '我在街口早点铺要了两杯热豆浆，把相机和那只红绳金属哨摆在微湿的木桌上。手机屏幕忽然亮起，弹出一条陌生号码发来的短信。',
        },
        {
          who: '陌生短信',
          role: 'doc',
          voice: 'n2_e2_note',
          text: '豆浆趁热喝。哨子先放你那儿保管——等我洗干净身上这笔账，拿真名来找你赎回来。　—— {name:周凛}',
        },
      ],
    },
  ]

  function finish(index) {
    stopPoolCrisis()
    clearInterval(ticker)
    changeDepth(false)
    record('ending2' + index)
    const data = endingScripts[index]
    playCinema({
      portrait: 'zhou.webp',
      tag: '第二夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三',
      title: data.title,
      subtitle: data.subtitle,
      steps: data.steps,
      actions: [
        [
          '回到 25 秒水下抉择',
          () => {
            changeDepth(true)
            startPoolCrisis()
          },
          true,
        ],
        [
          '重玩池壁死角逼问',
          () => {
            poolPatience = 2
            changeDepth(true)
            poolConfront(0)
          },
        ],
        ['上岸补查线索', () => surface()],
        ['前往第三夜 · 请勿同时回头', next],
        ['返回封面', home],
      ],
    })
  }

  function notes() {
    const lines = [
      '我是{me:林澈}，顺着 704 翻出的「0719 泳馆卡」来 B3 踩点，被自称晚班教练的{name:周野}约来凌晨包场夜泳。',
    ]
    if (read) lines.push('值班公示栏里原教练周野被红笔划掉，物业通知写明他已于 {code:7 月 19 日} 离职，明晨 06:00 清场。')
    if (seenClock) lines.push('北墙电子钟停在 {code:02:17}，检修条写明凌晨总闸异常跳停。')
    if (seenChair)
      lines.push(
        '救生椅夹缝藏着真周野的旧工牌（圆脸中年大叔，{code:7 月 19 日}离职）——眼前男人是冒名顶替的假货。',
      )
    if (unlocked)
      lines.push(
        '密码 {code:1719} 打开了 0719 柜：里面是染血拳击缠手绷带、前拳手「{name:周凛}」旧名片，以及指向池底 {code:7 号检修口} 的泳道图。',
      )
    if (goggles) lines.push('水底黑泳镜绑着尼龙绳，笔直指向前方池底的 7 号检修盖。')
    inspect('林澈  /  调查手记', '第二夜 · 夜泳', lines, [
      ['继续调查', () => roam()],
      ['打开档案馆', openArchive],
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
      stopPoolCrisis()
      stopCinema?.()
      clearInterval(ticker)
      document.body.classList.remove('diving')
      sound.environment('pool')
      sound.stopVoice()
      $('surface').onclick = $('notes').onclick = null
    },
  }
}
