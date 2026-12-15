// Tactile Toy #3: Luigi's Mansion + Hogwarts Revelio Flashlight Room Sweep (Act 3)
// Move your real-time flashlight cone across dark Room 704, fire Bluetooth/Revelio sonar pings,
// discover glinting physical clues, and pull open the vibrating wardrobe to grab XC-704!

export function runRoomSweep({
  overlay,
  sound,
  onClue,
  onFindPhone,
  spots = {
    door: { x: 10, y: 54 },
    window: { x: 37, y: 45 },
    desk: { x: 58, y: 61 },
    closet: { x: 82.5, y: 51 },
  },
}) {
  const PROPS = [
    {
      id: 'door',
      x: spots.door.x,
      y: spots.door.y,
      icon: '🔑',
      badge: '新锁划痕与滴水黑伞',
      title: '入户门 · 新黄铜锁芯',
      img: '/n1-locksmith.jpg',
      summary: '锁孔边缘多出几道崭新的金属刮痕！刚才他拿着口袋里那把 704 旧钥匙试撬过，却被我昨天刚换的新锁挡死在门外。',
      clueKey: 'doorScratched',
    },
    {
      id: 'window',
      x: spots.window.x,
      y: spots.window.y,
      icon: '✋',
      badge: '玻璃内侧大掌印',
      title: '落地窗 · 暴雨起雾玻璃',
      img: '/night.webp',
      summary: '水雾里浮现出一只比我大一圈的手印——油渍留在玻璃屋里这一面！他以前就站在这个窗前拍下了那张背影照。',
      clueKey: 'windowChecked',
    },
    {
      id: 'desk',
      x: spots.desk.x,
      y: spots.desk.y,
      icon: '🧾',
      badge: '相框暗格与 0719 钥匙',
      title: '书桌相框背板 · 前租客遗物',
      img: '/key.webp',
      summary: '掀开相框背板掉出【7月19日配锁小票 + 704 紧急退租单】，底下纸箱还压着一把 B3 泳馆【0719】红牌黄铜钥匙——704 与 0719 的末两位，刚好组成密码线索！',
      clueKey: 'deskChecked',
    },
    {
      id: 'closet',
      x: spots.closet.x,
      y: spots.closet.y,
      icon: '📶',
      badge: '拉开震动的衣柜门！',
      title: '胡桃木衣柜 · 蓝牙信号 99%',
      isCloset: true,
    },
  ]

  let lx = 50
  let ly = 52
  let sonarActive = false
  let lastPingAt = 0
  let activeCard = null
  const found = new Set()
  let lightningTimer = null
  let sonarTimer = null

  overlay.hidden = false
  overlay.className = 'mg-overlay mg-sweep'
  overlay.innerHTML = `
    <div class="mg-shell sw-shell">
      <header class="mg-head sw-head">
        <div>
          <span class="mg-eyebrow">凌晨 02:20 · 跳闸停电 · 704 摸黑搜查</span>
          <h3>移动手电筒照亮房间，循着蓝牙脉冲找出藏在屋里的震动源</h3>
        </div>
        <div class="sw-radar" id="swRadar">
          <div class="sw-radar-row">
            <span>📶 XC-704 蓝牙信号</span>
            <strong id="swPct">34%</strong>
          </div>
          <div class="sw-radar-track"><i id="swBar"></i></div>
        </div>
      </header>

      <div class="sw-stage" id="swStage">
        <img class="sw-room" src="/n1-room-dark.jpg" alt="停电的 704 卧室全景" draggable="false" />
        <div class="sw-darkness" id="swDarkness" aria-hidden="true"></div>
        <div class="sw-lightning" id="swLightning" aria-hidden="true"></div>
        <div class="sw-sonar" id="swSonar" aria-hidden="true"></div>
        <div class="sw-closet-ripples" id="swRipples" style="left:${spots.closet.x}%;top:${spots.closet.y}%" aria-hidden="true">
          <i></i><i></i>
        </div>

        <div class="sw-hotspots" id="swHotspots"></div>

        <div class="sw-pop" id="swPop" hidden>
          <img id="swPopImg" src="" alt="" />
          <div class="sw-pop-body">
            <span id="swPopTitle"></span>
            <p id="swPopText"></p>
          </div>
          <button type="button" class="sw-pop-close" id="swPopClose">收下线索 ✓</button>
        </div>
      </div>

      <footer class="mg-foot sw-foot">
        <span class="mg-hint" id="swHint">移动鼠标/手指扫动手电光柱 · 已查证物 <b id="swCount">0 / 3</b>（也可随时拉开最右侧震动的衣柜）</span>
        <button type="button" class="sw-sonar-btn" id="swSonarBtn">⚡ 发射蓝牙脉冲扫描 [Space]</button>
      </footer>
    </div>
  `

  const stageEl = overlay.querySelector('#swStage')
  const darkEl = overlay.querySelector('#swDarkness')
  const lightEl = overlay.querySelector('#swLightning')
  const sonarEl = overlay.querySelector('#swSonar')
  const ripplesEl = overlay.querySelector('#swRipples')
  const hotspotsEl = overlay.querySelector('#swHotspots')
  const pctEl = overlay.querySelector('#swPct')
  const barEl = overlay.querySelector('#swBar')
  const radarEl = overlay.querySelector('#swRadar')
  const countEl = overlay.querySelector('#swCount')
  const hintEl = overlay.querySelector('#swHint')
  const sonarBtn = overlay.querySelector('#swSonarBtn')
  const popEl = overlay.querySelector('#swPop')
  const popImg = overlay.querySelector('#swPopImg')
  const popTitle = overlay.querySelector('#swPopTitle')
  const popText = overlay.querySelector('#swPopText')
  const popClose = overlay.querySelector('#swPopClose')

  // Render interactive props right inside the painted room
  for (const p of PROPS) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'sw-spot' + (p.isCloset ? ' is-closet' : '')
    btn.dataset.pid = p.id
    btn.style.left = p.x + '%'
    btn.style.top = p.y + '%'
    btn.innerHTML = `<span class="sw-dot">${p.icon}</span><em>${p.badge}</em>`
    btn.onclick = (e) => {
      e.stopPropagation()
      if (p.isCloset) {
        sound?.play?.('cabinet')
        const snapshot = {
          doorScratched: found.has('door'),
          windowChecked: found.has('window'),
          deskChecked: found.has('desk'),
          totalFound: found.size,
        }
        cleanup()
        onFindPhone?.(snapshot)
        return
      }
      openCard(p, btn)
    }
    hotspotsEl.append(btn)
  }

  function openCard(p, btn) {
    activeCard = p.id
    if (!found.has(p.id)) {
      found.add(p.id)
      btn.classList.add('found')
      sound?.play?.('shock')
      onClue?.(p.clueKey)
    } else {
      sound?.play?.('click')
    }
    countEl.textContent = `${found.size} / 3`
    popImg.src = p.img
    popTitle.textContent = p.title
    popText.textContent = p.summary
    popEl.hidden = false
    if (found.size >= 2) {
      hintEl.innerHTML = `线索已齐（<b>${found.size} / 3</b>）！快把手电扫向最右侧发蓝光的衣柜，拉开它取出碎屏手机！`
    }
  }

  function closeCard() {
    activeCard = null
    popEl.hidden = true
    sound?.play?.('click')
  }

  function triggerSonar() {
    if (sonarActive) return
    sonarActive = true
    sound?.play?.('scan') || sound?.play?.('notify')
    sonarEl.style.left = lx + '%'
    sonarEl.style.top = ly + '%'
    sonarEl.classList.remove('fire')
    void sonarEl.offsetWidth
    sonarEl.classList.add('fire')
    hotspotsEl.classList.add('sonar-reveal')
    sonarBtn.disabled = true
    sonarBtn.textContent = '📡 脉冲回波中…'
    clearTimeout(sonarTimer)
    sonarTimer = setTimeout(() => {
      sonarActive = false
      hotspotsEl.classList.remove('sonar-reveal')
      sonarBtn.disabled = false
      sonarBtn.textContent = '⚡ 发射蓝牙脉冲扫描 [Space]'
    }, 2400)
  }

  function updateBeam() {
    darkEl.style.setProperty('--fx', lx + '%')
    darkEl.style.setProperty('--fy', ly + '%')

    // Compute live Bluetooth proximity to the vibrating closet
    const dCloset = Math.hypot(lx - spots.closet.x, ly - spots.closet.y)
    const pct = Math.max(16, Math.min(99, Math.round(100 - dCloset * 1.15)))
    pctEl.textContent = pct + '%'
    barEl.style.width = pct + '%'
    radarEl.classList.toggle('hot', pct >= 82)
    ripplesEl.classList.toggle('hot', pct >= 70 || sonarActive)

    const now = performance.now()
    const pingGap = pct >= 84 ? 460 : pct >= 62 ? 860 : 1800
    if (pct >= 62 && now - lastPingAt > pingGap && !activeCard) {
      lastPingAt = now
      sound?.play?.('click')
    }

    // Light up props only when within flashlight beam cone (or during Revelio sonar pulse!)
    hotspotsEl.querySelectorAll('.sw-spot').forEach((btn) => {
      const p = PROPS.find((x) => x.id === btn.dataset.pid)
      const dist = Math.hypot(lx - p.x, ly - p.y)
      const lit = dist <= 22 || sonarActive || found.has(p.id)
      btn.classList.toggle('lit', lit)
    })
  }

  function scheduleLightning() {
    lightningTimer = setTimeout(() => {
      if (overlay.hidden) return
      lightEl.classList.remove('flash')
      void lightEl.offsetWidth
      lightEl.classList.add('flash')
      scheduleLightning()
    }, 5200 + Math.random() * 4800)
  }

  const onMove = (e) => {
    if (activeCard) return
    const r = stageEl.getBoundingClientRect()
    if (!r.width || !r.height) return
    lx = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100))
    ly = Math.max(6, Math.min(94, ((e.clientY - r.top) / r.height) * 100))
    updateBeam()
  }
  const onKey = (e) => {
    if (e.code === 'Space') {
      e.preventDefault()
      if (activeCard) closeCard()
      else triggerSonar()
    } else if (e.code === 'Escape' && activeCard) {
      closeCard()
    }
  }

  stageEl.addEventListener('pointermove', onMove)
  stageEl.addEventListener('pointerdown', onMove)
  sonarBtn.addEventListener('click', triggerSonar)
  popClose.addEventListener('click', closeCard)
  window.addEventListener('keydown', onKey)

  updateBeam()
  scheduleLightning()

  function cleanup() {
    clearTimeout(lightningTimer)
    clearTimeout(sonarTimer)
    stageEl.removeEventListener('pointermove', onMove)
    stageEl.removeEventListener('pointerdown', onMove)
    sonarBtn.removeEventListener('click', triggerSonar)
    popClose.removeEventListener('click', closeCard)
    window.removeEventListener('keydown', onKey)
    overlay.hidden = true
    overlay.replaceChildren()
  }

  return cleanup
}
