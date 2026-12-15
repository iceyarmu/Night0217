// Tactile Cat-and-Mouse #4: "放狼入室 · 客厅心理博弈" (Act 4 Branch A — Let Xu Chuan Inside!)
// NOT an Ace Attorney reading quiz! High-tension physical/psychological 3-beat chess match
// with live Chemistry (心跳张力) & Guard (警觉戒备) gauges and instant CG reactions.

export function runRoomDuel({ overlay, sound, heartStart = 3, hasOldPhone = true, onComplete }) {
  let heart = Math.min(8, Math.max(2, heartStart))
  let guard = 5
  let round = 0
  let showedReaction = false
  let done = false

  const ROUNDS = [
    {
      tag: '第一回合 · 玄关试探',
      cg: '/n1-ep-door.jpg',
      who: '许川',
      setup:
        '门一开，暴雨气息混着他身上的冷杉味涌进屋里。他甩了甩湿发，看似随意地扫过昏暗的卧室深处——目光在衣柜方向停了半秒，转头又笑得像刚才拍贴机里那样无害：「雨太大了……林摄影师，不介意我借条干毛巾？」',
      moves: [
        {
          icon: '🧻',
          title: '拿白毛巾凑近，亲手替他擦锁骨上的雨水',
          sub: '贴近他呼吸半寸，盯着他瞳孔试探他心不心虚',
          dHeart: +3,
          dGuard: -2,
          cg: '/n1-towel-wrist.jpg',
          sfx: 'heartbeat',
          reactWho: '许川',
          react:
            '指尖擦过那根冰凉细银链的一瞬，他喉结明显滚动了一下，呼吸漏了半拍。下一秒，一只滚烫的大手忽然扣住你手腕：「……林澈，大半夜离一个湿透的男人这么近，不怕出事？」',
          os: '他心跳比我还快——虽然心里藏着鬼，但刚才那一秒的失神绝不是演的！',
        },
        {
          icon: '🚪',
          title: '顺手往卧室门前一靠，彻底挡住通往衣柜的路',
          sub: '笑着递毛巾，看这只老狐狸怎么编下一步借口',
          dHeart: +1,
          dGuard: -1,
          cg: '/n1-ep-door.jpg',
          sfx: 'click',
          reactWho: '许川',
          react:
            '他接过毛巾擦着发梢，眼里闪过一丝极快的错愕，随即勾起半边唇角：「这么防着我？放心，我就坐沙发暖暖身，绝不乱翻你的暗房。」',
          os: '他果然一直在瞄衣柜方向！但我堵死了过道，他开始急了。',
        },
        {
          icon: '🎞️',
          title: '把拍贴机第 3 张和五金店配锁小票并排推到茶几正中',
          sub: '直球亮牌：「风衣内袋里亮屏的手机，和 704 配锁小票，眼熟吗？」',
          dHeart: +1,
          dGuard: -3,
          cg: '/n1-peephole.jpg',
          sfx: 'shock',
          reactWho: '许川',
          react:
            '房间空气骤然结冰。他盯着桌上的拍贴机抓拍和配锁小票沉默了两秒，所有伪装的轻松一瞬间褪得干干净净，抬眼看你时眼神锐利又危险：「……摄影师的眼睛，果然毒得要命。」',
          os: '一击卸掉他的面具！现在主动权完全在我手里！',
        },
      ],
    },
    {
      tag: '第二回合 · 亮出底牌',
      cg: '/n1-towel-wrist.jpg',
      who: '许川',
      setup:
        '窗外一道惨白闪电劈过！楼道深处隐约传来电梯启动的闷响。许川脸色微变，下意识迈出半步想绕过你去拿衣柜里的东西——「林澈，听我说，这屋里留了样我必须带走的东西，现在不走就来不及了——」',
      moves: [
        {
          icon: '📱',
          title: '从身后慢慢掏出那部碎屏旧手机，在指尖轻轻一晃',
          sub: '「你找的是 XC-704 吧？里面的录像，我已经看完了。」',
          dHeart: +2,
          dGuard: -3,
          cg: '/n1-end1.jpg',
          sfx: 'shock',
          reactWho: '许川',
          react:
            '他脚步猛地钉死在原地！看清你手里亮着屏的碎屏机，他先是一僵，随即竟低哑地笑出了声，大步逼近把你困在门后半寸之间：「你早翻出来看完了……知道老K在追我，不但没报警，还敢放我进门？」',
          os: '他的戒备彻底崩了——眼底翻涌的不是算计，而是彻底被你看穿后的滚烫惊动！',
        },
        {
          icon: '⛓️',
          title: '反手攥住他风衣领口，把他往门后死角一拽',
          sub: '「老K的人 02:30 到，对吧？想拿手机，先说真话！」',
          dHeart: +3,
          dGuard: -2,
          cg: '/n1-end1.jpg',
          sfx: 'heartbeat',
          reactWho: '许川',
          react:
            '他顺着你的力道抵住墙面，鼻尖几乎撞上你的额角，热气全扑在耳骨上：「……好狠的小狗。没错，里面是老K洗钱黑账，我原本只想悄悄拿回手机不连累你——谁知道昨天帮人搬个箱子，反倒把自己赔进去了。」',
          os: '这句真话砸得我耳根发烫——就在这一瞬，走廊尽头炸响杂乱的脚步声！',
        },
      ],
    },
  ]

  overlay.hidden = false
  overlay.className = 'mg-overlay mg-duel'
  overlay.innerHTML = `
    <div class="mg-shell rd-shell">
      <header class="mg-head rd-head">
        <div>
          <span class="mg-eyebrow">放狼入室 · 客厅近身心理博弈</span>
          <h3 id="rdTag">第一回合 · 玄关试探</h3>
        </div>
        <div class="rd-meters">
          <div class="rd-m heart"><span>♥ 心动张力</span><div class="rd-bar"><i id="rdHeartBar"></i></div><strong id="rdHeartNum"></strong></div>
          <div class="rd-m guard"><span>🛡 许川伪装</span><div class="rd-bar"><i id="rdGuardBar"></i></div><strong id="rdGuardNum"></strong></div>
        </div>
      </header>

      <div class="rd-stage">
        <img id="rdCg" src="/n1-ep-door.jpg" alt="704 客厅对峙" />
        <div class="rd-vignette"></div>
        <div class="rd-dialog">
          <span class="rd-who" id="rdWho">许川</span>
          <p id="rdLine"></p>
          <div class="rd-os" id="rdOs" hidden></div>
        </div>
      </div>

      <div class="rd-actions" id="rdActions"></div>
    </div>
  `

  const tagEl = overlay.querySelector('#rdTag')
  const cgEl = overlay.querySelector('#rdCg')
  const whoEl = overlay.querySelector('#rdWho')
  const lineEl = overlay.querySelector('#rdLine')
  const osEl = overlay.querySelector('#rdOs')
  const actionsEl = overlay.querySelector('#rdActions')
  const heartBar = overlay.querySelector('#rdHeartBar')
  const guardBar = overlay.querySelector('#rdGuardBar')
  const heartNum = overlay.querySelector('#rdHeartNum')
  const guardNum = overlay.querySelector('#rdGuardNum')

  function syncMeters() {
    heart = Math.max(0, Math.min(10, heart))
    guard = Math.max(0, Math.min(6, guard))
    heartBar.style.width = (heart / 10) * 100 + '%'
    guardBar.style.width = (guard / 6) * 100 + '%'
    heartNum.textContent = `${heart}/10`
    guardNum.textContent = guard <= 0 ? '已卸防' : `${guard}/6`
  }

  function renderRound() {
    const r = ROUNDS[round]
    showedReaction = false
    tagEl.textContent = r.tag
    cgEl.src = r.cg
    whoEl.textContent = r.who
    lineEl.textContent = r.setup
    osEl.hidden = true
    syncMeters()

    actionsEl.replaceChildren()
    for (const m of r.moves) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'rd-move-btn'
      btn.innerHTML = `<span class="rd-ic">${m.icon}</span><div><strong>${m.title}</strong><em>${m.sub}</em></div>`
      btn.onclick = () => pickMove(m)
      actionsEl.append(btn)
    }
  }

  function pickMove(m) {
    if (showedReaction || done) return
    showedReaction = true
    heart += m.dHeart
    guard += m.dGuard
    syncMeters()
    sound?.play?.(m.sfx || 'heartbeat')
    cgEl.src = m.cg
    whoEl.textContent = m.reactWho
    lineEl.textContent = m.react
    osEl.textContent = '林澈 · 内心：' + m.os
    osEl.hidden = false

    actionsEl.replaceChildren()
    const nextBtn = document.createElement('button')
    nextBtn.type = 'button'
    nextBtn.className = 'mg-cta ready rd-next-btn'
    const isLast = round >= ROUNDS.length - 1
    nextBtn.textContent = isLast
      ? '⚡ 砰！楼道突然冲进脚步声——立刻关灯躲进门后！（16 秒双人屏息）'
      : '趁他情绪松动，继续逼近下一步 →'
    nextBtn.onclick = () => {
      sound?.play?.('click')
      if (isLast) {
        done = true
        cleanup()
        onComplete?.({ heart, guard, hasOldPhone })
      } else {
        round++
        renderRound()
      }
    }
    actionsEl.append(nextBtn)
  }

  renderRound()

  function cleanup() {
    overlay.hidden = true
    overlay.replaceChildren()
  }

  return cleanup
}
