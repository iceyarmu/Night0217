// Rebooted Minigame #2: Minimal Photographer Review & 704 Window Split-Curtain Compare
// Step 1: Raise shadow brightness & hold lens over Xu Chuan's left ribcage cut in Shot 2.
// Step 2: Drag the split-curtain slider across his dating profile photo vs 704's rainy window.
// Zero jargon, zero abrupt jumps — player explicitly advances after seeing each revelation.

export function runCameraInspect({ overlay, sound, onComplete }) {
  overlay.hidden = false
  overlay.className = 'mg-overlay mg-ci'

  let step = 1
  let ev = 0
  let lx = 50
  let ly = 50
  let holdProgress = 0
  let woundFound = false
  let compareRatio = 18
  let seenLeftCurtain = false
  let seenRightNeon = false
  let comparedDone = false
  let draggingCurtain = false
  let raf = 0
  let lastT = performance.now()

  // Target wound area on n1r-snap-wound.jpg (exact peeling dressing on left lower ribcage)
  const WOUND = { x: 61.5, y: 74.5, r: 15 }

  function renderStep1() {
    step = 1
    overlay.innerHTML = `
      <div class="mg-shell ci-shell">
        <header class="mg-head">
          <div>
            <span class="mg-eyebrow">床头相机回放 · 刚才拍歪的第 2 张</span>
            <h3>把暗部调亮，放大看看他左肋纹身底下是什么。</h3>
          </div>
        </header>

        <div class="ci-stage" id="ciStage">
          <img class="ci-base" id="ciBase" src="n1r-snap-wound.jpg" alt="刚才抓拍的照片" draggable="false" />
          <div class="ci-lens" id="ciLens" aria-hidden="true">
            <div class="ci-lens-bg" id="ciLensBg"></div>
            <svg class="ci-ring-svg" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" class="ci-ring-track" />
              <circle cx="50" cy="50" r="46" class="ci-ring-fill" id="ciRingFill" />
            </svg>
            <span class="ci-lens-tip" id="ciLensTip">移到暗处看</span>
          </div>
        </div>

        <div class="ci-bar">
          <label class="ci-slider-box">
            <span>调亮暗部</span>
            <input type="range" id="ciEv" min="0" max="2.0" step="0.1" value="0" />
            <strong id="ciEvVal">+0.0</strong>
          </label>
        </div>

        <p class="ci-note" id="ciNote">照片拍暗了。先往右拉高亮度，再把放大镜移到他左肋纹身下方停住。</p>

        <footer class="mg-foot">
          <button type="button" class="mg-cta" id="ciNext" disabled>先看清他肋下的东西</button>
        </footer>
      </div>
    `

    const stageEl = overlay.querySelector('#ciStage')
    const baseEl = overlay.querySelector('#ciBase')
    const lensEl = overlay.querySelector('#ciLens')
    const lensBg = overlay.querySelector('#ciLensBg')
    const ringFill = overlay.querySelector('#ciRingFill')
    const lensTip = overlay.querySelector('#ciLensTip')
    const evInput = overlay.querySelector('#ciEv')
    const evVal = overlay.querySelector('#ciEvVal')
    const noteEl = overlay.querySelector('#ciNote')
    const nextBtn = overlay.querySelector('#ciNext')

    lensBg.style.backgroundImage = 'url(n1r-snap-wound.jpg)'

    function updateFilter() {
      evVal.textContent = '+' + ev.toFixed(1)
      baseEl.style.filter = `brightness(${(0.72 + ev * 0.25).toFixed(2)})`
      lensBg.style.filter = `brightness(${(0.78 + ev * 0.48).toFixed(2)}) contrast(${(1 + ev * 0.14).toFixed(2)})`
    }

    function moveLens(clientX, clientY, isTouch = false) {
      const r = stageEl.getBoundingClientRect()
      if (!r.width || !r.height) return
      const touchOffsetY = isTouch ? -24 : 0
      lx = Math.max(8, Math.min(92, ((clientX - r.left) / r.width) * 100))
      ly = Math.max(10, Math.min(90, ((clientY + touchOffsetY - r.top) / r.height) * 100))
      lensEl.style.left = lx + '%'
      lensEl.style.top = ly + '%'
      const zoom = 2.15
      const half = (lensEl.offsetWidth || 136) / 2
      lensBg.style.backgroundSize = `${r.width * zoom}px ${r.height * zoom}px`
      const px = (lx / 100) * r.width * zoom - half
      const py = (ly / 100) * r.height * zoom - half
      lensBg.style.backgroundPosition = `${-px}px ${-py}px`
      lensEl.classList.add('active')
    }

    stageEl.oncontextmenu = (e) => e.preventDefault()
    stageEl.onpointermove = (e) => moveLens(e.clientX, e.clientY, e.pointerType === 'touch')
    stageEl.onpointerdown = (e) => {
      e.preventDefault()
      try {
        stageEl.setPointerCapture(e.pointerId)
      } catch {}
      moveLens(e.clientX, e.clientY, e.pointerType === 'touch')
    }
    evInput.oninput = () => {
      ev = Number(evInput.value)
      updateFilter()
    }
    nextBtn.onclick = () => {
      if (!woundFound) return
      sound?.play?.('click')
      renderStep2()
    }

    updateFilter()

    function tick(now) {
      if (step !== 1) return
      const dt = Math.min(0.06, (now - lastT) / 1000)
      lastT = now
      const nearWound = Math.hypot(lx - WOUND.x, ly - WOUND.y) <= WOUND.r
      if (!woundFound) {
        if (nearWound && ev >= 0.8) {
          holdProgress = Math.min(1, holdProgress + dt * 1.45)
          lensTip.textContent = '定焦中…'
          lensEl.classList.add('hot')
          if (holdProgress >= 1) {
            woundFound = true
            sound?.play?.('shutterBoom')
            lensTip.textContent = '看清了'
            noteEl.className = 'ci-note alert'
            noteEl.textContent =
              '防水贴翘起一角。底下是一道两寸长的窄口刀伤，边缘发暗，还在往外渗红。这不是磕碰，这是刀口。'
            nextBtn.disabled = false
            nextBtn.classList.add('ready')
            nextBtn.textContent = '等等……翻一下他的交友主页头像 →'
          }
        } else {
          holdProgress = Math.max(0, holdProgress - dt * 1.8)
          lensEl.classList.remove('hot')
          lensTip.textContent = ev < 0.8 ? '先拉高亮度' : '移到左肋下方'
        }
        const circ = 289
        ringFill.style.strokeDashoffset = String(circ * (1 - holdProgress))
      }
      raf = requestAnimationFrame(tick)
    }
    lastT = performance.now()
    raf = requestAnimationFrame(tick)
  }

  function renderStep2() {
    cancelAnimationFrame(raf)
    step = 2
    overlay.innerHTML = `
      <div class="mg-shell ci-shell">
        <header class="mg-head">
          <div>
            <span class="mg-eyebrow">交友主页置顶照 · 与 704 落地窗对照</span>
            <h3>拖动中间滑杆，把他的背影头像叠到你家窗景上看看。</h3>
          </div>
        </header>

        <div class="ci-compare" id="ciCompare">
          <img class="ci-cmp-img" src="city.webp" alt="704 窗外雨夜霓虹" draggable="false" />
          <div class="ci-cmp-top" id="ciCmpTop" style="clip-path: inset(0 ${100 - compareRatio}% 0 0)">
            <img class="ci-cmp-img" src="night.webp" alt="C. 的交友主页黑T背影照" draggable="false" />
          </div>
          <div class="ci-divider" id="ciDivider" style="left:${compareRatio}%">
            <i>⇄</i>
          </div>
          <span class="ci-tag-left">他的主页背影照</span>
          <span class="ci-tag-right">我家 704 落地窗</span>
        </div>

        <p class="ci-note" id="ciCmpNote">左右拖动滑杆，比对窗帘边缘和窗外那道竖直的红霓虹。</p>

        <footer class="mg-foot">
          <button type="button" class="mg-cta" id="ciFinish" disabled>先左右拉动滑杆核对窗景</button>
        </footer>
      </div>
    `

    const cmpEl = overlay.querySelector('#ciCompare')
    const topEl = overlay.querySelector('#ciCmpTop')
    const divEl = overlay.querySelector('#ciDivider')
    const noteEl = overlay.querySelector('#ciCmpNote')
    const finBtn = overlay.querySelector('#ciFinish')

    function setSplit(clientX) {
      const r = cmpEl.getBoundingClientRect()
      if (!r.width) return
      compareRatio = Math.max(4, Math.min(96, ((clientX - r.left) / r.width) * 100))
      topEl.style.clipPath = `inset(0 ${100 - compareRatio}% 0 0)`
      divEl.style.left = compareRatio + '%'
      if (compareRatio <= 28) seenLeftCurtain = true
      if (compareRatio >= 76) seenRightNeon = true
      if (!comparedDone && seenLeftCurtain && seenRightNeon) {
        comparedDone = true
        sound?.play?.('riser')
        sound?.play?.('thunder')
        sound?.speak?.('n1v_lc_os3')
        noteEl.className = 'ci-note alert'
        noteEl.textContent =
          '窗框、窗帘缺角、窗外那道竖直红霓虹——分毫不差。这张背影照，他就站在这间 704 里拍的。他就是前租客！'
        finBtn.disabled = false
        finBtn.classList.add('ready')
        finBtn.textContent = '放下相机，继续查房间 →'
      }
    }

    cmpEl.oncontextmenu = (e) => e.preventDefault()
    cmpEl.onpointerdown = (e) => {
      e.preventDefault()
      cmpEl.setPointerCapture(e.pointerId)
      draggingCurtain = true
      setSplit(e.clientX)
    }
    cmpEl.onpointermove = (e) => {
      if (draggingCurtain) setSplit(e.clientX)
    }
    cmpEl.onpointerup = () => (draggingCurtain = false)
    cmpEl.onpointercancel = () => (draggingCurtain = false)

    finBtn.onclick = () => {
      if (!comparedDone) return
      sound?.play?.('click')
      cleanup()
      onComplete?.()
    }
  }

  function cleanup() {
    cancelAnimationFrame(raf)
    sound?.stopVoice?.()
    overlay.hidden = true
    overlay.className = ''
    overlay.replaceChildren()
  }

  renderStep1()
  return cleanup
}
