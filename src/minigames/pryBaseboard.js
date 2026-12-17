// Rebooted Minigame #3: Pry Open the Loose Wardrobe Baseboard (Act 2 Chilling Reveal)
// Hold and pull steadily upward against wood friction (catches once mid-way!) to open the cavity.

export function runPryBaseboard({ overlay, sound, onComplete }) {
  overlay.hidden = false
  overlay.className = 'mg-overlay mg-pry'

  let progress = 0
  let pulling = false
  let caughtOnce = false
  let riserFired = false
  let opened = false
  let raf = 0
  let lastT = performance.now()
  let lastCreak = 0

  overlay.innerHTML = `
    <div class="mg-shell pry-shell">
      <header class="mg-head">
        <div>
          <span class="mg-eyebrow">704 · 衣柜底部</span>
          <h3 id="pryTitle">底板左边翘起了一指宽的缝，边缘还有新蹭出来的指甲印。</h3>
        </div>
      </header>

      <div class="pry-stage" id="pryStage">
        <img class="pry-reveal" src="n1r-knife-floorboard.jpg" alt="衣柜底板下的夹层" />
        <div class="pry-cover" id="pryCover">
          <div class="pry-wood-grain"></div>
          <div class="pry-crack-glow"></div>
          <span class="pry-gap-hint">底板松动处 · 有暗褐擦痕</span>
        </div>
      </div>

      <div class="pry-meter-wrap">
        <div class="pry-meter-track"><i id="pryBar"></i></div>
        <span id="pryTip">按住下方按钮（或长按空格）慢慢掀开底板，松手会压回去</span>
      </div>

      <footer class="mg-foot">
        <button type="button" class="mg-cta pry-btn" id="pryBtn">长按掀开衣柜底板 <kbd>Space</kbd></button>
      </footer>
    </div>
  `

  const stageEl = overlay.querySelector('#pryStage')
  const coverEl = overlay.querySelector('#pryCover')
  const barEl = overlay.querySelector('#pryBar')
  const tipEl = overlay.querySelector('#pryTip')
  const titleEl = overlay.querySelector('#pryTitle')
  const btn = overlay.querySelector('#pryBtn')

  function setPulling(v) {
    if (opened) return
    pulling = v
    btn.classList.toggle('holding', pulling)
    stageEl.classList.toggle('pulling', pulling)
  }

  const onDown = (e) => {
    if (opened) {
      sound?.play?.('click')
      cleanup()
      onComplete?.()
      return
    }
    e.preventDefault()
    try {
      e.currentTarget?.setPointerCapture?.(e.pointerId)
    } catch {}
    setPulling(true)
  }
  const onUp = () => setPulling(false)
  const onCtx = (e) => e.preventDefault()
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      if (opened) {
        sound?.play?.('click')
        cleanup()
        onComplete?.()
      } else if (!e.repeat) {
        setPulling(true)
      }
    }
  }
  const onKeyUp = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') setPulling(false)
  }

  btn.addEventListener('pointerdown', onDown)
  stageEl.addEventListener('pointerdown', onDown)
  btn.addEventListener('contextmenu', onCtx)
  stageEl.addEventListener('contextmenu', onCtx)
  btn.addEventListener('lostpointercapture', onUp)
  stageEl.addEventListener('lostpointercapture', onUp)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)

  function loop(now) {
    const dt = Math.min(0.06, (now - lastT) / 1000)
    lastT = now

    if (!opened) {
      if (pulling) {
        const resist = progress >= 48 && progress <= 66 ? 0.52 : 1
        progress = Math.min(100, progress + dt * 36 * resist)
        if (now - lastCreak > 480) {
          lastCreak = now
          sound?.play?.('pry')
        }
        if (progress >= 54 && !caughtOnce) {
          caughtOnce = true
          sound?.play?.('woodCrack')
          sound?.play?.('heartbeat')
          stageEl.classList.add('snag')
          setTimeout(() => stageEl.classList.remove('snag'), 280)
          tipEl.textContent = '咔——卡了一下！别松手，再加把劲往上掀！'
        } else if (progress >= 72 && !riserFired) {
          riserFired = true
          sound?.play?.('riser')
          tipEl.textContent = '木板翘起来了……下面黑洞洞的，藏着东西！'
        }
        if (progress >= 100) {
          opened = true
          pulling = false
          sound?.hardCut?.(260)
          setTimeout(() => {
            sound?.play?.('woodCrack')
            sound?.play?.('shock')
          }, 160)
          setTimeout(() => sound?.play?.('heartbeatRise'), 950)
          coverEl.classList.add('opened')
          titleEl.textContent = '底板彻底掀开了——夹层里是一团发硬的带血纱布，和一把黑色折叠刀。'
          tipEl.className = 'pry-alert'
          tipEl.textContent = '刀柄缝里卡着干透的血痂，刀背还有个小豁口。纱布底下似乎还压着黑东西，你没敢伸手去碰。'
          btn.classList.remove('holding')
          btn.classList.add('ready')
          btn.textContent = '僵在原地，手背发凉 →'
        }
      } else if (progress > 0) {
        progress = Math.max(0, progress - dt * 28)
        if (progress < 40) tipEl.textContent = '底板又压回去了——按住别松手，一口气掀开！'
      }

      barEl.style.width = `${progress.toFixed(1)}%`
      const liftY = (progress / 100) * 105
      const tilt = (progress / 100) * -6
      coverEl.style.transform = `translateY(${-liftY}%) rotate(${tilt}deg)`
      coverEl.style.opacity = String(Math.max(0, 1 - Math.max(0, progress - 72) / 28))
    }

    raf = requestAnimationFrame(loop)
  }

  raf = requestAnimationFrame(loop)

  function cleanup() {
    cancelAnimationFrame(raf)
    btn.removeEventListener('pointerdown', onDown)
    stageEl.removeEventListener('pointerdown', onDown)
    btn.removeEventListener('contextmenu', onCtx)
    stageEl.removeEventListener('contextmenu', onCtx)
    btn.removeEventListener('lostpointercapture', onUp)
    stageEl.removeEventListener('lostpointercapture', onUp)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    overlay.hidden = true
    overlay.className = ''
    overlay.replaceChildren()
  }

  return cleanup
}
