// Module 3 (Upgraded): Ace-Attorney Style Peephole Cross-Examination + Press Reactions + Elevator 1F->7F Pressure
// - 4 natural phrases per round with VARIED lie positions (index 1, index 2, index 1 — never predictable!)
// - Clicking a non-lie phrase PRESSES Xu Chuan, showing a sharp dialogue slip-up that helps deduce the real lie!
// - Elevator indicator climbs 2F -> 4F -> 6F per round (and jumps on wrong evidence slams), dinging at 7F on Round 3 breakthrough!

export function runPeepholeDuel({
  overlay,
  sound,
  roundIndex = 0,
  patience = 3,
  evidence = [],
  onRoundWin,
  onWrongSlam,
  onFail,
  onRetreat,
}) {
  overlay.classList.add('theater-mode')
  overlay.hidden = false

  const rounds = [
    {
      badge: '猫眼交锋 · 1 / 3 · 撕破「陌生网友」伪装',
      floor: 2,
      voice: 'n1_lie_1',
      rebVoice: 'n1_reb_1',
      segments: [
        {
          text: '「我真就住对面那栋楼，昨晚在大堂顺手帮完忙，才在附近的人里找你聊的。',
          lie: false,
          press: '你追问：“对面楼隔着四条主干道！”——许川轻笑含糊：“我视力好啊，这也要查？”（破绽不在距离，盯紧他说没上过 704 的那句！）',
        },
        {
          text: '咱俩昨天才在一楼大堂初遇，我以前压根没上过七楼，更没进过 704。',
          lie: true,
        },
        {
          text: '雨下太大在楼下冻得要命，看七楼亮着灯才厚着脸皮上来。',
          lie: false,
          press: '你冷笑：“你是刚上来的还是早就在走廊？”——他眸光一闪：“刚出电梯，伞还滴水呢。”（先戳穿他装没来过 704！）',
        },
        {
          text: '借条毛巾擦擦水行不行，真不是坏人。」',
          lie: false,
          press: '你沉声：“少装可怜！”——他挑眉：“不信的话，你拿出我撒谎的证据呀。”（找他最死鸭子嘴硬的那句！）',
        },
      ],
      valid: ['photo'],
      needHint: '缺少关键物证！先退回房间检查「书桌相框」并拆开背板拿到退租押金条。',
      rebuttal:
        '「没进过 704？！你的背影原图和 704 窗景、暗角旧书 100% 重合，相框背板里还压着你的 704 退租押金条！」',
      reaction: '猫眼里，许川唇角的温柔笑意骤然僵死半秒。幽绿走廊灯映出他陡然沉下来的眼神。',
    },
    {
      badge: '猫眼交锋 · 2 / 3 · 戳穿「正经约会」借口',
      floor: 4,
      voice: 'n1_lie_2',
      rebVoice: 'n1_reb_2',
      segments: [
        {
          text: '「行吧，摄影师眼神真毒——上个月 704 确实是我租的。',
          lie: false,
          press: '你追问：“为什么一直瞒着我是前租客？”——他叹气：“一上来就自报前租客，还不把你这只警惕的小狗吓跑？”',
        },
        {
          text: '7 月 19 号急着搬走才提前退了租，仓促间落了点旧书和杂物。',
          lie: false,
          press: '你盯紧他：“走得那么急，为什么连相框背板都没清？”——他微顿：“手忙脚乱，哪顾得上背板里夹了什么小票。”（提示！）',
        },
        {
          text: '退租交完钥匙我就彻底断干净了，这两天请你喝咖啡、拍贴机，纯粹是心动想正经约会。',
          lie: true,
        },
        {
          text: '早知道你这么机灵，我刚才在咖啡馆直接坦白好了。」',
          lie: false,
          press: '你冷笑：“坦白你打算怎么进门？”——他神色微紧，刻意避开了关于门锁的话题。',
        },
      ],
      valid: ['keyReceipt'],
      needHint: '去「书桌相框」背板取出五金店配钥匙小票，就能一击拆穿他！',
      rebuttal:
        '「彻底断干净？！退租当天 17:40 你就在五金店私配了 704 旧钥匙！昨天在大堂捡到我换的新锁牌发现旧钥匙废了，才一步步约我、今晚急着哄开门！」',
      reaction: '许川彻底收起约会时的轻佻伪装。他抵着门框低呼一口气，望进猫眼的目光锋利得像换了个人。',
    },
    {
      badge: '猫眼交锋 · 终极回合 · 逼出「夺命铁证」真相',
      floor: 6,
      voice: 'n1_lie_3',
      rebVoice: 'n1_reb_3',
      segments: [
        {
          text: '「……嘴真利，小狗还会咬人。好，我承认私配了钥匙、发现换锁才出此下策。',
          lie: false,
          press: '你逼问：“所以你压根不是冲着约会来的！”——他低笑压近猫眼：“一开始确实不是。现在嘛……另说。”',
        },
        {
          text: '衣柜里那台碎屏旧机只是普通工作资料，递给我，我拿了就走。',
          lie: true,
        },
        {
          text: '真没想把你牵扯进来，谁知道你刚搬来第一天就把门锁全换了。',
          lie: false,
          press: '你追问：“牵扯进什么？！到底是谁在追着你跑？！”——他眼神陡然一暗，不肯正面回答。',
        },
        {
          text: '别拖了阿澈，雨越下越大，把手机递出来对咱俩都安全。」',
          lie: false,
          press: '你攥紧手机：“你急着要在 02:30 前拿到它——那里面根本不是普通工作资料！”',
        },
      ],
      valid: ['tapeFrame', 'phone'],
      needHint: '',
      rebuttal:
        '「普通工作资料？！老K 刚发三条催命短信说 02:30 上 704 抢账本录像！草稿箱里还压着给 9021 专线的举报名单——你到底惹了什么狠角色？！」',
      goldenRebuttal:
        '「普通工作资料？！我连你偷拍老K 推现钞签黑账、保镖惊觉逼近的双帧铁证都定格拍下来了！老K 02:30 就要上楼抢货——你到底在查什么命案？！」',
      reaction:
        '隔着猫眼，许川瞳孔猛地一缩！就在这一秒——走廊尽头电梯「叮」地停在 7F！至少三个人急促的脚步声正冲着 704 狂奔而来！',
    },
  ]

  let rIdx = roundIndex
  let hp = patience
  let lockedLie = false
  let bonusFloor = 0

  function renderRound(feedback = '', isBad = false) {
    const r = rounds[rIdx]
    const hasValid = evidence.some((e) => r.valid.includes(e.id))
    const floor = Math.min(7, r.floor + bonusFloor)
    lockedLie = false

    overlay.innerHTML = `
      <div class="pd-stage" id="pdStage">
        <img class="pd-bg" src="/n1-peephole.jpg" alt="猫眼门外许川" />
        <div class="pd-vignette r-${rIdx}"></div>
        <div class="pd-stamp" id="pdStamp">证词击破！</div>

        <header class="pd-top">
          <span class="pd-badge">${r.badge}</span>
          <div class="pd-top-right">
            <span class="pd-elev ${floor >= 6 ? 'hot' : ''}" id="pdElev">🛗 楼道电梯 <b>${floor}F</b> / 7F</span>
            <div class="pd-pips" title="许川剩余耐性">
              <span>许川耐性</span>
              ${[0, 1, 2].map((i) => `<i class="${i >= hp ? 'lost' : ''}"></i>`).join('')}
            </div>
          </div>
        </header>

        <div class="pd-main">
          <div class="pd-testimony">
            <div class="pd-step-pill" id="pdStepPill">第一步 · 点击证词【锁定谎言】或点其他句【追问套话】</div>
            <div class="pd-who">许川（猫眼外）</div>
            <div class="pd-phrases" id="pdPhrases">
              ${r.segments
                .map(
                  (s, i) =>
                    `<button type="button" class="pd-phrase" data-i="${i}">${s.text}</button>`,
                )
                .join('')}
            </div>
            <div class="pd-feedback ${isBad ? 'bad' : ''}" id="pdFeed">
              ${
                feedback ||
                (!hasValid && r.needHint
                  ? '⚠ ' + r.needHint
                  : '点中真正撒谎的那一句即可标红锁定；点其他句子可【追问套话】试探破绽！')
              }
            </div>
          </div>

          <div class="pd-deck locked" id="pdDeck">
            <div class="pd-deck-head">
              <span id="pdDeckTitle">🔒 先在上方证词里揪出他撒谎的那一句，解锁底部打脸牌组</span>
              ${
                !hasValid || rIdx === 0
                  ? '<button type="button" class="mini-btn secondary" id="pdRetreatBtn" style="padding:5px 12px;font-size:12px;">先稳住他，退回房间补搜物证</button>'
                  : ''
              }
            </div>
            <div class="pd-cards" id="pdCards">
              ${evidence
                .map(
                  (ev) => `
                <button type="button" class="pd-card ${ev.golden ? 'golden' : ''}" data-id="${ev.id}">
                  <img src="${ev.thumb}" alt="" />
                  <div class="pd-card-meta">
                    <em>${ev.tag}</em>
                    <strong>${ev.title}</strong>
                  </div>
                </button>`,
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `

    const stage = overlay.querySelector('#pdStage')
    const phrases = Array.from(overlay.querySelectorAll('.pd-phrase'))
    const deck = overlay.querySelector('#pdDeck')
    const deckTitle = overlay.querySelector('#pdDeckTitle')
    const stepPill = overlay.querySelector('#pdStepPill')
    const feed = overlay.querySelector('#pdFeed')
    const stamp = overlay.querySelector('#pdStamp')
    const elevEl = overlay.querySelector('#pdElev')

    if (!feedback && r.voice) sound.speak(r.voice)

    phrases.forEach((btn) => {
      btn.onclick = () => {
        if (lockedLie) return
        const seg = r.segments[Number(btn.dataset.i)]
        if (seg.lie) {
          lockedLie = true
          sound.play('unlock')
          btn.classList.add('locked-lie')
          phrases.forEach((b) => {
            if (b !== btn) b.classList.add('dim')
          })
          stepPill.textContent = '第二步 · 谎言已标红锁定！从下方拍出打脸证物卡牌！'
          stepPill.classList.add('step2')
          deck.classList.remove('locked')
          deckTitle.textContent = '⚡ 选择下方实体证物卡牌，直接拍碎他的谎言！'
          feed.className = 'pd-feedback ok'
          feed.textContent = '⚡ 揪住谎言破绽！现在点击下方最直接打脸这句话的证物卡牌！'
        } else {
          sound.play('click')
          btn.classList.add('pressed')
          feed.className = 'pd-feedback press'
          feed.textContent = '💬 【追问套话】' + (seg.press || '这句只是铺垫，再盯紧他明显撒谎的那一句！')
        }
      }
    })

    overlay.querySelectorAll('.pd-card').forEach((card) => {
      card.onclick = () => {
        if (!lockedLie) {
          sound.play('click')
          feed.className = 'pd-feedback bad'
          feed.textContent = '请先在上方证词里点中他撒谎的那一句，再拍出证物卡！'
          return
        }
        const id = card.dataset.id
        if (r.valid.includes(id)) {
          const usedGolden = id === 'tapeFrame'
          sound.play('shock')
          sound.speak(r.rebVoice)
          stage.classList.add('slam')
          stamp.textContent = usedGolden ? '王牌绝杀！' : '证词击破！'
          stamp.classList.add('show')
          if (rIdx === 2 && elevEl) {
            elevEl.classList.add('hot')
            elevEl.innerHTML = '🚨 楼道电梯 <b>7F 抵达！</b>'
          }
          deck.innerHTML = `
            <div class="pd-win-box">
              <div class="pd-win-line">${usedGolden && r.goldenRebuttal ? r.goldenRebuttal : r.rebuttal}</div>
              <p class="pd-win-react">${r.reaction}</p>
              <div class="mini-actions" style="justify-content:flex-end;">
                <button type="button" class="mini-btn accent" id="pdNextRoundBtn">
                  ${rIdx < 2 ? '趁胜追击，进入下一回合 ›' : '电梯叮响在 7 楼！进入 25 秒生死抉择 →'}
                </button>
              </div>
            </div>
          `
          overlay.querySelector('#pdNextRoundBtn').onclick = () => {
            sound.play('click')
            if (rIdx < 2) {
              rIdx++
              renderRound()
            } else {
              onRoundWin?.({ usedGolden, remainingPatience: hp })
            }
          }
        } else {
          hp--
          bonusFloor++
          sound.play('shock')
          onWrongSlam?.(hp)
          if (hp <= 0) {
            onFail?.()
            return
          }
          renderRound(
            `这张证物没打中这句谎话！楼道电梯又往上升了一层，许川警觉飙升（剩余耐性 ${hp}/3）`,
            true,
          )
        }
      }
    })

    const retreatBtn = overlay.querySelector('#pdRetreatBtn')
    if (retreatBtn) {
      retreatBtn.onclick = () => {
        sound.play('click')
        sound.stopVoice()
        onRetreat?.(rIdx, hp)
      }
    }
  }

  renderRound()
  return () => {}
}
