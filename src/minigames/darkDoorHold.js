// Rebooted Ending 1 Stealth Sequence: 12-Second Dark Doorway Hold-Breath Survival
// Pure diegetic audio-visual dread — zero arcade buff labels or developer UI jargon!

export function runDarkDoorHold({ overlay, sound, onSurvive, onCaught }) {
  overlay.classList.add('theater-mode')
  overlay.hidden = false

  const TOTAL = 13.0
  const WAVES = [
    { start: 1.0, end: 4.4, label: '脚步贴门', type: 'knock' },
    { start: 6.2, end: 8.9, label: '手电扫缝', type: 'flash' },
    { start: 10.1, end: 12.4, label: '拧动门把', type: 'handle' },
  ]
  const MAX_HOLD_SEC = 6.2

  let elapsed = 0
  let breath = 100
  let exposure = 0
  let holding = false
  let started = false
  let done = false
  let raf = null
  let lastT = 0
  let beatStage = -1
  let lastHeart = 0
  let retryCleanup = null

  function cleanup() {
    if (raf) cancelAnimationFrame(raf)
    raf = null
    sound?.setMuffle?.(false)
    sound?.stopVoice?.()
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    if (retryCleanup) {
      const fn = retryCleanup
      retryCleanup = null
      fn()
    }
  }

  const waveBlocksHtml = WAVES.map((w) => {
    const left = (w.start / TOTAL) * 100
    const width = ((w.end - w.start) / TOTAL) * 100
    return `<div class="dd-wave-seg ${w.type}" style="left:${left.toFixed(1)}%;width:${width.toFixed(1)}%"><span>${w.label}</span></div>`
  }).join('')

  overlay.innerHTML = `
    <div class="dd-stage" id="ddStage">
      <img class="dd-bg" src="n1-ep-door.jpg" alt="熄灯后的 704 门后" />
      <div class="dd-vignette" id="ddVig"></div>

      <div class="dd-handle-box" id="ddHandleBox" aria-hidden="true">
        <div class="dd-lock-plate">
          <div class="dd-cylinder"><i></i></div>
          <div class="dd-lever" id="ddLever"></div>
        </div>
        <span class="dd-handle-tag" id="ddHandleTag">暗栓已拨死</span>
      </div>

      <div class="dd-door-crack" id="ddCrack" aria-hidden="true">
        <div class="dd-crack-glow"></div>
        <div class="dd-crack-boots" id="ddBoots"><i></i><i></i></div>
        <div class="dd-crack-beam" id="ddBeam"></div>
      </div>

      <header class="dd-top">
        <div class="dd-radar-head">
          <span class="dd-radar-title">02:29 · 门外动静（亮红时按住屏息 · 暗区松手换气）</span>
          <strong id="ddClock">13.0s</strong>
        </div>
        <div class="dd-wave-track" id="ddWaveTrack">
          ${waveBlocksHtml}
          <div class="dd-wave-playhead" id="ddPlayhead"></div>
        </div>
        <div class="dd-meters">
          <div class="dd-meter">
            <div class="dd-meter-lbl">
              <span>呼吸余量</span>
              <b id="ddBreathPct">100%</b>
            </div>
            <div class="dd-bar-track"><i id="ddBreathBar" class="cyan"></i></div>
          </div>
          <div class="dd-meter">
            <div class="dd-meter-lbl">
              <span>门外警觉</span>
              <b id="ddExpPct">0%</b>
            </div>
            <div class="dd-bar-track"><i id="ddExpBar" class="red"></i></div>
          </div>
        </div>
      </header>

      <div class="dd-center" id="ddCenter">
        <div class="dd-pulse-outer" id="ddPulseOuter"></div>
        <div class="dd-pulse-inner" id="ddPulseInner"></div>
        <button type="button" class="dd-hold-btn" id="ddHoldBtn">
          <em class="dd-state-kicker" id="ddKicker">02:29 · 漆黑玄关</em>
          <strong id="ddBigCue">按住屏幕 <kbd>Space</kbd> 屏息躲藏</strong>
          <span id="ddSubCue">门外有动静时死按不松 · 空档立刻松手吸气</span>
        </button>
      </div>

      <div class="dd-sub-box" id="ddSubBox">
        <p id="ddCaption">你拍灭灯把渗血的许川拽进门，反手拨死暗栓。沉重脚步正停在 704 门外。</p>
      </div>
    </div>
  `

  const stage = overlay.querySelector('#ddStage')
  const vig = overlay.querySelector('#ddVig')
  const handleBox = overlay.querySelector('#ddHandleBox')
  const handleTag = overlay.querySelector('#ddHandleTag')
  const boots = overlay.querySelector('#ddBoots')
  const beam = overlay.querySelector('#ddBeam')
  const clockEl = overlay.querySelector('#ddClock')
  const playhead = overlay.querySelector('#ddPlayhead')
  const breathBar = overlay.querySelector('#ddBreathBar')
  const breathPct = overlay.querySelector('#ddBreathPct')
  const expBar = overlay.querySelector('#ddExpBar')
  const expPct = overlay.querySelector('#ddExpPct')
  const holdBtn = overlay.querySelector('#ddHoldBtn')
  const kickerEl = overlay.querySelector('#ddKicker')
  const bigCueEl = overlay.querySelector('#ddBigCue')
  const subCueEl = overlay.querySelector('#ddSubCue')
  const capEl = overlay.querySelector('#ddCaption')
  const pulseOuter = overlay.querySelector('#ddPulseOuter')
  const pulseInner = overlay.querySelector('#ddPulseInner')

  const currentWave = (t) => WAVES.find((w) => t >= w.start && t < w.end) || null
  const upcomingWave = (t) => WAVES.find((w) => w.start > t && w.start - t <= 0.8) || null

  function setHolding(v) {
    if (done) return
    if (v && !started) {
      started = true
      sound?.play?.('cabinet')
      sound?.tension?.(0.96)
      lastT = performance.now()
      raf = requestAnimationFrame(loop)
    }
    if (started && !v && holding && !currentWave(elapsed)) {
      sound?.play?.('click')
    }
    if (v !== holding) {
      sound?.setMuffle?.(v, v)
    }
    holding = v
    holdBtn.classList.toggle('holding', holding)
    stage.classList.toggle('holding', holding)
  }

  function onKeyDown(e) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) setHolding(true)
    }
  }
  function onKeyUp(e) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault()
      setHolding(false)
    }
  }
  function onBlur() {
    setHolding(false)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  stage.oncontextmenu = (e) => e.preventDefault()
  stage.onpointerdown = (e) => {
    if (done || e.target.closest('button:not(#ddHoldBtn)')) return
    e.preventDefault()
    try {
      stage.setPointerCapture(e.pointerId)
    } catch {}
    setHolding(true)
  }
  stage.onpointerup = () => setHolding(false)
  stage.onpointercancel = () => setHolding(false)
  stage.onlostpointercapture = () => setHolding(false)

  function shakeDoor() {
    stage.classList.remove('shake')
    void stage.offsetWidth
    stage.classList.add('shake')
  }

  function triggerBeats(t) {
    if (t >= 0.9 && beatStage < 0) {
      beatStage = 0
      sound?.play?.('stepsApproach')
      sound?.speak?.('n1v_thug_02', { filter: 'corridor' })
      boots.classList.add('show')
      capEl.textContent = '门外男人：「地上有湿脚印，还有血点子！查 704！」'
    } else if (t >= 2.35 && beatStage < 1) {
      beatStage = 1
      sound?.play?.('doorBang')
      shakeDoor()
      capEl.textContent = '咚！咚！重拳砸在门板上。你死死按住他肋侧的伤口，不让血再往外渗。'
    } else if (t >= 4.4 && beatStage < 2) {
      beatStage = 2
      capEl.textContent = '脚步错开半步低声嘀咕……趁现在松手轻吸一口气。'
    } else if (t >= 6.2 && beatStage < 3) {
      beatStage = 3
      sound?.play?.('step')
      sound?.play?.('riser')
      beam.classList.add('sweep')
      capEl.textContent = '刺眼的手电光从门缝底端扫了进来！别动，屏住呼吸！'
    } else if (t >= 8.9 && beatStage < 4) {
      beatStage = 4
      beam.classList.remove('sweep')
      capEl.textContent = '手电移开了——快松手喘一口气，他们还没走远。'
    } else if (t >= 10.1 && beatStage < 5) {
      beatStage = 5
      sound?.hardCut?.(260)
      setTimeout(() => {
        sound?.play?.('handleWrench')
        sound?.play?.('shock')
      }, 150)
      shakeDoor()
      handleBox.classList.add('wrenching')
      handleTag.textContent = '门把被狠拧！'
      beam.classList.add('sweep')
      stage.classList.add('intimate')
      capEl.textContent = '咔哒！门把被暴力下压！黑暗中他沾着冷雨的手掌轻捂住你嘴唇，胸口心跳震耳欲聋。'
    } else if (t >= 12.1 && beatStage < 6) {
      beatStage = 6
      sound?.play?.('step')
      sound?.speak?.('n1v_thug_03', { filter: 'corridor' })
      boots.classList.remove('show')
      beam.classList.remove('sweep')
      handleBox.classList.remove('wrenching')
      handleTag.textContent = '暗栓稳稳顶住'
      capEl.textContent = '门外骂声远去：「锁死了，里面没灯。血点往安全通道那边去了，追！」'
    }
  }

  function fail(reason) {
    if (done) return
    done = true
    cleanup()
    sound?.play?.('shock')
    stage.classList.add('caught')
    handleBox.classList.remove('wrenching')
    const msg =
      reason === 'air'
        ? '你一直憋着没趁空档松手换气，喉咙一痒漏出一声呛咳——门外脚步瞬间死停！'
        : '门外脚步贴在门板上，急促喘息漏出了门缝——木门立刻遭到重踹！'
    overlay.querySelector('#ddSubBox').innerHTML = `
      <div class="dd-fail-title">暴露了！</div>
      <p>${msg}</p>
      <div class="mini-actions" style="margin-top:10px;">
        <button type="button" class="mini-btn" id="ddRetryBtn">再试一次</button>
        <button type="button" class="mini-btn accent" id="ddFailEndBtn">继续剧情（进入结局三：局中人）</button>
      </div>
    `
    overlay.querySelector('#ddRetryBtn').onclick = () => {
      sound?.play?.('click')
      retryCleanup = runDarkDoorHold({ overlay, sound, onSurvive, onCaught })
    }
    overlay.querySelector('#ddFailEndBtn').onclick = () => {
      sound?.play?.('click')
      onCaught?.(reason)
    }
  }

  function loop(now) {
    if (done) return
    const dt = Math.min(0.08, (now - lastT) / 1000)
    lastT = now
    elapsed = Math.min(TOTAL, elapsed + dt)

    const wave = currentWave(elapsed)
    const coming = upcomingWave(elapsed)
    const danger = Boolean(wave)

    triggerBeats(elapsed)

    if (holding) {
      breath = Math.max(0, breath - (dt / MAX_HOLD_SEC) * 100)
      exposure = Math.max(0, exposure - dt * 36)
    } else {
      breath = Math.min(100, breath + dt * 62)
      if (danger) exposure = Math.min(100, exposure + dt * 66)
      else exposure = Math.max(0, exposure - dt * 18)
    }

    const left = Math.max(0, TOTAL - elapsed)
    clockEl.textContent = left.toFixed(1) + 's'
    playhead.style.left = (elapsed / TOTAL) * 100 + '%'
    breathBar.style.width = breath.toFixed(1) + '%'
    breathPct.textContent = Math.round(breath) + '%'
    expBar.style.width = exposure.toFixed(1) + '%'
    expPct.textContent = Math.round(exposure) + '%'

    stage.classList.toggle('danger', danger)
    stage.classList.toggle('safe-window', !danger && !coming && elapsed > 0.6)
    vig.style.opacity = String(0.32 + (1 - breath / 100) * 0.48 + (exposure / 100) * 0.25)

    const pScale = holding ? 0.92 : 1.06 + 0.08 * Math.sin(now * 0.008)
    pulseOuter.style.transform = `scale(${pScale.toFixed(3)})`
    pulseInner.style.transform = `scale(${(pScale * 0.88).toFixed(3)})`

    if (danger) {
      kickerEl.textContent = wave.label
      bigCueEl.textContent = holding ? '屏息中 · 别松手' : '快按住屏息！'
      subCueEl.textContent = holding ? '按紧伤口，纹丝不动' : '他们就在门外！立刻按住！'
    } else if (coming) {
      kickerEl.textContent = '脚步又回来了'
      bigCueEl.textContent = '准备按住屏息'
      subCueEl.textContent = '最后一口气，准备屏息'
    } else {
      kickerEl.textContent = '安全空档'
      bigCueEl.textContent = holding ? '快松手吸气！' : '轻声换气中…'
      subCueEl.textContent = holding ? '别死憋着，趁现在松手！' : '趁脚步挪开补满呼吸'
    }

    const beatGap = danger ? 520 : 880
    if (now - lastHeart > beatGap) {
      lastHeart = now
      sound?.play?.('heartbeat')
    }

    if (breath <= 0.1) return fail('air')
    if (exposure >= 100) return fail('noise')

    if (elapsed >= TOTAL) {
      done = true
      cleanup()
      sound?.setMuffle?.(false)
      sound?.tension?.(0.24)
      onSurvive?.()
      return
    }
    raf = requestAnimationFrame(loop)
  }

  return cleanup
}
