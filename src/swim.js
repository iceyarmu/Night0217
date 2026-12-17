import { sound } from './sound.js'
import { found, record, openArchive } from './archive.js'

const $ = (id) => document.getElementById(id)
const BASE_URL = (import.meta.env && import.meta.env.BASE_URL) || './'
const asset = (p) => BASE_URL + String(p).replace(/^\/+/, '')

const boardLines = [
  '! 【安全须知】 01 本池共设六条泳道，凌晨闭馆后全馆清场。｜ 02 非工作人员严禁擅入深水机房与循环检修区。｜ 03 逾期未取失物，统一暂存至 {code:0719} 储物柜。',
  '! 【晚班救生教练值班公示】 原晚班教练：{name:周野}（工号 014）——这一行被红油笔狠狠划掉了。下方新填着「当前值守：临时外聘代班」。',
  '! 【物业人事与停业通知】 原教练{name:周野}已于 {code:7 月 19 日} 办结离职。接商业中心通知，本馆自{warn:明晨 06:00 起停业整顿清场}，请所有滞留人员即刻清空 {code:0719} 失物柜。',
]

const objectives = {
  rules: '沿池边亲自走动，先排查墙上的值班公示与闭馆须知',
  chair: '在泳池四周亲自排查，核实教练「周野」的真实身份',
  locker: '走近更衣区排查 0719 储物柜线索',
  clock: '确认北墙主灯与停电时间，再准备下水',
  start: '亲自走到第六出发台，准备下潜取铁证',
  goggles: '亲自潜游并躲避强光，寻找池底沉底泳镜',
  seven: '沿尼龙绳游向水底 7 号检修口（红光时静止）',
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
    under = false,
    ambushTriggered = false,
    breathTier = 0 // 0=base(14.5s), 1=good(16.5s), 2=perfect(19s)
  let air = 100,
    exposure = 0,
    ticker,
    previous,
    crisisTimer,
    miniRaf,
    miniTimer,
    miniKeyHandler,
    diveKeyHandler,
    beamPhase = 0,
    beamDanger = false,
    beamNear = false,
    isPeeking = false,
    peekTimer = null

  const maxAirSeconds = () => (breathTier === 2 ? 19 : breathTier === 1 ? 16.5 : 14.5)

  function closeMini() {
    if (miniRaf) {
      cancelAnimationFrame(miniRaf)
      miniRaf = null
    }
    if (miniTimer) {
      clearInterval(miniTimer)
      miniTimer = null
    }
    if (miniKeyHandler) {
      window.removeEventListener('keydown', miniKeyHandler)
      miniKeyHandler = null
    }
    const el = $('miniOverlay')
    if (el) {
      el.querySelectorAll('video').forEach((v) => {
        v.pause()
        v.removeAttribute('src')
        v.load()
      })
      el.classList.remove('theater-mode')
      el.hidden = true
      el.replaceChildren()
    }
  }

  function stopPoolCrisis() {
    clearInterval(crisisTimer)
    crisisTimer = null
  }

  function clearDiveControls() {
    clearInterval(ticker)
    ticker = null
    clearTimeout(peekTimer)
    peekTimer = null
    isPeeking = false
    beamDanger = false
    beamNear = false
    exposure = 0
    if (diveKeyHandler) {
      window.removeEventListener('keydown', diveKeyHandler)
      diveKeyHandler = null
    }
    const vig = $('diveVignette')
    if (vig) vig.className = ''
    const hud = $('beamHud')
    if (hud) hud.classList.remove('danger')
    const expWrap = $('beamExp')
    if (expWrap) expWrap.classList.remove('active')
    const expBar = $('beamExpBar')
    if (expBar) expBar.style.width = '0%'
    const btn = $('breatheBtn')
    if (btn) {
      btn.onclick = null
      btn.classList.remove('danger')
    }
  }

  function target() {
    if (under) return goggles ? 'seven' : 'goggles'
    if (!read) return 'rules'
    if (!seenChair) return 'chair'
    if (!unlocked) return 'locker'
    if (!seenClock) return 'clock'
    return 'start'
  }

  function roam(hint) {
    stopPoolCrisis()
    $('objective').textContent = objectives[target()]
    room(hint)
  }

  const back = ['回到泳馆', () => roam()]

  // ================= ACT 1: 5 WEEKS LATER — SWIMMING LESSONS =================
  function begin() {
    stopPoolCrisis()
    closeMini()
    clearDiveControls()
    sound.tension(0.08)
    const hasN1 = found('key') || found('card') || found('oldphone')
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'linche.jpg',
          cam: 'zoom-in',
          scene: '第二夜 · 五周后 · 八月下旬',
          who: '林澈',
          role: 'me',
          voice: hasN1 ? 'n2_act1_1a' : 'n2_act1_1b',
          insert: found('ending11')
            ? {
                img: 'n1-ep-dawnkey.jpg',
                tag: '跨章回忆 · 704 玄关',
                title: '押金黑外套与 0719 泳馆卡',
                body: '五周过去，许川留作押金的黑色外套依然挂在 704 门后。抽屉里压着那张指向 B3 泳馆的蓝绿老卡。',
              }
            : null,
          text: hasN1
            ? '距离兰庭公寓 704 那场暴雨夜，已经过去整整五周。{name:许川}像人间蒸发一样彻底断了消息，我也回归了单身自由摄影师的接单日常——只是书桌抽屉里，一直压着当时在 704 旧书里翻出的那张蓝绿老卡：「{clue:夜城商业中心 B3 恒温泳馆 · 0719}」。'
            : '搬来夜城已经一个多月，我接了一单报酬极高的运动品牌{clue:水下人像商业样片}。书桌抽屉里恰好压着前租客留下的一张老旧体验卡：「{clue:夜城商业中心 B3 恒温泳馆 · 0719}」。',
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_act1_2',
          text: '说来丢人，我虽然接了水下拍摄单，自己却是个半吊子旱鸭子——浅水区能狗刨两下，一进深水区就心慌呛水，闭气连十秒都撑不住。为了不砸掉这单大活，我顺手拿着那张老卡，去冷清便宜的 B3 老泳馆报了四节晚班闭气私教课。',
        },
        {
          bg: 'n2-lesson.jpg',
          video: 'video/n2-v1-lesson.mp4',
          sfx: 'splash',
          tension: 0.14,
          scene: '私教课第 1 晚 · 22:30 · B3 浅水区',
          who: '林澈',
          role: 'me',
          voice: 'n2_act1_3_v2',
          text: '给我上课的是个自称晚班教练「{name:周野}」的男人。二十九岁，肩宽腰窄、肌肉练得极硬朗，额头架着黑泳镜，胸口垂着一只红绳金属哨——离近了才注意到，他锁骨下和肋侧留着几道早已愈合发白的细疤，指关节上也磨着一层厚厚的老茧。',
        },
        {
          who: '周野',
          role: 'name',
          voice: 'n2_act1_4',
          text: '浅水池波光晃动。他站在我身侧半步，滚烫宽厚的手掌直接扶住我浸在水里的腰侧，另一只手轻轻抬起我发僵的下巴，低声嗤笑：「林摄影师，你这哪像来学深潜的，整个人抖得跟掉进水里的小狗似的——真敢接水下拍摄单？」',
          choices: [
            {
              label: '耳根瞬间烧红，嘴硬扶住池沿：「谁抖了！我只是……深水区水太凉，你先教我换气！」',
              branch: [
                {
                  who: '周野',
                  role: 'name',
                  voice: 'n2_act1_5a',
                  text: '他眼底带着促狭的野气凑近耳畔，湿热的气息擦过我耳廓：「行，嘴硬的小狗。那别光抓着瓷砖不撒手——手给我，今晚先把水下吐泡换气练熟了。」',
                },
              ],
            },
            {
              label: '目光落在他指节的老茧和肋侧旧疤上：「教练，泳池教练的手怎么会磨出像打拳才有的厚茧？」',
              branch: [
                {
                  who: '周野',
                  role: 'name',
                  voice: 'n2_act1_5b_v2',
                  text: '他动作极快地顿了一瞬，眼底闪过一丝锋利的戒备，随即漫不经心地勾起嘴角：「以前在老拳馆练过几年，落下的旧疤。小摄影师观察力倒挺毒——先顾好你自己的肺活量吧，下水！」',
                },
              ],
            },
          ],
        },
      ],
      onDone: () => openBreathLesson(),
    })
  }

  // ================= MINI-GAME 1: TIGHTER BREATHING RHYTHM LESSON =================
  function openBreathLesson() {
    closeMini()
    sound.environment('pool')
    sound.tension(0.18)
    const overlay = $('miniOverlay')
    overlay.hidden = false
    let round = 1
    const totalRounds = 5
    let hits = 0
    let pos = 8
    let dir = 1
    let locked = false
    let zoneStart = 38
    let zoneWidth = 22
    let speed = 78
    let lastTime = performance.now()

    overlay.innerHTML = `
      <div class="mini-card">
        <img class="mini-bg" src="${asset('n2-lesson.jpg')}" alt="泳池换气私教课" />
        <div class="mini-head">
          <span class="mini-tag">第一幕 · 晚班游泳私教课挑战</span>
          <span class="mini-score" id="rScore">第 1 / 5 轮 · 命中 0 次</span>
        </div>
        <h2 class="mini-title">水中闭气与换气节奏训练</h2>
        <p class="mini-desc">周野扶稳你的腰教你水下换气。随着轮数加深，节拍越来越快、换气窗口越来越窄！当白点滑入<strong>青色区间</strong>时精准按下 <kbd>Space</kbd> 或点击按钮：命中 <strong>4 次以上</strong>解锁完美闭气（19 秒），2~3 次解锁进阶闭气（16.5 秒）。</p>
        <div class="rhythm-box">
          <div class="rhythm-track">
            <div class="rhythm-target" id="rTarget"></div>
            <div class="rhythm-cursor" id="rCursor"></div>
          </div>
          <div class="rhythm-feedback" id="rFeed">盯着光点滑入高亮区间，默数节拍再抬头换气！</div>
          <div class="mini-actions" id="rActions">
            <button class="mini-btn" id="rHitBtn">吸气换气！<kbd>Space</kbd></button>
          </div>
        </div>
      </div>
    `

    const targetEl = $('rTarget')
    const cursorEl = $('rCursor')
    const scoreEl = $('rScore')
    const feedEl = $('rFeed')
    const actionsEl = $('rActions')

    function setupRound() {
      zoneWidth = Math.max(12, 22 - (round - 1) * 2.5)
      zoneStart = 20 + Math.random() * (60 - zoneWidth)
      speed = 78 + (round - 1) * 15
      targetEl.style.left = zoneStart + '%'
      targetEl.style.width = zoneWidth + '%'
      scoreEl.textContent = `第 ${round} / ${totalRounds} 轮 · 命中 ${hits} 次`
      locked = false
    }

    const hitQuips = [
      '「漂亮！肺活量稳住了，腰别塌，下一轮我加快手势。」',
      '「不错嘛林摄影师，水下吐气顺多了——继续，手别松开我。」',
      '「够聪明，一点就透。比刚才发抖的时候乖多了。」',
      '「气息完全卡准了！照这进度，深水区也敢放你下去了。」',
      '「全中！看来这笔私教费没白收，今晚游完请你喝热豆浆。」',
    ]
    const missQuips = [
      '呛了一口水咳得直冒水花！他单臂把你捞进滚烫的胸口拍背：「别急着吸气，蠢小狗，盯着我的手势再来。」',
      '节奏偏了半拍，鼻腔一阵发酸！他顺手抹掉你睫毛上的水珠低笑：「慌什么？有我扶着你呢，沉住气。」',
    ]

    function finishLesson() {
      if (miniRaf) {
        cancelAnimationFrame(miniRaf)
        miniRaf = null
      }
      if (miniKeyHandler) {
        window.removeEventListener('keydown', miniKeyHandler)
        miniKeyHandler = null
      }
      breathTier = hits >= 4 ? 2 : hits >= 2 ? 1 : 0
      const tierLabel =
        breathTier === 2
          ? `完美出师（${hits}/5）· 闭气上限 19.0 秒`
          : breathTier === 1
            ? `进阶合格（${hits}/5）· 闭气上限 16.5 秒`
            : `基础水平（${hits}/5）· 闭气上限 14.5 秒`
      scoreEl.textContent = tierLabel
      feedEl.className = 'rhythm-feedback ' + (breathTier >= 1 ? 'hit' : 'miss')
      feedEl.textContent =
        breathTier === 2
          ? '四晚特训下来，你已经能在深水里沉住气稳定换气！他扯下毛巾盖在你湿漉漉的头上揉了一把：「行，算你完美出师。」'
          : breathTier === 1
            ? '总算敢把头埋进水里卡拍换气了。如果你想在后面深水潜行拿满 19 秒完美闭气，也可以再挑战一轮！'
            : '呛了不少水，深水区会非常吃力——建议再练一轮提升闭气上限！'
      actionsEl.innerHTML = ''
      const goBtn = document.createElement('button')
      goBtn.className = 'mini-btn'
      goBtn.textContent = '继续剧情 · 第 2~3 晚私教升温'
      goBtn.onclick = () => {
        sound.play('click')
        closeMini()
        startMidLessons()
      }
      actionsEl.append(goBtn)
      if (breathTier < 2) {
        const retryBtn = document.createElement('button')
        retryBtn.className = 'mini-btn secondary'
        retryBtn.textContent = '再练一轮（冲击 4/5 完美闭气）'
        retryBtn.onclick = () => {
          sound.play('click')
          openBreathLesson()
        }
        actionsEl.append(retryBtn)
      }
    }

    function attemptHit() {
      if (locked) return
      locked = true
      const ok = pos >= zoneStart - 1.0 && pos <= zoneStart + zoneWidth + 1.0
      if (ok) {
        hits++
        sound.play('unlock')
        feedEl.className = 'rhythm-feedback hit'
        feedEl.textContent = '✓ 精准换气！' + hitQuips[Math.min(hits - 1, hitQuips.length - 1)]
      } else {
        sound.play('splash')
        feedEl.className = 'rhythm-feedback miss'
        feedEl.textContent = '✗ 节奏偏了！' + missQuips[(round + hits) % missQuips.length]
      }
      setTimeout(() => {
        if ($('miniOverlay').hidden) return
        if (round >= totalRounds) {
          finishLesson()
        } else {
          round++
          setupRound()
        }
      }, 900)
    }

    $('rHitBtn').onclick = attemptHit
    miniKeyHandler = (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault()
        attemptHit()
      }
    }
    window.addEventListener('keydown', miniKeyHandler)

    setupRound()
    lastTime = performance.now()
    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (!locked) {
        pos += dir * speed * dt
        if (pos >= 96) {
          pos = 96
          dir = -1
        } else if (pos <= 4) {
          pos = 4
          dir = 1
        }
        cursorEl.style.left = pos + '%'
      }
      miniRaf = requestAnimationFrame(tick)
    }
    miniRaf = requestAnimationFrame(tick)
  }

  // ================= ACT 1B: NIGHTS 2-3 MONTAGE (WARMTH & CHEMISTRY BEFORE THE TWIST) =================
  function startMidLessons() {
    sound.environment('pool')
    sound.tension(0.12)
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'n2-lesson.jpg',
          cam: 'closeup',
          sfx: 'splash',
          scene: '私教课第 2 晚 · 22:45 · 浅水池沿',
          who: '林澈',
          role: 'me',
          text: '第二晚练深水漂浮，我脚底一滑差点呛水——他大臂瞬间揽住我后腰往怀里一带，掌心滚烫得惊人。',
        },
        {
          bg: 'n2-end2.jpg',
          cam: 'pan-left',
          scene: '私教课第 3 晚 · 23:10 · 街口豆浆摊',
          who: '林澈',
          role: 'me',
          text: '第三晚下课，他请我喝热豆浆。递杯子时袖口滑开一截，我一眼瞥见他小臂内侧那道狰狞的旧伤疤。',
          choices: [
            {
              label: '目光停在他旧伤上：「教练，这不像普通摔伤吧？」',
              branch: [
                {
                  cam: 'zoom-in',
                  who: '周野',
                  role: 'name',
                  sfx: 'heartbeat',
                  text: '他握杯的手顿了半秒，随即把热豆浆塞进我掌心低笑：「小摄影师眼神太毒——专心练好你的闭气，明晚最后一课。」',
                },
              ],
            },
            {
              label: '把热豆浆贴在他冻凉的手背上：「谢啦教练，明晚最后一课带我进深水区？」',
              branch: [
                {
                  cam: 'zoom-in',
                  who: '周野',
                  role: 'name',
                  sfx: 'heartbeat',
                  text: '他眼底野气一软，指尖顺势蹭过我手背：「小狗胆子变大了——明晚别怂。」',
                },
              ],
            },
          ],
        },
      ],
      onDone: startNightFour,
    })
  }

  // ================= ACT 2: NIGHT 4 — RETURNING FOR CAMERA BATTERY =================
  function startNightFour() {
    sound.tension(0.24)
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'nightpool.webp',
          sfx: 'step',
          scene: '第四晚 · 凌晨 02:17 · 折返泳馆',
          who: '林澈',
          role: 'me',
          voice: 'n2_act2_1',
          text:
            breathTier >= 1
              ? '连续上了四晚私教课，我终于不再怕深水，闭气也能稳稳撑住。今晚 22:30 下课后，他照例陪我在街口宵夜摊喝热豆浆、聊水下拍摄布光；可回到家快凌晨两点整理器材时，我一摸相机包才暗叫不好——备用电池落在了池边出发台。想到明早泳馆就要清场，我赶紧赶回 B3 拿 0719 老卡刷开侧门。'
              : '连续四晚跟着他泡在池子里，我总算勉强敢下深水了。今晚下课后在街口喝完热豆浆回到住处整理器材，已快凌晨两点，我一摸相机包却暗叫不好——备用电池落在了池边出发台。想到明早泳馆就要清场，我赶紧赶回 B3 刷侧门折返。',
        },
        {
          sfx: 'shock',
          tension: 0.36,
          who: '林澈',
          role: 'me',
          voice: 'n2_act2_2_v2',
          text: '凌晨 02:17，泳馆主灯刚巧咔哒熄灭，只剩水底幽蓝应急灯亮着。我刚推开侧门，就听见更衣区传来铁皮柜急促翻动的声响——走近一看，平时不紧不慢的「{name:周野}」正连夜清空 {code:0719} 储物柜，往黑色防水背包里塞一卷{warn:早已干涸发褐、沾满半年前旧血印的拳击缠手绷带}和几张旧名片！',
        },
        {
          who: '周野',
          role: 'name',
          voice: 'n2_act2_3_v2',
          text: '门轴轻响，他瞳孔骤然一缩，飞快把旧绷带和名片塞回 {code:0719} 柜随手一合，转身扯过毛巾盖住背包，嗓音瞬间沉了几分：「怎么大深夜又跑回来了？电池在出发台对吧——明天清场乱得很，我先去机房关循环水泵总阀，你拿完电池赶紧走，更衣区这边别乱碰。」',
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_act2_4',
          text: '沉重的机房铁门在他身后合上。他刚才藏进 0719 柜子的绝对不是普通游泳装备——连柜门锁舌都因为太仓促没完全扣死。趁他去机房这几分钟，我必须把这座泳馆的异样查清楚！',
        },
      ],
      onDone: () => {
        roam('趁他在机房关水泵总阀，调查南墙公示栏、救生椅、0719 储物柜与北墙电子钟')
      },
    })
  }

  function checkReadyForAmbush() {
    if (read && seenChair && unlocked && seenClock && !ambushTriggered) {
      triggerPoolAmbush()
      return true
    }
    return false
  }

  function readRules() {
    read = true
    sound.speak('n2_spot_rules')
    inspect(
      '泳馆南墙  /  值班公示栏',
      '原晚班教练「周野」早已离职',
      [
        '@ 身份穿帮｜真教练「周野」7月19日已离职 · 明晨 06:00 全馆停业清场！',
        ...boardLines,
        '我盯着公示栏那道刺眼的红杠愣住了——如果真正的晚班教练{name:周野}早在 {code:7 月 19 日} 就办结离职，现在只有临时外聘代班……那教了我四天游泳、自称「{name:周野}」的男人，{warn:为什么要冒充一个离职教练}？！',
      ],
      [
        [
          '记下异常，继续检查泳馆',
          () => {
            if (!checkReadyForAmbush()) roam('去看看池边的红漆救生椅和更衣区 0719 柜')
          },
        ],
      ],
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
        '@ 冒名顶替实锤｜真周野证件照是圆脸中年大叔，教我四天的帅哥根本不是周野！',
        '红漆救生椅的踏板夹缝里，卡着一只一模一样的{clue:红绳金属哨}，下面压着一张被水汽浸得微卷的塑封工作证。',
        '! 【B3 恒温泳馆工作证】 姓名：{name:周野}｜ 岗位：晚班救生教练（工号 014）｜ 背面物业退卡注记：{code:7 月 19 日离职交接}',
        '证件照上是一个圆脸、戴黑框眼镜的三十多岁中年男人——跟教了我四天游泳的宽肩野性帅哥，{warn:压根不是同一个人}！',
      ],
      [
        [
          '收好旧工牌，去检查 0719 储物柜',
          () => {
            if (!checkReadyForAmbush()) roam('去更衣区看看他刚才仓促合上的 0719 储物柜')
          },
        ],
      ],
      'whistle',
    )
  }

  function locker() {
    unlocked = true
    record('plan')
    sound.play('unlock')
    sound.speak('n2_spot_locker_v2')
    const hasN1Key = found('key')
    const openCrossNote = () => {
      sound.play('unlock')
      inspect(
        '跨章联动暗盒  /  0719 红牌钥匙',
        '许川五周前留给周凛的暗号',
        [
          '@ 跨章高光联动｜你在第一夜 704 纸箱里拿到的 0719 红牌黄铜钥匙，咔哒拧开了最里层的隐藏铜锁暗盒！',
          '! 【许川留笺 · 7 月 19 日撤离前】 「查到老K 也在盯你手里的拳场监控备份，我已帮你在水底 7 号口外做了防潮暗记——若老K 清场，先保人，别硬拼。—— X.C.」',
          '我脊背一阵发麻：原来五周前的{name:许川}在暗查 B3 洗钱线时，早就发现并暗中帮过躲在这里的{name:周凛}！两场暴雨夜，彻底串成了同一盘棋！',
        ],
        [
          [
            '收好线索，继续排查北墙电子钟',
            () => {
              if (!checkReadyForAmbush()) roam('再去看看北墙高悬的红色电子钟')
            },
          ],
        ],
        'key',
      )
    }
    const choices = []
    if (hasN1Key) {
      choices.push(['🔑 插入第一夜 704 纸箱拿到的 0719 红牌钥匙，打开隐藏铜锁暗盒！', openCrossNote])
    }
    choices.push([
      '记下水底 7 号口位置，去查看北墙电子钟',
      () => {
        if (!checkReadyForAmbush()) roam('再去看看北墙高悬的红色电子钟')
      },
    ])
    inspect(
      '更衣区  /  0719 储物柜',
      '旧拳击缠手绷带与前拳手「周凛」',
      [
        '@ 真实身份曝光｜前拳手「周凛」遭老K 做局栽赃 · 铁证藏在水底 7 号检修口！',
        '他刚才藏东西太急，柜门锁舌根本没扣死，我轻轻一拉就弹开了！',
        '里面压着那卷{clue:发旧泛褐、留着半年前干涸暗红印子的拳击缠手绷带}，旁边夹着地下拳馆旧赛程名片：正面印着他的冷峻侧脸与真名「{name:周凛}」，背面急促写着：「{warn:老K 做局收买裁判下黑手，别回拳馆，立刻藏身}」。',
        '内门贴着一张防水{clue:泳道结构图}，红笔在{clue:第 6 泳道深水区尽头}圈出数字 {code:7}：「{warn:7 号废弃循环检修口｜定位标记：泳池中段沉底黑泳镜}」。',
        hasN1Key
          ? '更让人心头一震的是——柜子最里层竟然焊着一只带铜锁的隐藏暗盒，锁孔大小跟你第一夜从 704 纸箱底翻出的 {code:0719 红牌黄铜钥匙} 一模一样！'
          : '柜子底层压着一只空了的防水袋空壳，看来他最值钱的保命东西，根本没敢留在明天要被清场的更衣柜里。',
      ],
      choices,
      'plan',
    )
  }

  function clock() {
    seenClock = true
    sound.speak('n2_spot_clock')
    inspect(
      '池北墙  /  红色电子钟',
      '卡死在 02:17 的断电时刻',
      [
        '@ 02:17 断电清场｜主照明已自动切断 · 明早六点清场前他必须带走水底铁证！',
        '高悬的红色 LED 电子钟纹丝不动，牢牢卡在 {code:02:17}。',
        '钟底下贴着物业电工傍晚签字的黄纸检修条：',
        '! 【B3 泳馆电力检修通知】 主照明线路老化，系统已设定于凌晨 {code:02:17} 自动切断泳馆主照明；因明晨 06:00 起停业清场，不再恢复主灯，仅保留水底应急灯。',
        '刚才 02:17 我推门进来时主灯恰好熄灭，电子钟也停在了这一刻！明天一早六点这里就要彻底清场——难怪他今晚连夜收拾 0719 柜准备撤离，还必须把藏在水底 7 号口的东西带走！',
      ],
      [
        [
          '收起手记',
          () => {
            if (!checkReadyForAmbush()) roam('把泳馆剩余的几处异常都查清楚')
          },
        ],
      ],
    )
  }

  // ================= ACT 2 CLIMAX: PURSUERS BREAK IN (100% LOGICAL DIVISION OF LABOR) =================
  function triggerPoolAmbush() {
    ambushTriggered = true
    sound.tension(0.82)
    playCinema({
      portrait: 'zhou.webp',
      steps: [
        {
          bg: 'nightpool.webp',
          video: 'video/n2-v2-ambush.mp4',
          fx: 'flash',
          shake: true,
          sfx: 'shock',
          scene: '02:26 · B3 卷帘门遭强撬！',
          who: '林澈',
          role: 'me',
          voice: 'n2_amb_1',
          text: '刚看完北墙电子钟，B3 入口方向骤然炸响铁门被液压钳撬开的刺耳巨响！十几道刺眼的白光手电穿透走廊雾气，直直切进漆黑的泳馆！',
        },
        {
          who: '岸上打手',
          role: 'who',
          voice: 'n2_amb_2',
          text: '「封死安全出口！老K 说了，明早六点泳馆一清场线索就全暴露了——活要见周凛，死要见那枚 U 盘！每个角落和泳池都给我照仔细了！」',
        },
        {
          sfx: 'step',
          who: '周凛',
          role: 'name',
          voice: 'n2_amb_3_v2',
          text: '一只滚烫有力的手猛地从立柱阴影里伸出来，一把将我拉进暗处。{name:周凛}眼神冷得像刀，声音压得极低极快：「你已经翻过 0719 柜了吧？听好——外面那帮人拿着我的照片专门抓我，我要是自己跳进深水，他们一围池边我就成了瓮中捉鳖！」',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_amb_4_v2',
          text: '他死死盯进我眼底，声线哑得发紧：「只有我故意在南侧更衣区现身制造动静，才能把他们主力全引离深水区！他们不认识你——能洗清我半年前冤屈的监控 U 盘和塑封铁证，就封在第六道水底 7 号检修口里。{me:林澈}，这四天练熟的闭气，敢不敢替我潜下去把东西摸出来？我甩开他们马上回深水区接应你！」',
        },
        {
          who: '林澈',
          role: 'me',
          voice: 'n2_amb_5_v2',
          text: '我看着他发红却倔强得要命的眼睛，重重点头！他扯过胸前的红绳金属哨在指间用力攥紧了一瞬，低声道：「听见我引开动静立刻下潜！」随即反身大步冲向更衣区暗廊故意踹翻一排铁桶——大批手电光立刻朝他追去！现在，趁深水区只剩零星巡逻光柱，我必须亲自潜游过去拿到铁证！',
        },
      ],
      onDone: () => {
        start()
      },
    })
  }

  function start() {
    if (!read || !seenClock || !seenChair || !unlocked) {
      return inspect(
        '第六出发台',
        '先查清楚泳馆异样',
        [
          '深水区漆黑幽蓝。先趁他还在机房，把{clue:值班公示栏、红漆救生椅、0719 储物柜和北墙电子钟}全部查清楚。',
        ],
        [back],
      )
    }
    if (!ambushTriggered) return triggerPoolAmbush()
    const maxSec = maxAirSeconds()
    panel(
      'visit',
      '潜行入水  /  高危深水挑战',
      '红光停步屏息，暗影探头换气！',
      [
        '南侧更衣廊传来剧烈追逐声——{name:周凛}已经替我引开了大部分人，但仍有两名打手守在池边，举着强光手电周期性扫射水面！',
        '! 【硬核深水潜行规则 · 严禁逃课】',
        `! 1. 水下禁止自动导航！必须用 {code:WASD / 虚拟摇杆} 亲自游到距离目标 {code:3.4 米内} 才能互动；氧气极限仅 {warn:${maxSec} 秒}，耗尽即窒息溺水！`,
        '! 2. {warn:🔴 强光扫过水面时：必须立刻松手静止屏息！} 强光下继续划水或强行探头换气，都会瞬间暴露被抓！',
        '! 3. 只有顶部雷达显示 {clue:🟢 水面暗影} 时，才可按 {code:空格 Space} 或点下方大按钮【↑ 探出水面换气】原地补满氧气！',
      ],
      [['深吸一口气，从浅水左角潜入池底！', dive], back],
    )
  }

  // ================= ACT 3: MINI-GAME 2 — REAL HARDCORE STEALTH DIVE =================
  function changeDepth(submerged) {
    clearDiveControls()
    under = submerged
    document.body.classList.toggle('diving', under)
    sound.environment(under ? 'dive' : 'pool')
    sound.tension(under ? 0.86 : 0.35)
    world.dive(under)
  }

  function updateOxygenUI() {
    const meter = $('air')?.querySelector('meter')
    const label = $('air')?.querySelector('b')
    if (meter) meter.value = air
    if (label) label.textContent = Math.ceil(air) + '%'
    $('air')?.classList.toggle('low', air < 32)
    $('diveVignette')?.classList.toggle('air-low', air < 32)
  }

  function updateBeamUI() {
    const hud = $('beamHud')
    const dot = $('beamDot')
    const label = $('beamLabel')
    const stateEl = $('beamState')
    const btn = $('breatheBtn')
    const vig = $('diveVignette')
    const expWrap = $('beamExp')
    const expBar = $('beamExpBar')
    if (!hud || !dot) return
    const xPct = (0.5 - 0.46 * Math.cos(beamPhase * Math.PI * 2)) * 100
    dot.style.left = xPct + '%'
    const inDanger = xPct >= 33 && xPct <= 67
    const nearDanger = !inDanger && xPct >= 23 && xPct <= 77
    beamDanger = inDanger
    beamNear = nearDanger
    hud.classList.toggle('danger', inDanger)
    vig?.classList.toggle('beam-danger', inDanger)
    if (expWrap && expBar) {
      expWrap.classList.toggle('active', exposure > 2)
      expBar.style.width = Math.min(100, exposure) + '%'
    }
    if (btn) {
      btn.classList.toggle('danger', inDanger || nearDanger)
      btn.innerHTML = inDanger
        ? '⚠️ 强光压顶！静止屏息，切勿移动/探头！'
        : nearDanger
          ? '⚠️ 光柱即将扫过！暂勿探头，准备静止！'
          : isPeeking
            ? '正在探头大口换气……'
            : '↑ 探出水面换气 <kbd>Space</kbd>'
    }
    if (inDanger) {
      label.textContent =
        exposure > 18 ? '水花暴露中！立刻松开移动键静止！' : '强光正扫过水面 · 静止屏息别划水！'
      stateEl.textContent = exposure > 18 ? '暴露 ' + Math.round(exposure) + '%' : '危险！静止'
    } else if (nearDanger) {
      label.textContent = '光柱逼近中 · 别探头，准备停步屏息'
      stateEl.textContent = '即将扫过'
    } else {
      label.textContent = '水面暗影 · 可全速潜游或按空格换气'
      stateEl.textContent = '安全'
    }
  }

  function diveFail(reason) {
    clearDiveControls()
    sound.play('shock')
    sound.tension(0.95)
    const titles = {
      beam: ['强光锁死水面！', '「水面冒头了！抓人！」'],
      move: ['水下划水暴露！', '「水底有水花和黑影在动！围住第六道！」'],
      air: ['深水窒息 · 氧气耗尽！', '肺像要炸开，视野彻底发黑……'],
      pry: ['撬盖超时 · 彻底缺氧！', '生锈铁盖卡死了最后一口气……'],
    }
    const msgs = {
      beam: '我偏偏在强光手电正扫过水面时探出了头！雪白光柱瞬间死死钉在我脸上，岸上立刻炸开打手的怒吼！',
      move: '强光正压在头顶，我却没能及时停下划水！晃动的水纹和气泡立刻引来了岸上五六道刺眼的手电光柱！',
      air: '我在深水里憋过了极限，冰冷的池水猛地呛进气管，剧烈挣扎在水面搅出一大片暴露位置的水花！',
      pry: '生锈的 7 号检修盖实在太紧，撬到一半我彻底耗尽了最后一口气，被迫呛水浮出了水面！',
    }
    const [tag, title] = titles[reason] || titles.air
    panel(
      'visit',
      tag,
      title,
      [msgs[reason] || msgs.air],
      [
        [
          '咬牙重试深水潜行（牢记：红光静止、绿灯换气）',
          () => {
            goggles = false
            dive()
          },
        ],
        [
          '彻底暴露，进入结局一《沉底》',
          () => {
            finish(0)
          },
        ],
      ],
    )
    shakeStory?.()
  }

  function peekForAir() {
    if (!under || isPeeking || document.body.dataset.view !== 'room') return
    if (beamDanger) {
      diveFail('beam')
      return
    }
    isPeeking = true
    sound.play('gasp')
    $('diveVignette')?.classList.add('breathing')
    updateBeamUI()
    air = 100
    updateOxygenUI()
    $('tips').textContent = '趁暗影探出水面猛吸了一大口气！氧气已恢复 100%。'
    peekTimer = setTimeout(() => {
      isPeeking = false
      $('diveVignette')?.classList.remove('breathing')
      if (under && beamDanger) {
        diveFail('beam')
        return
      }
      updateBeamUI()
    }, beamNear ? 900 : 720)
  }

  function dive() {
    changeDepth(true)
    sound.play('splash')
    const maxSec = maxAirSeconds()
    air = 100
    exposure = 0
    beamPhase = 0.04
    updateOxygenUI()
    updateBeamUI()

    const btn = $('breatheBtn')
    if (btn) btn.onclick = peekForAir
    diveKeyHandler = (e) => {
      if (
        (e.code === 'Space' || e.key === ' ') &&
        under &&
        document.body.dataset.view === 'room' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        peekForAir()
      }
    }
    window.addEventListener('keydown', diveKeyHandler)

    previous = performance.now()
    let lastHeartbeat = 0
    let lastWarn = 0
    ticker = setInterval(() => {
      const now = performance.now()
      const elapsed = Math.min(350, now - previous)
      previous = now
      if (
        document.hidden ||
        document.body.dataset.view !== 'room' ||
        document.querySelector('dialog[open]')
      )
        return
      // 7.6s cycle: tight, rhythmic stealth sweep
      beamPhase = (beamPhase + elapsed / 7600) % 1
      if (beamDanger && world.isMoving?.()) {
        exposure = Math.min(100, exposure + (elapsed / 1300) * 100)
        if (now - lastWarn > 420) {
          lastWarn = now
          sound.play('click')
        }
        if (exposure >= 100) {
          diveFail('move')
          return
        }
      } else {
        exposure = Math.max(0, exposure - (elapsed / 1800) * 100)
      }
      updateBeamUI()
      if (isPeeking && beamDanger) {
        diveFail('beam')
        return
      }
      if (!isPeeking) {
        air = Math.max(0, air - (elapsed / (maxSec * 1000)) * 100)
        updateOxygenUI()
        if (air < 34 && now - lastHeartbeat > 780) {
          lastHeartbeat = now
          sound.play('heartbeat')
        }
        if (air <= 0) {
          diveFail('air')
          return
        }
      }
    }, 70)

    roam(
      goggles
        ? '沿着池底蓝色尼龙绳游向最深角 7 号口！红光时立刻停手静止，安全时按空格换气！'
        : '用 WASD / 摇杆亲自游向池底中段的沉底泳镜！红光扫过时必须静止，安全时按空格换气！',
    )
  }

  function surface(hint = '退回岸边暗处，暂避风头。') {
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
      '深水池底  /  中段定位标记',
      '一副沉底的黑泳镜',
      [
        '@ 水底定位找到｜0719 黑泳镜拴着尼龙绳，斜直指向右前方深水「7 号检修口」！',
        '池底蓝瓷砖上静静压着一副{clue:黑色泳镜}，镜带绑着一小块铅坠，刚好沉在泳池中深水区。',
        '镜带内侧刻着极小的数字 {code:0719}，铅坠拴着一根拉直的细尼龙绳，沿着池底斜斜指向右前方深水尽头那块刻着数字 {code:7} 的金属循环检修盖！',
        '! 提示：关闭卡片后氧气与手电扫射立刻继续！如果氧气偏低，记得等顶部变【🟢 安全】立刻按空格探头换一口气，再冲向 7 号口！',
      ],
      [['沿着池底尼龙绳游向 7 号检修口', () => roam('找到标记了！沿尼龙绳游向深水右角 7 号口，红光时别动！')]],
      'goggles',
    )
  }

  // ================= MINI-GAME 2B (REBUILT): STEALTH PRY HATCH 7 UNDER OVERHEAD FLASHLIGHT =================
  function seven() {
    clearDiveControls()
    closeMini()
    sound.tension(0.94)
    const overlay = $('miniOverlay')
    overlay.hidden = false
    let progress = 0
    const goalTaps = 5
    let leftMs = breathTier === 2 ? 18500 : breathTier === 1 ? 16000 : 14000
    let pryExposure = 0
    let phase = 0.08
    let done = false

    overlay.innerHTML = `
      <div class="mini-card mg-shell">
        <div class="mini-head">
          <span class="mini-tag">深水 7 号检修口 · 躲强光蓄力撬盖</span>
          <span class="mini-score" id="pryClock">剩余闭气 ${(leftMs / 1000).toFixed(1)}s</span>
        </div>
        <h2 class="mini-title">趁强光移开时撬开铁盖！红光压顶时千万别动！</h2>
        <p class="mini-desc">生锈铁盖卡得很死，需要用力撬动 <strong>5 次</strong>！但岸上强光正扫过头顶：<strong>🟢 暗影安全时按 <kbd>Space</kbd> / 按钮发力</strong>；<strong>🔴 红光扫过时必须停手</strong>，乱撬冒气泡会立刻暴露！</p>

        <div class="pry-beam-box" id="pryBeamBox">
          <div class="pry-beam-row">
            <span id="pryBeamLbl">🟢 水面暗影 · 快发力撬盖！</span>
            <strong id="pryExpLbl">暴露 0%</strong>
          </div>
          <div class="beam-track"><div id="pryBeamDot"></div><div class="beam-zone"></div></div>
        </div>

        <div class="rhythm-box" style="margin-top:10px;">
          <div class="rhythm-track">
            <div class="rhythm-target" id="pryBar" style="left:0;width:0%;transition:width 0.12s ease;"></div>
          </div>
          <div class="rhythm-feedback" id="pryFeed">撬开进度 0 / 5 · 盯紧上方手电光柱，绿区果断发力！</div>
          <div class="mini-actions">
            <button class="mini-btn" id="pryBtn">🟢 暗影发力撬盖！<kbd>Space</kbd></button>
          </div>
        </div>
      </div>
    `

    const barEl = $('pryBar')
    const clockEl = $('pryClock')
    const feedEl = $('pryFeed')
    const beamBox = $('pryBeamBox')
    const beamLbl = $('pryBeamLbl')
    const expLbl = $('pryExpLbl')
    const beamDot = $('pryBeamDot')
    const pryBtn = $('pryBtn')

    let dangerNow = false

    function syncBeam() {
      const xPct = (0.5 - 0.46 * Math.cos(phase * Math.PI * 2)) * 100
      beamDot.style.left = xPct + '%'
      dangerNow = xPct >= 34 && xPct <= 66
      beamBox.classList.toggle('danger', dangerNow)
      beamLbl.textContent = dangerNow ? '🔴 强光压顶！立刻停手屏息！' : '🟢 水面暗影 · 快发力撬盖！'
      expLbl.textContent = '暴露 ' + Math.round(pryExposure) + '%'
      pryBtn.classList.toggle('accent', dangerNow)
      pryBtn.textContent = dangerNow ? '⚠️ 强光正扫过！别按！' : `🟢 暗影发力撬盖！（${progress} / ${goalTaps}）`
    }

    function tapPry() {
      if (done) return
      if (dangerNow) {
        pryExposure = Math.min(100, pryExposure + 55)
        sound.play('splash')
        feedEl.className = 'rhythm-feedback miss'
        feedEl.textContent = '⚠️ 糟了！红光压顶时乱撬冒出一大串气泡！立刻停手等光移开！'
        syncBeam()
        if (pryExposure >= 100) {
          done = true
          closeMini()
          diveFail('move')
        }
        return
      }
      progress++
      sound.play(progress >= goalTaps ? 'unlock' : 'click')
      barEl.style.width = Math.min(100, (progress / goalTaps) * 100) + '%'
      feedEl.className = 'rhythm-feedback hit'
      feedEl.textContent =
        progress >= goalTaps
          ? '✓ 咔哒一声！生锈铁盖轰然掀开，一把拽出双层透明防水袋！'
          : `✓ 暗影发力成功（${progress} / ${goalTaps}）！铁盖松动了，留意上方光柱！`
      syncBeam()
      if (progress >= goalTaps) {
        done = true
        closeMini()
        triggerUnderwaterBreathCinema()
      }
    }

    pryBtn.onclick = tapPry
    miniKeyHandler = (e) => {
      if ((e.code === 'Space' || e.key === ' ') && !e.repeat) {
        e.preventDefault()
        tapPry()
      }
    }
    window.addEventListener('keydown', miniKeyHandler)

    let last = performance.now()
    syncBeam()
    miniTimer = setInterval(() => {
      if (done) return
      const now = performance.now()
      const dt = Math.min(200, now - last)
      last = now
      leftMs = Math.max(0, leftMs - dt)
      phase = (phase + dt / 4200) % 1
      pryExposure = Math.max(0, pryExposure - dt * 0.008)
      clockEl.textContent = '剩余闭气 ' + (leftMs / 1000).toFixed(1) + 's'
      syncBeam()
      if (leftMs <= 3000) sound.play('heartbeat')
      if (leftMs <= 0) {
        done = true
        closeMini()
        diveFail('pry')
      }
    }, 60)
  }

  // ================= UNDERWATER BREATH-SHARING CINEMA =================
  function triggerUnderwaterBreathCinema() {
    sound.tension(0.92)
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
          voice: 'n2_under_1_v2',
          text: '铁盖掀开的一瞬，我一把拽出里面沉甸甸的双层透明防水袋——隔着透明防水层，里面封着一枚刻着「{code:0719}」的加密金属 U 盘、一本假护照，还有三张过塑防水的彩色打印铁证页！',
        },
        {
          fx: 'flash',
          cam: 'pulse',
          shake: true,
          sfx: 'splash',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_2',
          text: '可就在这一秒，岸上发现更衣区的动静是调虎离山！十几道雪白强光猛地回扫第六道深水区，彻底堵死了我的上浮路线！',
          interact: {
            label: '🫁 肺部彻底见底——死死抓住暗影里揽过来的手臂！',
            sfx: 'heartbeat',
          },
        },
        {
          bg: 'n2-breath.jpg',
          video: 'video/n2-v3-breath.mp4',
          fx: '',
          sfx: 'heartbeat',
          scene: '02:32 · 池底死角 · 水下渡气',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_3_v2',
          text: '刚才撬盖耗尽了最后一口气，我呛出一串气泡、眼前开始发黑——千钧一发之际，甩开追兵折返池边的{name:周凛}无声扎进深水，滚烫有力的手臂从背后猛地揽住我的腰，将我死死拖进池壁阴影死角！',
        },
        {
          sfx: 'bubble',
          who: '林澈',
          role: 'me',
          voice: 'n2_under_4',
          text: '他瞳孔一沉，滚烫宽厚的手掌直接扣住我的后颈，低头狠狠贴上我微张的唇瓣！带着泳池微凉与他惊人热度的空气顺着唇缝渡了过来，我的心跳在耳膜里轰鸣得震耳欲聋，耳根在水下瞬间烧透！',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_under_5_v2',
          text: '趁强光移开半米，他托着我贴着死角瓷砖浮出半张脸喘气，湿热的气音擦过我发烫的耳廓：「撑住了小狗……你真替我拿出来了。U 盘里是原始监控原片，防水袋夹层里早就压了三张塑封监控截帧和我写好的案发时间线备忘——趁现在贴着死角喘口气，你扫一眼、我低声讲给你听，看清再决定帮不帮我。」',
        },
      ],
      onDone: () => openUsbViewer(),
    })
  }

  // ================= MINI-GAME 3: 3-PART FULL-SCREEN FLASHBACK MOVIE THEATER =================
  function openUsbViewer() {
    closeMini()
    sound.tension(0.76)
    const overlay = $('miniOverlay')
    overlay.classList.add('theater-mode')
    overlay.hidden = false
    const seen = new Set()
    let currentIdx = 0

    const clips = [
      {
        tab: '01 · 逼打假拳被拒',
        rec: 'FLASHBACK 01 / 03 · 半年前 · 地下拳馆休息室 · 赛前 20 分钟',
        title: '一 · 拒打假拳',
        tagline: '幕后庄家「老K」甩钱逼周凛第二回合放水认输，被当场推回拒绝',
        video: asset('video/n2-fb1-fix.mp4'),
        poster: asset('nightpool.webp'),
        cctv: false,
        voice: 'n2_usb_1',
        sub: '周凛原本是夜城地下拳场连胜的拳手。半年前重头赛前二十分钟，幕后庄家老K在暗网重注压他输，甩出厚厚现金逼他在第二回合假装倒地放水——周凛冷脸推回钞票、勒紧缠手绷带，断了老K几百万的地下黑盘财路。',
      },
      {
        tab: '02 · 买通裁判 · 水瓶下药',
        rec: 'CAM-04 · 02:17 · 地下拳馆后台走廊监控原片',
        title: '二 · 买通裁判 · 暗算栽赃',
        tagline: '老K心腹塞现金买通裁判、暗中给对手水瓶下药，赛后再下黑手扣锅给周凛',
        video: asset('video/n2-fb2-frame.mp4'),
        poster: asset('n2-evidence.jpg'),
        cctv: true,
        voice: 'n2_usb_2',
        sub: '看这段后台监控就全明白了！赛前十分钟，老K心腹拿厚信封现金买通当值裁判，另一名黑衣同伙偷偷给周凛对手的水瓶下药；赛后更在无外人的后台通道对对手补下重手致其重伤，再买通证词把「拳台致人重伤」的黑锅全扣到了周凛头上！',
      },
      {
        tab: '03 · 拷盘逃亡 · 冒名藏身 B3',
        rec: 'FLASHBACK 03 / 03 · 半年前流亡 → 7 月 19 日潜入地下三层',
        title: '三 · 拷走铁证 · 借机躲入地下三层',
        tagline: '警方协查、老K 灭口；周凛拷走监控 U 盘流亡半年，7 月 19 日冒名藏身 B3 泳馆',
        video: asset('video/n2-fb3-escape.mp4'),
        poster: asset('n2-end0.jpg'),
        cctv: false,
        voice: 'n2_usb_3',
        sub: '第二天警方发了协查通报；而老K 发现后台监控和赌盘黑账被周凛逃跑前拷进了这枚 U 盘，立刻下令满城灭口。周凛冒雨逃出拳馆、四处躲藏了大半年；直到 7 月 19 日原教练周野离职，他才借机冒名顶替混进冷清的 B3 泳馆，把 U 盘封进水底 7 号检修口——眼看明早泳馆就要停业清场，老K 终于顺着线摸到了这里！',
      },
    ]

    overlay.innerHTML = `
      <div class="fb-theater" id="fbTheater">
        <video class="fb-video" id="fbVideo" playsinline muted preload="auto"></video>
        <div class="fb-fx"></div>
        <div class="fb-top">
          <div class="fb-bars" id="fbBars"></div>
          <div class="fb-meta-row">
            <span class="fb-rec"><i></i><span id="fbRecText"></span></span>
            <button class="mini-btn secondary" id="fbPeekBtn" style="padding:6px 14px;font-size:12.5px;">纯享视频</button>
          </div>
        </div>
        <div class="fb-bottom">
          <div class="fb-banner">
            <strong id="fbTitle"></strong>
            <em id="fbTagline"></em>
          </div>
          <div class="fb-sub">
            <p id="fbSubText"></p>
            <div class="fb-controls">
              <span class="fb-hint" id="fbHint">播放完毕自动衔接下一段，也可随时点击顶部切换重看</span>
              <div class="fb-btns">
                <button class="mini-btn secondary" id="fbReplayBtn" style="padding:9px 14px;font-size:13px;">重播本段</button>
                <button class="mini-btn accent" id="fbNextBtn" style="padding:9px 18px;font-size:13.5px;"></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `

    const theater = $('fbTheater')
    const vid = $('fbVideo')
    const barsEl = $('fbBars')
    const recEl = $('fbRecText')
    const titleEl = $('fbTitle')
    const tagEl = $('fbTagline')
    const subEl = $('fbSubText')
    const nextBtn = $('fbNextBtn')
    const peekBtn = $('fbPeekBtn')
    const replayBtn = $('fbReplayBtn')

    const fills = []
    const segBtns = []
    clips.forEach((c, i) => {
      const b = document.createElement('button')
      b.className = 'fb-seg'
      b.innerHTML = `<span>${c.tab}</span><div class="fb-seg-track"><div class="fb-seg-fill"></div></div>`
      b.onclick = () => {
        sound.play('click')
        playClip(i)
      }
      barsEl.append(b)
      segBtns.push(b)
      fills.push(b.querySelector('.fb-seg-fill'))
    })

    function finishTheater() {
      sound.play('shock')
      sound.stopVoice()
      closeMini()
      startPoolCrisis()
    }

    function playClip(idx) {
      if (miniTimer) {
        clearInterval(miniTimer)
        miniTimer = null
      }
      currentIdx = idx
      seen.add(idx)
      const c = clips[idx]
      theater.classList.toggle('cctv', c.cctv)
      recEl.textContent = c.rec
      titleEl.textContent = c.title
      tagEl.textContent = c.tagline
      subEl.textContent = c.sub
      segBtns.forEach((b, i) => {
        b.classList.toggle('active', i === idx)
        b.classList.toggle('done', i < idx)
        if (i < idx) fills[i].style.width = '100%'
        else if (i > idx) fills[i].style.width = '0%'
      })
      nextBtn.textContent =
        idx < clips.length - 1 ? `下一段：${clips[idx + 1].tab} ›` : '真相大白！进入 25 秒生死抉择 →'
      vid.poster = c.poster
      vid.src = c.video
      vid.muted = true
      vid.loop = false
      vid.currentTime = 0
      vid.play().catch(() => {})
      sound.speak(c.voice)
    }

    vid.ontimeupdate = () => {
      if (!vid.duration || !fills[currentIdx]) return
      const pct = Math.min(100, (vid.currentTime / vid.duration) * 100)
      fills[currentIdx].style.width = pct + '%'
    }
    vid.onended = () => {
      if (currentIdx < clips.length - 1) {
        if (sound.isSpeaking?.()) {
          vid.currentTime = 0
          vid.play().catch(() => {})
          if (!miniTimer) {
            const targetIdx = currentIdx + 1
            miniTimer = setInterval(() => {
              if (!sound.isSpeaking?.()) {
                clearInterval(miniTimer)
                miniTimer = null
                if (!$('miniOverlay').hidden && currentIdx === targetIdx - 1) playClip(targetIdx)
              }
            }, 250)
          }
          return
        }
        playClip(currentIdx + 1)
      } else {
        // Loop last clip gently while waiting for player to click into crisis
        vid.currentTime = 0
        vid.play().catch(() => {})
      }
    }

    replayBtn.onclick = () => {
      sound.play('click')
      playClip(currentIdx)
    }
    nextBtn.onclick = () => {
      sound.play('click')
      if (currentIdx < clips.length - 1) playClip(currentIdx + 1)
      else finishTheater()
    }
    peekBtn.onclick = (e) => {
      e.stopPropagation()
      const hiding = theater.classList.toggle('peek')
      peekBtn.textContent = hiding ? '显示字幕' : '纯享视频'
    }
    theater.onclick = (e) => {
      if (e.target.closest('button')) return
      if (theater.classList.contains('peek')) {
        theater.classList.remove('peek')
        peekBtn.textContent = '纯享视频'
      }
    }

    playClip(0)
  }

  // ================= 25s CRISIS & 3 CINEMA ENDINGS =================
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
        '借着幽蓝水光扫完防水袋里的塑封铁证，我彻底明白了——{name:周凛}从头到尾都是替{who:老K}背黑锅的受害者！水面之上，厚重的皮鞋声已经停在第六道出发台边，雪白的光柱像刀一样切进深水！',
        '> {name:周凛}紧贴着我湿透的后背，沙哑的气音擦过我发烫的耳根：「{me:林澈}，选一个——要么拉紧我，趁光移开潜去尽头检修梯一起冲出去；要么你现在甩开我喊人，把一切推到我头上。」',
        '手电光柱已经切向池壁死角边缘，我们必须在 25 秒内做出决断：',
      ],
      [
        [
          '把双层防水袋死死塞进湿透的衬衫内袋里贴身护好，紧扣住他的手腕一起潜向尽头检修梯逃生！',
          () => {
            stopPoolCrisis()
            finish(1)
          },
        ],
        [
          '趁光柱移开潜回浅水区拉响全馆联动消防警报！逼退打手，把 U 盘铁证亲手交给警方帮他翻案！',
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
          text: '他嘴角磕出一道血丝，却仍冷冽地抬头盯着领头的西装男：「账本 U 盘在我身上，这摄影师只是来报游泳课的学员，放他走！」',
        },
        {
          who: '西装头目',
          role: 'who',
          voice: 'n2_e0_3',
          text: '西装男缓缓踱步过来，强光直直打在我发白的脸上：「普通学员？刚从前台刷卡记录查到拿着 0719 老卡连来四晚、今晚又替你从 7 号口摸出防水袋的，不正是这位小摄影师吗？老K 说了，B3 今晚见了光的人，一个都别留活口。」',
          choices: [
            {
              label: '咬牙死死盯着他：「我已经把证据照片同步到云端了！」',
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
              label: '伸手攥住周凛滴水的衣角：「对不起，是我没躲好连累了你……」',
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
          text: '我把双层防水袋死死塞进湿透的衬衫内袋里贴身护好，反手紧扣住{name:周凛}滚烫宽厚的手腕，冲他用力点了下头！',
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
          video: 'video/n2-v4-end1.mp4',
          fx: '',
          tension: 0.32,
          scene: '02:48 · 昏暗瓷砖暗角',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_1b',
          text: '脚步声彻底远去。潮湿的蓝青瓷砖墙角只亮着一盏微弱的暖黄应急灯。我背靠冰凉墙面大口喘息，湿透的白衬衫紧贴着锁骨——下一秒，浑身滴水的{name:周凛}迈步逼近，紧绷的小臂「啪」地撑在我耳侧瓷砖上，把我彻底圈进了滚烫的阴影里。',
          interact: {
            label: '🪢 屏息抬头，伸手碰上他胸前那只滚烫的红绳金属哨',
            sfx: 'heartbeat',
          },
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
              label: '抬头认真望着他：「U 盘里的后台监控足够洗清你的冤屈了，以后别再躲在地下三层了。」',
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
          cam: 'zoom-out',
          sfx: 'unlock',
          tension: 0.04,
          scene: '06:10 · 混出 B3 岗亭',
          who: '林澈',
          role: 'me',
          voice: 'n2_e1_3d',
          text: '我们在暗廊熬到凌晨五点半，趁物业清场车队进场把 U 盘铁证副本匿名发给经侦专案线，他换上卫衣压低鸭舌帽扛起相机包，像夜拍搭档一样揽着我混出了 B3 岗亭。',
        },
        {
          cam: 'closeup',
          keepVoice: true,
          scene: '06:14 · 街口热豆浆',
          who: '林澈',
          role: 'me',
          insert: {
            img: 'whistle.webp',
            tag: '清晨街口 · 蓝金晨光',
            title: '两杯热豆浆与红绳金属哨',
            body: '蒸笼白雾缭绕，他把滚烫的豆浆推到我手边，趁热雾遮挡，隔着木桌轻轻勾住我的小指。',
          },
          text: '天边透出蓝金晨光，街口早点铺刚掀开蒸笼。他把滚烫的豆浆推到我手边，隔着热雾轻轻勾住我的小指。',
        },
        {
          who: '周凛',
          role: 'name',
          voice: 'n2_e1_4',
          text: '「记好了，林摄影师——以后约会，叫我{name:周凛}。顺便提醒你，{who:老K}在夜城的暗线不止 704 和 B3 泳馆，接下来别一个人往地下车库那种地方钻。至于这四节私教课的尾款……你打算拿几顿早饭抵？」',
        },
      ],
    },
    {
      title: '天亮前上岸',
      subtitle: '刺耳的消防警报救了所有人，也把未说完的话留给了天亮后的街口。',
      steps: [
        {
          bg: 'underwater.webp',
          cam: 'zoom-in',
          fx: 'dark',
          sfx: 'swim',
          tension: 0.9,
          scene: '02:33 · 反手破局',
          who: '林澈',
          role: 'me',
          voice: 'n2_e2_0',
          text: '我没打算拿两个人的命去赌漆黑的逃生暗廊——手里攥着这枚铁证 U 盘，只要惊动警方，他们就动不了我们！趁岸上手电光柱刚扫开半秒，我猛地蹬开池壁，顺着水底暗影潜向浅水区扶梯，翻身上岸扑向墙边的全馆联动消防警报！',
          interact: {
            label: '🚨 一锤砸碎全馆联动消防报警玻璃！',
            sfx: 'shock',
            shake: true,
          },
        },
        {
          bg: 'n2-end3-alarm.jpg',
          video: 'video/n2-v5-alarm.mp4',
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
          text: '闪烁的红光与水雾里，湿透的{name:周凛}从深水区翻身上岸。他不仅没怪罪我，反而几步冲过来，替我按紧了掌心里那枚装着{who:老K}黑拳账本与后台暗算监控的加密 U 盘，又摘下自己脖子上的红绳金属哨，一起塞进了我手里。',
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
          text: '警车两分钟后接管了地下三层。那枚 U 盘里的后台监控与赔率铁证让带队刑警如获至宝——警官明确告诉我，既然黑拳做局暗算属实，这份原片足以洗清{name:周凛}的冤屈。',
          choices: [
            {
              label: '「警官，从五周前的 704 到今晚的 B3 泳馆，老K 团伙背后还牵扯多大？」',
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
          cam: 'closeup',
          who: '陌生短信',
          role: 'doc',
          voice: 'n2_e2_note',
          insert: {
            img: 'whistle.webp',
            tag: '清晨街口 · 陌生号码来信',
            title: '红绳金属哨 · 赎回约定',
            body: '豆浆趁热喝。哨子先放你那儿保管——等我洗干净身上这笔账，拿真名来找你赎回来。　—— 周凛',
          },
          text: '豆浆趁热喝。哨子先放你那儿保管——等我洗干净身上这笔账，拿真名来找你赎回来。　—— {name:周凛}',
        },
      ],
    },
  ]

  function finish(index) {
    stopPoolCrisis()
    closeMini()
    clearDiveControls()
    changeDepth(false)
    record('ending2' + index)
    const data = endingScripts[index]
    const hasN1 = found('key') || found('card') || found('oldphone')
    const steps = data.steps.map((s) =>
      s.choices
        ? {
            ...s,
            choices: s.choices.map((c) => {
              if (index === 2 && !hasN1 && c.label.includes('五周前的 704')) {
                return {
                  ...c,
                  label: '「警官，这个老K 团伙在地下拳场和 B3 泳馆背后还牵扯多大？」',
                }
              }
              return c
            }),
          }
        : s,
    )
    playCinema({
      portrait: 'zhou.webp',
      tag: '第二夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三',
      title: data.title,
      subtitle: data.subtitle,
      steps,
      actions: [
        [
          '回到 25 秒水下抉择',
          () => {
            changeDepth(true)
            startPoolCrisis()
          },
          true,
        ],
        ['重看半年前栽赃案三段回忆短片', () => openUsbViewer()],
        [
          '重玩硬核躲手电潜行',
          () => {
            goggles = false
            dive()
          },
        ],
        ['重玩第一幕换气节奏课', () => openBreathLesson()],
        ['前往第三夜 · 请勿同时回头', next],
        ['返回封面', home],
      ],
    })
  }

  function notes() {
    const hasN1 = found('key') || found('card') || found('oldphone')
    const lines = [
      hasN1
        ? '我是{me:林澈}，距 704 暴雨夜已过五周。为接水下广告单，我拿 0719 老卡来 B3 泳馆报了四晚私教闭气课。'
        : '我是{me:林澈}，自由摄影师。为接水下广告单，我拿抽屉里的 0719 老卡来 B3 泳馆报了四晚私教闭气课。',
    ]
    if (breathTier === 2) lines.push('【技能已掌握】水中换气训练完美达标，深水闭气上限 19 秒。')
    else if (breathTier === 1) lines.push('【技能已掌握】水中换气训练合格，深水闭气上限 16.5 秒。')
    if (read) lines.push('值班公示栏里原教练周野被红笔划掉，物业通知写明他已于 {code:7 月 19 日} 离职，明晨 06:00 清场。')
    if (seenChair)
      lines.push(
        '救生椅夹缝藏着真周野的旧工牌（圆脸中年大叔，{code:7 月 19 日}离职）——教我游泳的帅哥是冒名顶替的。',
      )
    if (unlocked)
      lines.push(
        '0719 储物柜藏着半年前干涸发褐的旧拳击缠手绷带、前拳手「{name:周凛}」旧名片，以及指向池底 {code:7 号检修口} 的泳道图。',
      )
    if (seenClock) lines.push('北墙电子钟卡死在 {code:02:17}，检修条写明凌晨主灯自动切断、明晨六点停业清场。')
    if (goggles) lines.push('水底中段黑泳镜绑着尼龙绳，斜直指向深水右角的 7 号检修盖。')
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
      closeMini()
      clearDiveControls()
      stopCinema?.()
      document.body.classList.remove('diving')
      sound.environment('pool')
      sound.stopVoice()
      $('surface').onclick = $('notes').onclick = null
    },
  }
}
