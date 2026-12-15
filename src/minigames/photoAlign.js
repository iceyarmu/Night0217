// Module 1 (Upgraded): Photographer Darkroom Dual-Axis Alignment & 2-Clue Shutter Capture
// Phase 1: Drag translucent Xu Chuan photo + adjust Zoom/Scale slider until 704 mullions & red neon lock at >= 94%.
// Phase 2: Boost EV >= +1.2, sweep magnifying loupe across the dead-black corners, and CLICK SHUTTER to photograph 2 distinct forensic clues (Polaroid strip!).

export function runPhotoAlign({
  overlay,
  sound,
  completeLabel = '铁证确凿！等等——屋里怎么有第二部手机在震？！',
  onComplete,
  onCancel,
}) {
  overlay.classList.remove('theater-mode')
  overlay.hidden = false

  let phase = 1 // 1 = position + scale alignment, 2 = shadow boost & 2-clue shutter capture
  let offX = -13 // percent offset
  let offY = 8
  let scale = 0.88 // must match 1.00 within ±0.04
  let dragging = false
  let dragStart = null
  let ev = 0
  let loupePos = { x: 50, y: 50, inside: false }
  let finished = false

  // 2 real hidden forensic details in night.webp (NO pre-drawn hint circles!)
  const clues = [
    {
      id: 'nightstand',
      label: '右下床头旧书 & 红光水杯',
      detail: '深色窗帘边，两本旧书、贴桌面微光与红光水杯——正是 704 卧室床头！',
      thumbPos: '90% 82%',
      check: (x, y) => x >= 76 && x <= 99 && y >= 65 && y <= 98,
    },
    {
      id: 'wallart',
      label: '左侧暗墙挂画 & 绿植藤蔓',
      detail: '死黑左墙拉亮后露出窄框黑白挂画与垂坠绿植——跟 704 卧室墙角分毫不差！',
      thumbPos: '8% 35%',
      check: (x, y) => x >= 1 && x <= 23 && y >= 12 && y <= 62,
    },
  ]
  const capturedIds = new Set()

  function cleanup() {}

  overlay.innerHTML = `
    <div class="mini-card mg-shell">
      <div class="mini-head">
        <span class="mini-tag" id="paTag">摄影师暗房 · 第一步：透视位移 ＋ 焦距缩放叠合</span>
        <span class="mini-score" id="paScore">重合度 0%</span>
      </div>
      <h2 class="mini-title" id="paTitle">拖动原图并微调缩放，卡死 704 窗框与红霓虹！</h2>
      <p class="mini-desc" id="paDesc">
        按住画面拖动原图位置，并滑动下方<strong>「焦距缩放」</strong>，把照片里的黑色竖框和窗外红霓虹严丝合缝卡进青红取景标线（达 <strong>94%</strong> 自动快门锁死）。
      </p>

      <div class="pa-viewport" id="paView">
        <div class="pa-base">
          <img src="/city.webp" alt="" class="pa-city" />
          <svg class="pa-wire" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1="67.8" y1="0" x2="67.8" y2="100" class="wire-mullion" />
            <line x1="39.8" y1="0" x2="39.8" y2="100" class="wire-mullion soft" />
            <rect x="130.4" y="26.5" width="4.8" height="13" rx="1.2" class="wire-neon" />
            <text x="145" y="22.5" text-anchor="end" class="wire-label">704 窗外红霓虹坐标</text>
            <text x="67.8" y="10" text-anchor="middle" class="wire-label cyan">704 落地窗主竖框</text>
            <path d="M4,10 L4,4 L10,4 M140,4 L146,4 L146,10 M4,90 L4,96 L10,96 M140,96 L146,96 L146,90" class="wire-corner" />
          </svg>
        </div>

        <div class="pa-photo-wrap" id="paPhotoWrap">
          <img src="/night.webp" alt="许川发来的背影原图" id="paPhoto" />
        </div>

        <div class="pa-loupe" id="paLoupe">
          <div class="pa-af-ring" id="paAfRing"></div>
          <span class="pa-af-label" id="paAfLabel">SCAN</span>
        </div>

        <div class="pa-flash" id="paFlash"></div>
      </div>

      <div class="pa-toolbar">
        <label class="photo-ev" id="paScaleControl">
          <span>焦距缩放</span>
          <input type="range" id="paScale" min="0.8" max="1.2" step="0.01" value="0.88" />
          <strong id="paScaleVal">88%</strong>
        </label>
        <label class="photo-ev" id="paEvControl" hidden>
          <span>曝光补偿 EV</span>
          <input type="range" id="paEv" min="0" max="2.4" step="0.1" value="0" />
          <strong id="paEvVal">+0.0 EV</strong>
        </label>
        <div class="pa-meter">
          <span id="paMeterLabel">透视重合度</span>
          <div class="pa-meter-track"><i id="paMeterBar"></i></div>
        </div>
      </div>

      <div class="pa-polaroids" id="paPolaroids" hidden>
        ${clues
          .map(
            (c) => `
          <div class="pa-pol" id="pol_${c.id}">
            <div class="pa-pol-thumb" style="background-position:${c.thumbPos}"></div>
            <div class="pa-pol-meta">
              <em>待抓拍暗角破绽</em>
              <strong>？？？</strong>
            </div>
          </div>`,
          )
          .join('')}
      </div>

      <div class="rhythm-feedback" id="paFeed">先调大「焦距缩放」到接近 100%，再把窗框与红霓虹拖进青红标线！</div>
      <div class="mini-actions" id="paActions"></div>
    </div>
  `

  const viewEl = overlay.querySelector('#paView')
  const wrapEl = overlay.querySelector('#paPhotoWrap')
  const imgEl = overlay.querySelector('#paPhoto')
  const loupeEl = overlay.querySelector('#paLoupe')
  const afLabel = overlay.querySelector('#paAfLabel')
  const flashEl = overlay.querySelector('#paFlash')
  const tagEl = overlay.querySelector('#paTag')
  const scoreEl = overlay.querySelector('#paScore')
  const titleEl = overlay.querySelector('#paTitle')
  const descEl = overlay.querySelector('#paDesc')
  const scaleCtrl = overlay.querySelector('#paScaleControl')
  const scaleInput = overlay.querySelector('#paScale')
  const scaleVal = overlay.querySelector('#paScaleVal')
  const evCtrl = overlay.querySelector('#paEvControl')
  const evInput = overlay.querySelector('#paEv')
  const evVal = overlay.querySelector('#paEvVal')
  const meterLabel = overlay.querySelector('#paMeterLabel')
  const meterBar = overlay.querySelector('#paMeterBar')
  const polWrap = overlay.querySelector('#paPolaroids')
  const feedEl = overlay.querySelector('#paFeed')
  const actionsEl = overlay.querySelector('#paActions')

  function triggerFlash() {
    flashEl.classList.remove('pop')
    void flashEl.offsetWidth
    flashEl.classList.add('pop')
  }

  function renderAlign() {
    const posErr = Math.hypot(offX, offY)
    const scaleErr = Math.abs(scale - 1) * 100 // 0..20
    if (!dragging && posErr < 3.2 && scaleErr < 3.5) {
      offX *= 0.2
      offY *= 0.2
      scale = 1
      scaleInput.value = '1'
      scaleVal.textContent = '100%'
    }
    const combinedErr = posErr + scaleErr * 1.1
    const pct = Math.max(0, Math.min(100, Math.round((1 - combinedErr / 32) * 100)))
    wrapEl.style.transform = `translate(${offX}%, ${offY}%) scale(${scale.toFixed(3)})`
    wrapEl.style.opacity = '0.74'
    scoreEl.textContent = `重合度 ${pct}%`
    meterBar.style.width = pct + '%'
    meterBar.classList.toggle('hot', pct >= 85)
    if (pct >= 94 && phase === 1) {
      offX = 0
      offY = 0
      scale = 1
      wrapEl.style.transform = 'translate(0%, 0%) scale(1)'
      wrapEl.style.opacity = '1'
      enterPhase2()
    }
  }

  function enterPhase2() {
    phase = 2
    dragging = false
    triggerFlash()
    sound.play('unlock')
    viewEl.classList.add('phase2')
    tagEl.textContent = '摄影师暗房 · 第二步：拉高曝光 ＋ 放大镜按快门抓拍 2 处暗角'
    scoreEl.textContent = '暗角铁证 0 / 2'
    titleEl.textContent = '构图 100% 重合！拉高阴影曝光，亲手拍下 2 处死黑暗角铁证！'
    descEl.innerHTML =
      '向右拉高<strong>「曝光补偿 EV」至 +1.2 以上</strong>显影死黑区域，移动放大镜扫过<strong>画面左右暗角</strong>，瞄准可疑细节后<strong>点击画面按下快门</strong>抓拍！'
    scaleCtrl.hidden = true
    evCtrl.hidden = false
    polWrap.hidden = false
    meterLabel.textContent = '暗角取证进度'
    meterBar.style.width = '0%'
    feedEl.className = 'rhythm-feedback hit'
    feedEl.textContent = '✓ 第一重铁证锁定！现在拉高曝光 EV，分别扫寻左侧暗墙与右下床头，点击画面按下快门！'
  }

  function applyEv() {
    const bright = 1 + ev * 0.92
    const contrast = 1 + ev * 0.1
    const f = `brightness(${bright.toFixed(2)}) contrast(${contrast.toFixed(2)})`
    imgEl.style.filter = f
    loupeEl.style.filter = f
    evVal.textContent = '+' + ev.toFixed(1) + ' EV'
  }

  function findHoveredClue() {
    if (!loupePos.inside) return null
    return clues.find((c) => !capturedIds.has(c.id) && c.check(loupePos.x, loupePos.y)) || null
  }

  function updateLoupe(clientX, clientY) {
    const rect = viewEl.getBoundingClientRect()
    const rx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const ry = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    loupePos = { x: rx * 100, y: ry * 100, inside: true }
    const zoom = 2.4
    loupeEl.style.left = loupePos.x + '%'
    loupeEl.style.top = loupePos.y + '%'
    loupeEl.style.backgroundImage = 'url(/night.webp)'
    loupeEl.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`
    loupeEl.style.backgroundPosition = `${-(rx * rect.width * zoom - 68)}px ${-(ry * rect.height * zoom - 68)}px`
    loupeEl.classList.add('active')

    const hit = findHoveredClue()
    if (hit && ev >= 1.2) {
      loupeEl.classList.add('hot')
      afLabel.textContent = '⚡ 点击拍下'
    } else if (hit && ev < 1.2) {
      loupeEl.classList.remove('hot')
      afLabel.textContent = '拉高EV显影'
    } else {
      loupeEl.classList.remove('hot')
      afLabel.textContent = ev >= 1.2 ? '扫寻暗角…' : '拉高EV'
    }
  }

  function snapClue(clientX, clientY) {
    updateLoupe(clientX, clientY)
    const hit = findHoveredClue()
    if (!hit) {
      sound.play('click')
      feedEl.className = 'rhythm-feedback'
      feedEl.textContent =
        ev < 1.2
          ? '暗部还太黑看不清！先把「曝光补偿 EV」拉到 +1.2 以上，再扫画面最左暗墙和右下床头！'
          : '这处没有新增暗角破绽——扫一扫画面最左侧的暗墙和最右下角的床头柜！'
      return
    }
    if (ev < 1.2) {
      sound.play('click')
      feedEl.className = 'rhythm-feedback miss'
      feedEl.textContent = '这片暗角藏着东西，但画面欠曝太黑！向右拉高「曝光补偿 EV」到 +1.2 以上再按快门！'
      return
    }
    capturedIds.add(hit.id)
    triggerFlash()
    sound.play('unlock')
    const pol = overlay.querySelector(`#pol_${hit.id}`)
    if (pol) {
      pol.classList.add('done')
      pol.querySelector('em').textContent = '✓ 已显影定格'
      pol.querySelector('strong').textContent = hit.label
    }
    scoreEl.textContent = `暗角铁证 ${capturedIds.size} / ${clues.length}`
    meterBar.style.width = (capturedIds.size / clues.length) * 100 + '%'
    feedEl.className = 'rhythm-feedback hit'
    feedEl.textContent = `✓ 快门定格【${hit.label}】：${hit.detail}`

    if (capturedIds.size >= clues.length) {
      finished = true
      loupeEl.classList.add('locked')
      afLabel.textContent = '双证抓拍 ✓'
      scoreEl.textContent = '暗房取证完成 · 三重石锤'
      actionsEl.innerHTML = ''
      const btn = document.createElement('button')
      btn.className = 'mini-btn accent'
      btn.textContent = completeLabel
      btn.onclick = () => {
        sound.play('click')
        cleanup()
        onComplete?.({ clues: capturedIds.size })
      }
      actionsEl.append(btn)
    }
  }

  scaleInput.oninput = () => {
    scale = Number(scaleInput.value)
    scaleVal.textContent = Math.round(scale * 100) + '%'
    renderAlign()
  }
  evInput.oninput = () => {
    ev = Number(evInput.value)
    applyEv()
  }

  viewEl.onpointerdown = (e) => {
    e.preventDefault()
    if (phase === 1) {
      viewEl.setPointerCapture(e.pointerId)
      dragging = true
      dragStart = { x: e.clientX, y: e.clientY, ox: offX, oy: offY }
    } else if (phase === 2 && !finished) {
      snapClue(e.clientX, e.clientY)
    }
  }
  viewEl.onpointermove = (e) => {
    if (phase === 1 && dragging && dragStart) {
      const rect = viewEl.getBoundingClientRect()
      offX = Math.max(-28, Math.min(28, dragStart.ox + ((e.clientX - dragStart.x) / rect.width) * 100))
      offY = Math.max(-24, Math.min(24, dragStart.oy + ((e.clientY - dragStart.y) / rect.height) * 100))
      renderAlign()
    } else if (phase === 2 && !finished) {
      updateLoupe(e.clientX, e.clientY)
    }
  }
  viewEl.onpointerup = () => {
    if (phase === 1 && dragging) {
      dragging = false
      renderAlign()
    }
  }
  viewEl.onpointerleave = () => {
    dragging = false
    if (phase === 2 && !finished) {
      loupePos.inside = false
      loupeEl.classList.remove('active')
    }
  }

  if (onCancel) {
    const cancelBtn = document.createElement('button')
    cancelBtn.className = 'mini-btn secondary'
    cancelBtn.textContent = '退出返回'
    cancelBtn.onclick = () => {
      sound.play('click')
      cleanup()
      onCancel()
    }
    actionsEl.append(cancelBtn)
  }

  renderAlign()
  return cleanup
}
