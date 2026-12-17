// Rebooted Minigame #1: Bedside Rangefinder Split-Focus Shutter (Act 1 Afterglow)
// Oscillating focus-rail timing + live optical blur + Xu Chuan dynamic pose beats.
// Real rhythm/timing skill — missing triggers playful banter, hitting freezes the frame!

export function runAfterglowSnap({ overlay, sound, onComplete }) {
  const SHOTS = [
    {
      idx: 0,
      img: 'n1r-afterglow.jpg',
      tag: '第 1 / 2 张 · 背影与红光',
      poseWait: '他正偏头看窗外雨景……盯紧对焦游标',
      poseReady: '他回头看镜头了！游标进绿区时立刻按快门！',
      missLine: '「手抖什么？拍糊了可不算数，再对一次。」',
      missVoice: 'n1v_xc_snap_miss1',
      hitLine: '「行啊，挺会找角度。再来一张，别光拍背。」',
      hitVoice: 'n1v_xc_snap_hit1',
      speed: 1.55,
      sweetCenter: 50,
      sweetHalf: 11.5,
      caption: '01 · 窗外红光',
      holdAfterMs: 1150,
    },
    {
      idx: 1,
      img: 'n1r-snap-wound.jpg',
      tag: '第 2 / 2 张 · 他转身挡镜头',
      poseWait: '他突然转身抬手来抢相机——焦点晃得很快！',
      poseReady: '就在这一瞬！游标掠过中线时按下快门！',
      missLine: '「太慢了，镜头都要被我抢走了。」',
      missVoice: 'n1v_xc_snap_miss2',
      hitLine: '快门闪过的那一秒——他左肋纹身底下，似乎翘起了一角沾红的防水贴。',
      hitSfx: 'shutterBoom',
      speed: 2.35,
      sweetCenter: 54,
      sweetHalf: 9.2,
      caption: '02 · 肋下异样',
      holdAfterMs: 1650,
    },
  ]

  SHOTS.forEach((s) => {
    const pre = new Image()
    pre.src = s.img
  })

  let shotIdx = 0
  let phase = 0
  let needle = 15
  let dir = 1
  let inZone = false
  let lockedOut = false
  let finished = false
  let raf = 0
  let lastNow = performance.now()

  overlay.hidden = false
  overlay.className = 'mg-overlay mg-af'
  overlay.innerHTML = `
    <div class="mg-shell af-shell">
      <header class="mg-head">
        <div>
          <span class="mg-eyebrow">FUJI 旁轴取景器 · ISO 800 · f/1.8</span>
          <h3 id="afTitle">${SHOTS[0].tag}</h3>
        </div>
        <div class="af-counter" id="afCount">0 / 2</div>
      </header>

      <div class="af-stage" id="afStage">
        <img class="af-img" id="afImg" src="${SHOTS[0].img}" alt="床边取景画面" draggable="false" />
        <div class="af-grid" aria-hidden="true"></div>
        <div class="af-split" id="afSplit" aria-hidden="true">
          <i class="af-ring"></i>
          <em id="afFocusBadge">失焦</em>
        </div>
        <div class="af-flash" id="afFlash" aria-hidden="true"></div>
        <div class="af-speech" id="afSpeech">${SHOTS[0].poseWait}</div>
      </div>

      <div class="af-controls">
        <div class="af-rail-wrap">
          <div class="af-rail-head">
            <span>手动裂像对焦轨</span>
            <strong id="afRailHint">游标进亮区按快门（点击 / 空格）</strong>
          </div>
          <div class="af-rail" id="afRail">
            <div class="af-sweet" id="afSweet"></div>
            <div class="af-needle" id="afNeedle"></div>
          </div>
        </div>

        <div class="af-bottom-row">
          <div class="af-thumbs" id="afThumbs">
            <div class="af-thumb" data-i="0"><span>01</span></div>
            <div class="af-thumb" data-i="1"><span>02</span></div>
          </div>
          <button type="button" class="mg-cta af-shutter" id="afShutter">📷 按下快门</button>
        </div>
      </div>
    </div>
  `

  const stageEl = overlay.querySelector('#afStage')
  const imgEl = overlay.querySelector('#afImg')
  const splitEl = overlay.querySelector('#afSplit')
  const badgeEl = overlay.querySelector('#afFocusBadge')
  const flashEl = overlay.querySelector('#afFlash')
  const speechEl = overlay.querySelector('#afSpeech')
  const titleEl = overlay.querySelector('#afTitle')
  const countEl = overlay.querySelector('#afCount')
  const sweetEl = overlay.querySelector('#afSweet')
  const needleEl = overlay.querySelector('#afNeedle')
  const railHint = overlay.querySelector('#afRailHint')
  const shutterBtn = overlay.querySelector('#afShutter')

  function applyShot() {
    const s = SHOTS[shotIdx]
    imgEl.src = s.img
    titleEl.textContent = s.tag
    speechEl.textContent = s.poseWait
    sweetEl.style.left = `${s.sweetCenter - s.sweetHalf}%`
    sweetEl.style.width = `${s.sweetHalf * 2}%`
    needle = shotIdx === 0 ? 14 : 84
    dir = shotIdx === 0 ? 1 : -1
    lockedOut = false
    shutterBtn.disabled = false
    shutterBtn.innerHTML = '📷 按下快门 <kbd>Space</kbd>'
  }

  function triggerFlash() {
    flashEl.classList.remove('pop')
    void flashEl.offsetWidth
    flashEl.classList.add('pop')
  }

  function fireShutter() {
    if (finished) {
      cleanup()
      onComplete?.()
      return
    }
    if (lockedOut) return
    const s = SHOTS[shotIdx]
    if (!inZone) {
      sound?.play?.('click')
      if (s.missVoice) sound?.speak?.(s.missVoice)
      stageEl.classList.remove('miss-shake')
      void stageEl.offsetWidth
      stageEl.classList.add('miss-shake')
      speechEl.textContent = s.missLine
      railHint.textContent = '拍偏了！盯准游标滑进青色合焦区再按！'
      return
    }

    lockedOut = true
    sound?.play?.(s.hitSfx || 'camera')
    if (s.hitVoice) sound?.speak?.(s.hitVoice)
    triggerFlash()
    imgEl.style.filter = 'blur(0px) brightness(1.06)'
    imgEl.style.transform = 'scale(1.03)'
    speechEl.textContent = s.hitLine
    railHint.textContent = shotIdx === 1 ? '画面定格了一瞬——紧接着他伸手扣上了镜头盖' : '合焦成功！'

    const thumb = overlay.querySelector(`.af-thumb[data-i="${shotIdx}"]`)
    if (thumb) {
      thumb.classList.add('filled')
      thumb.innerHTML = `<img src="${s.img}" alt="${s.caption}" /><em>${s.caption}</em>`
    }
    countEl.textContent = `${shotIdx + 1} / 2`

    if (shotIdx + 1 >= SHOTS.length) {
      setTimeout(() => sound?.play?.('heartbeatRise'), 420)
      setTimeout(() => {
        finished = true
        shutterBtn.disabled = false
        shutterBtn.classList.add('ready')
        shutterBtn.textContent = '他伸手按下了相机 →'
      }, s.holdAfterMs)
      return
    }

    setTimeout(() => {
      shotIdx++
      applyShot()
    }, s.holdAfterMs)
  }

  const onKey = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      fireShutter()
    }
  }
  const onStageClick = () => fireShutter()
  const onCtx = (e) => e.preventDefault()

  stageEl.addEventListener('pointerdown', onStageClick)
  stageEl.addEventListener('contextmenu', onCtx)
  shutterBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    fireShutter()
  })
  window.addEventListener('keydown', onKey)

  function loop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000)
    lastNow = now
    phase += dt

    if (!lockedOut && !finished) {
      const s = SHOTS[shotIdx]
      // Organic fishing-like speed modulation so timing feels tactile rather than robotic
      const mod = 1 + 0.24 * Math.sin(phase * (shotIdx === 0 ? 2.1 : 3.4))
      needle += dir * dt * 44 * s.speed * mod
      if (needle >= 94) {
        needle = 94
        dir = -1
      } else if (needle <= 6) {
        needle = 6
        dir = 1
      }

      const dist = Math.abs(needle - s.sweetCenter)
      const nowIn = dist <= s.sweetHalf
      if (nowIn && !inZone) sound?.play?.('click')
      inZone = nowIn

      needleEl.style.left = `${needle}%`
      needleEl.classList.toggle('hot', inZone)
      sweetEl.classList.toggle('hot', inZone)
      splitEl.classList.toggle('locked', inZone)
      shutterBtn.classList.toggle('ready', inZone)
      badgeEl.textContent = inZone ? '合焦 · 按快门!' : '对焦中'
      if (inZone && speechEl.textContent === s.poseWait) {
        speechEl.textContent = s.poseReady
      }

      const swayX = Math.sin(phase * 1.6) * 0.65
      const swayY = Math.cos(phase * 1.2) * 0.45
      const blurPx = inZone ? 0 : Math.min(4.2, Math.max(0.4, (dist - s.sweetHalf) * 0.13))
      imgEl.style.filter = `blur(${blurPx.toFixed(2)}px) brightness(${inZone ? 1.04 : 0.92})`
      imgEl.style.transform = `scale(1.045) translate(${swayX.toFixed(2)}%, ${swayY.toFixed(2)}%)`
    }

    raf = requestAnimationFrame(loop)
  }

  applyShot()
  raf = requestAnimationFrame(loop)

  function cleanup() {
    cancelAnimationFrame(raf)
    sound?.stopVoice?.()
    stageEl.removeEventListener('pointerdown', onStageClick)
    stageEl.removeEventListener('contextmenu', onCtx)
    window.removeEventListener('keydown', onKey)
    overlay.hidden = true
    overlay.className = ''
    overlay.replaceChildren()
  }

  return cleanup
}
