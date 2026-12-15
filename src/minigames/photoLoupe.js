// Tactile Toy #2: Darkroom Optical Loupe & Exposure Reveal (Act 3 Sweet-to-Chill Twist!)
// Move the glowing loupe across tonight's Photobooth Shot 3 + Xu Chuan's profile photo,
// boost dark-corner exposure, and tap the hidden shocking clues inside the lens!

export function runPhotoLoupe({ overlay, sound, onComplete }) {
  const STAGES = [
    {
      id: 'booth',
      title: '暗房修图 · 今晚拍贴机第 3 张',
      sub: '刚才笑得那么甜，顺手拉高暗部修一下构图——等等，他敞开的风衣内袋里是什么？',
      img: '/n1-photobooth.jpg',
      minEv: 1.0,
      clues: [
        {
          id: 'key704',
          x: 31,
          y: 66,
          r: 12,
          badge: '🔑 704 旧钥匙',
          label: '挂着「704」金属牌的银色旧钥匙',
          note: '头皮瞬间发麻！他左侧敞开的风衣内袋里竟藏着一把挂着「704」铁牌的旧门钥匙——可昨天下午我才刚换过新锁！',
        },
        {
          id: 'sms',
          x: 45,
          y: 57,
          r: 12,
          badge: '📱 02:30 死限预警',
          label: '半露的亮屏手机：老K「02:30 到 704 拿货」',
          note: '那道冷蓝反光是手机锁屏提醒——发信人【老K】：「02:30 到 704 拿货，东西不在你就别想走」！',
        },
      ],
    },
    {
      id: 'profile',
      title: '对照查证 · 许川的交友主页背影照',
      sub: '等等……既然他兜里有 704 钥匙，那他主页那张黑 T 背影头像——快拉高曝光看他身后的房间！',
      img: '/night.webp',
      minEv: 1.1,
      clues: [
        {
          id: 'curtain',
          x: 84,
          y: 38,
          r: 14,
          badge: '🪟 704 同款落地窗与红霓虹',
          label: '窗框与窗外那道标志垂直红霓虹',
          note: '一模一样！！这张背影照根本不是在他家拍的——他就站在这间 704 卧室的落地窗前！他就是上周仓促退租的前租客！',
        },
      ],
    },
  ]

  let stageIdx = 0
  let ev = 0.0
  let lx = 50
  let ly = 54
  const foundIds = new Set()

  overlay.hidden = false
  overlay.className = 'mg-overlay mg-loupe'
  overlay.innerHTML = `
    <div class="mg-shell lp-shell">
      <header class="mg-head">
        <div>
          <span class="mg-eyebrow">摄影师暗房 · 光学放大镜查证</span>
          <h3 id="lpTitle">${STAGES[0].title}</h3>
        </div>
        <div class="lp-progress" id="lpProg">已发现破绽 <strong>0 / 2</strong></div>
      </header>

      <div class="lp-lead" id="lpLead">${STAGES[0].sub}</div>

      <div class="lp-desk">
        <div class="lp-canvas" id="lpCanvas">
          <img class="lp-base" id="lpBase" src="${STAGES[0].img}" alt="暗房检视照片" draggable="false" />
          <div class="lp-clues" id="lpClues"></div>

          <div class="lp-lens" id="lpLens" aria-hidden="true">
            <div class="lp-lens-inner" id="lpLensInner"></div>
            <div class="lp-lens-ring"></div>
            <span class="lp-lens-ev" id="lpLensEv">EV +0.0</span>
          </div>
        </div>

        <div class="lp-controls">
          <label class="lp-ev-box">
            <span>☀️ 暗部提亮曝光 <strong id="lpEvVal">+0.0 EV</strong></span>
            <input type="range" id="lpEvSlider" min="0" max="2.4" step="0.1" value="0" />
          </label>
          <button type="button" class="lp-boost-btn" id="lpAutoEv">⚡ 一键拉亮暗部 (+1.8 EV)</button>
        </div>
      </div>

      <div class="lp-note" id="lpNote">先向右拖动「暗部提亮曝光」（或点一键提亮），再移动放大镜扫过风衣口袋与阴影，点击发亮的破绽！</div>

      <footer class="mg-foot">
        <button type="button" class="mg-cta" id="lpNext" disabled>发现全部暗角破绽后继续</button>
      </footer>
    </div>
  `

  const canvasEl = overlay.querySelector('#lpCanvas')
  const baseEl = overlay.querySelector('#lpBase')
  const cluesEl = overlay.querySelector('#lpClues')
  const lensEl = overlay.querySelector('#lpLens')
  const lensInner = overlay.querySelector('#lpLensInner')
  const lensEvEl = overlay.querySelector('#lpLensEv')
  const evSlider = overlay.querySelector('#lpEvSlider')
  const evValEl = overlay.querySelector('#lpEvVal')
  const autoEvBtn = overlay.querySelector('#lpAutoEv')
  const titleEl = overlay.querySelector('#lpTitle')
  const leadEl = overlay.querySelector('#lpLead')
  const progEl = overlay.querySelector('#lpProg strong')
  const noteEl = overlay.querySelector('#lpNote')
  const nextBtn = overlay.querySelector('#lpNext')

  function renderStage() {
    const st = STAGES[stageIdx]
    ev = 0
    evSlider.value = '0'
    titleEl.textContent = st.title
    leadEl.textContent = st.sub
    baseEl.src = st.img
    lensInner.style.backgroundImage = `url(${st.img})`
    cluesEl.replaceChildren()
    for (const c of st.clues) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lp-hotspot'
      btn.dataset.cid = c.id
      btn.style.left = c.x + '%'
      btn.style.top = c.y + '%'
      btn.innerHTML = `<span class="lp-pulse"></span><em class="lp-tag">${c.badge}</em>`
      btn.onclick = (e) => {
        e.stopPropagation()
        if (ev < st.minEv) {
          sound?.play?.('click')
          noteEl.textContent = '暗部还太黑，先拉高曝光滑块（至少 +1.1 EV）让细节显形！'
          return
        }
        if (foundIds.has(c.id)) return
        foundIds.add(c.id)
        btn.classList.add('found')
        sound?.play?.('shock')
        noteEl.innerHTML = `<strong>⚡ 破绽锁定｜${c.label}：</strong>${c.note}`
        noteEl.classList.add('alert')
        syncState()
      }
      cluesEl.append(btn)
    }
    noteEl.classList.remove('alert')
    noteEl.textContent =
      stageIdx === 0
        ? '先拉高曝光滑块，再移动放大镜扫过他敞开的风衣口袋附近，点击显形的破绽！'
        : '拉高曝光，用放大镜扫过许川身后的落地窗暗角与红霓虹！'
    syncState()
    updateLens()
  }

  function syncState() {
    const st = STAGES[stageIdx]
    const stageFound = st.clues.filter((c) => foundIds.has(c.id)).length
    progEl.textContent = `${stageFound} / ${st.clues.length}`
    evValEl.textContent = `+${ev.toFixed(1)} EV`
    lensEvEl.textContent = `EV +${ev.toFixed(1)}`

    const bright = 0.72 + ev * 0.42
    const contrast = 1 + ev * 0.16
    baseEl.style.filter = `brightness(${(0.75 + ev * 0.16).toFixed(2)})`
    lensInner.style.filter = `brightness(${bright.toFixed(2)}) contrast(${contrast.toFixed(2)})`

    const unlocked = ev >= st.minEv
    cluesEl.querySelectorAll('.lp-hotspot').forEach((btn) => {
      const c = st.clues.find((x) => x.id === btn.dataset.cid)
      const nearLens = Math.hypot(lx - c.x, ly - c.y) <= c.r + 12
      btn.classList.toggle('revealed', unlocked && (nearLens || foundIds.has(c.id)))
      btn.classList.toggle('glow', unlocked && !foundIds.has(c.id))
    })

    const doneStage = stageFound >= st.clues.length
    nextBtn.disabled = !doneStage
    nextBtn.classList.toggle('ready', doneStage)
    if (doneStage) {
      nextBtn.textContent =
        stageIdx === 0
          ? '不对劲！立刻点开他的交友主页头像对照 →'
          : '脊背发凉！就在这时手机突然震动（02:17）→'
    } else {
      nextBtn.textContent = unlocked
        ? `移动放大镜，找出剩余 ${st.clues.length - stageFound} 处暗角破绽`
        : '先拉高曝光让暗部细节显形'
    }
  }

  function updateLens() {
    const r = canvasEl.getBoundingClientRect()
    lensEl.style.left = lx + '%'
    lensEl.style.top = ly + '%'
    // Magnify 1.85x centered accurately on cursor %
    const zoom = 1.85
    const w = r.width || 600
    const h = r.height || 337
    lensInner.style.backgroundSize = `${w * zoom}px ${h * zoom}px`
    const lensSize = 128
    const px = (lx / 100) * w * zoom - lensSize / 2
    const py = (ly / 100) * h * zoom - lensSize / 2
    lensInner.style.backgroundPosition = `${-px}px ${-py}px`
    syncState()
  }

  const onMove = (e) => {
    const r = canvasEl.getBoundingClientRect()
    if (!r.width || !r.height) return
    lx = Math.max(6, Math.min(94, ((e.clientX - r.left) / r.width) * 100))
    ly = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100))
    updateLens()
  }
  const onSlider = () => {
    ev = Number(evSlider.value)
    syncState()
  }
  const onAutoEv = () => {
    ev = 1.8
    evSlider.value = '1.8'
    sound?.play?.('click')
    syncState()
  }
  const onNext = () => {
    const st = STAGES[stageIdx]
    if (st.clues.some((c) => !foundIds.has(c.id))) return
    sound?.play?.('click')
    if (stageIdx === 0) {
      stageIdx = 1
      renderStage()
    } else {
      cleanup()
      onComplete?.()
    }
  }

  canvasEl.addEventListener('pointermove', onMove)
  canvasEl.addEventListener('pointerdown', onMove)
  evSlider.addEventListener('input', onSlider)
  autoEvBtn.addEventListener('click', onAutoEv)
  nextBtn.addEventListener('click', onNext)
  window.addEventListener('resize', updateLens)

  renderStage()

  function cleanup() {
    canvasEl.removeEventListener('pointermove', onMove)
    canvasEl.removeEventListener('pointerdown', onMove)
    evSlider.removeEventListener('input', onSlider)
    autoEvBtn.removeEventListener('click', onAutoEv)
    nextBtn.removeEventListener('click', onNext)
    window.removeEventListener('resize', updateLens)
    overlay.hidden = true
    overlay.replaceChildren()
  }

  return cleanup
}
