// Tactile Toy #1: Retro Photobooth Viewfinder Snap (Act 2 Romance Date)
// Aim the live viewfinder lens onto moving focus points to snap 3 intimate frames!

export function runPhotoboothSnap({ overlay, sound, onComplete }) {
  const SHOTS = [
    {
      tag: '第 1 / 3 张 · 贴肩正拍',
      img: '/n1-photobooth.jpg',
      line: '许川手臂搭在你椅背上，冲镜头勾唇轻笑：「别光顾着调参数，林摄影师自己也笑一个。」',
      tx: 45,
      ty: 28,
      scale: 1.02,
      panX: 0,
      panY: 0,
      driftX: 2.8,
      driftY: 1.8,
      caption: '01 · 贴肩微笑',
      cropPos: '50% 24%',
      hint: '把绿色对焦框移到许川脸部光圈上，变绿锁定后点击（或按空格）按下第 1 次快门！',
    },
    {
      tag: '第 2 / 3 张 · 骤然贴近',
      img: '/n1-pb-2.jpg',
      line: '第 1 下闪光刚灭，他忽然转过头凑到你颊边，伸手轻碰你手里相机：「别只拍证件照——看这边，耳朵怎么红了？」',
      tx: 52,
      ty: 30,
      scale: 1.03,
      panX: 0,
      panY: 0,
      driftX: 3.4,
      driftY: 2.0,
      caption: '02 · 侧脸贴近',
      cropPos: '52% 24%',
      hint: '人物换姿势了！把对焦框移到两人凑近的侧脸光圈上，锁定瞬间按下第 2 次快门！',
    },
    {
      tag: '第 3 / 3 张 · 风衣内袋异样',
      img: '/n1-pb-3.jpg',
      line: '嗡——他风衣内袋突然震动，他神色骤冷猛地扭头望向幕帘外、伸手去按灭内袋里亮起冷蓝光的手机——趁他没注意，立刻抓拍！',
      tx: 42,
      ty: 64,
      scale: 1.03,
      panX: 0,
      panY: 0,
      driftX: 3.6,
      driftY: 2.0,
      caption: '03 · 风衣内袋蓝光',
      cropPos: '46% 36%',
      suspicious: true,
      hint: '把对焦框移到他按住风衣内袋蓝光的手边，变绿锁定后按下第 3 次快门！',
    },
  ]

  // Preload all 3 real distinct pose stills for instant pose switching
  SHOTS.forEach((s) => {
    const pre = new Image()
    pre.src = s.img
  })

  let shotIdx = 0
  let heartScore = 0
  let locked = false
  let awaitingChoice = false
  let finished = false
  let cursorX = 50
  let cursorY = 50
  let targetX = SHOTS[0].tx
  let targetY = SHOTS[0].ty
  let rafId = 0
  let t0 = performance.now()
  const taken = []

  overlay.hidden = false
  overlay.className = 'mg-overlay mg-pb'
  overlay.innerHTML = `
    <div class="mg-shell pb-shell">
      <header class="mg-head">
        <div>
          <span class="mg-eyebrow">复古拍贴机 · 双人互动抓拍</span>
          <h3 id="pbTitle">${SHOTS[0].tag}</h3>
        </div>
        <div class="pb-hearts" id="pbHearts">♥ 心动值 <strong>1</strong></div>
      </header>

      <div class="pb-body">
        <div class="pb-stage" id="pbStage">
          <img class="pb-img" id="pbImg" src="/n1-photobooth.jpg" alt="复古拍贴机里的林澈与许川" draggable="false" />
          <div class="pb-bokeh" aria-hidden="true"></div>
          <div class="pb-flash" id="pbFlash" aria-hidden="true"></div>

          <div class="pb-target" id="pbTarget" aria-hidden="true">
            <span></span>
          </div>

          <div class="pb-reticle" id="pbReticle" aria-hidden="true">
            <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
            <em id="pbRetText">对焦中…</em>
          </div>

          <div class="pb-speech" id="pbSpeech">${SHOTS[0].line}</div>
          <div class="pb-choice-bar" id="pbChoiceBar" hidden></div>
        </div>

        <aside class="pb-strip-col">
          <div class="pb-strip-head">
            <span>NIGHT 02 · PHOTOBOOTH</span>
            <strong id="pbCount">0 / 3</strong>
          </div>
          <div class="pb-strip" id="pbStrip">
            <div class="pb-slot" data-i="0"><span>1</span></div>
            <div class="pb-slot" data-i="1"><span>2</span></div>
            <div class="pb-slot" data-i="2"><span>3</span></div>
          </div>
          <button type="button" class="mg-cta pb-shutter" id="pbShutter">📷 移动镜头对准目标</button>
        </aside>
      </div>

      <footer class="mg-foot pb-foot">
        <span class="mg-hint" id="pbHint">${SHOTS[0].hint}</span>
      </footer>
    </div>
  `

  const stageEl = overlay.querySelector('#pbStage')
  const imgEl = overlay.querySelector('#pbImg')
  const flashEl = overlay.querySelector('#pbFlash')
  const targetEl = overlay.querySelector('#pbTarget')
  const reticleEl = overlay.querySelector('#pbReticle')
  const retTextEl = overlay.querySelector('#pbRetText')
  const speechEl = overlay.querySelector('#pbSpeech')
  const choiceBarEl = overlay.querySelector('#pbChoiceBar')
  const titleEl = overlay.querySelector('#pbTitle')
  const hintEl = overlay.querySelector('#pbHint')
  const heartsEl = overlay.querySelector('#pbHearts strong')
  const countEl = overlay.querySelector('#pbCount')
  const shutterBtn = overlay.querySelector('#pbShutter')

  function applyShotMeta() {
    const s = SHOTS[shotIdx]
    imgEl.src = s.img
    targetX = s.tx
    targetY = s.ty
    targetEl.style.left = targetX + '%'
    targetEl.style.top = targetY + '%'
    titleEl.textContent = s.tag
    speechEl.textContent = s.line
    hintEl.textContent = s.hint
    targetEl.classList.toggle('suspicious', Boolean(s.suspicious))
    imgEl.style.transform = `scale(${s.scale}) translate(${s.panX}%, ${s.panY}%)`
  }

  function flashAndPrint(extraHeart = 1, reactionLine = '') {
    const s = SHOTS[shotIdx]
    heartScore += extraHeart
    heartsEl.textContent = String(1 + heartScore)
    sound?.play?.('camera') || sound?.play?.('click')
    sound?.play?.('heartbeat')

    flashEl.classList.remove('pop')
    void flashEl.offsetWidth
    flashEl.classList.add('pop')

    const slot = overlay.querySelector(`.pb-slot[data-i="${shotIdx}"]`)
    if (slot) {
      slot.classList.add('filled')
      slot.innerHTML = `
        <img src="${s.img}" alt="${s.caption}" style="object-position:${s.cropPos}" />
        <em>${s.caption}</em>
      `
    }
    taken.push(s.caption)
    countEl.textContent = `${taken.length} / 3`

    if (reactionLine) speechEl.textContent = reactionLine

    shotIdx++
    awaitingChoice = false
    choiceBarEl.hidden = true
    choiceBarEl.replaceChildren()

    if (shotIdx >= SHOTS.length) {
      finished = true
      targetEl.style.opacity = '0'
      reticleEl.style.opacity = '0'
      titleEl.textContent = '三连拍打印完成 · 温热相纸滑出槽口'
      speechEl.textContent = '许川接过热乎乎的三连拍看了一眼，勾唇塞进你掌心：「拍得真不错，这张归林摄影师收藏。」'
      hintEl.textContent = '第 3 张里他敞开的风衣内袋似乎反了一点金属与冷光——回去修图时再仔细看！'
      shutterBtn.textContent = '🎞️ 收好三连拍相纸，走出拍贴机 →'
      shutterBtn.classList.add('ready')
      shutterBtn.disabled = false
      return
    }

    setTimeout(() => {
      if (!finished) applyShotMeta()
    }, reactionLine ? 1250 : 620)
  }

  function triggerShutter() {
    if (finished) {
      cleanup()
      onComplete?.({ heartScore })
      return
    }
    if (awaitingChoice) return
    if (!locked) {
      sound?.play?.('click')
      reticleEl.classList.add('miss')
      setTimeout(() => reticleEl.classList.remove('miss'), 220)
      return
    }
    const s = SHOTS[shotIdx]
    if (s.choiceAfterLock) {
      awaitingChoice = true
      sound?.play?.('notify')
      shutterBtn.textContent = '👇 选一个此刻的反应'
      choiceBarEl.hidden = false
      choiceBarEl.replaceChildren()
      for (const ch of s.choiceAfterLock) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'pb-choice-btn'
        b.textContent = ch.label
        b.onclick = (e) => {
          e.stopPropagation()
          flashAndPrint(ch.heart, ch.reaction)
        }
        choiceBarEl.append(b)
      }
      return
    }
    flashAndPrint(1)
  }

  function updateCursor(e) {
    const r = stageEl.getBoundingClientRect()
    if (!r.width || !r.height) return
    cursorX = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100))
    cursorY = Math.max(10, Math.min(88, ((e.clientY - r.top) / r.height) * 100))
  }

  const onPointerMove = (e) => {
    if (finished || awaitingChoice) return
    updateCursor(e)
  }
  const onStageDown = (e) => {
    if (e.target.closest('.pb-choice-btn')) return
    if (finished) {
      triggerShutter()
      return
    }
    updateCursor(e)
    // Check lock immediately for tap users on touch screens
    const dist = Math.hypot(cursorX - targetX, cursorY - targetY)
    if (dist <= 14.5) {
      locked = true
      triggerShutter()
    }
  }
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      triggerShutter()
    }
  }

  stageEl.addEventListener('pointermove', onPointerMove)
  stageEl.addEventListener('pointerdown', onStageDown)
  shutterBtn.addEventListener('click', triggerShutter)
  window.addEventListener('keydown', onKeyDown)

  function loop(now) {
    if (!finished && !awaitingChoice) {
      const s = SHOTS[shotIdx]
      const dt = (now - t0) / 1000
      targetX = s.tx + Math.sin(dt * 1.45 + shotIdx * 2) * s.driftX
      targetY = s.ty + Math.cos(dt * 1.15 + shotIdx) * s.driftY
      targetEl.style.left = targetX + '%'
      targetEl.style.top = targetY + '%'

      reticleEl.style.left = cursorX + '%'
      reticleEl.style.top = cursorY + '%'

      const dist = Math.hypot(cursorX - targetX, cursorY - targetY)
      const nowLocked = dist <= 13.5
      if (nowLocked && !locked) sound?.play?.('click')
      locked = nowLocked

      // Live optical focus blur proportional to distance from target!
      const blurPx = locked ? 0 : Math.min(3.2, Math.max(0, (dist - 10) * 0.085))
      imgEl.style.filter = `blur(${blurPx.toFixed(2)}px) brightness(${locked ? 1.06 : 0.94})`

      reticleEl.classList.toggle('locked', locked)
      targetEl.classList.toggle('locked', locked)
      retTextEl.textContent = locked ? 'AF 锁定 · 点击快门!' : '移动对焦…'
      shutterBtn.classList.toggle('ready', locked)
      shutterBtn.textContent = locked ? '📸 咔嚓！按下快门' : '🎯 把取景框移到光圈上'
    } else if (finished) {
      imgEl.style.filter = 'blur(0px) brightness(1.02)'
    }
    rafId = requestAnimationFrame(loop)
  }

  applyShotMeta()
  rafId = requestAnimationFrame(loop)

  function cleanup() {
    cancelAnimationFrame(rafId)
    stageEl.removeEventListener('pointermove', onPointerMove)
    stageEl.removeEventListener('pointerdown', onStageDown)
    shutterBtn.removeEventListener('click', triggerShutter)
    window.removeEventListener('keydown', onKeyDown)
    overlay.hidden = true
    overlay.replaceChildren()
  }

  return cleanup
}
