// Module 4 (Rebuilt): 16-Second Visual-First Doorway Hold-Breath Survival
// Features:
// - Visual Threat Timeline Radar (3 Red Danger Waves + 2 Cyan Breath Windows — zero reading needed!)
// - Animated Door Crack (moving boot silhouettes, blinding flashlight sweep, violent metallic doorknob wrench)
// - Unmistakable giant 2-4 char status cues: RED "按住屏息！" vs CYAN "松手换气！"

export function runDarkDoorHold({
  overlay,
  sound,
  composureBonus = false, // Captured Old K's dual-frame tape (+22% lung endurance)
  onSurvive,
  onCaught,
}) {
  overlay.classList.add('theater-mode')
  overlay.hidden = false

  const TOTAL = 16.0
  // 3 distinct escalating waves with 2 short, unmistakable breath windows
  const WAVES = [
    { start: 1.2, end: 5.2, label: '拍门盘查', type: 'knock' },
    { start: 7.2, end: 10.6, label: '手电扫缝', type: 'flash' },
    { start: 12.1, end: 15.2, label: '拧动门把！', type: 'handle' },
  ]
  const MAX_HOLD_SEC = composureBonus ? 7.8 : 6.4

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
      <img class="dd-bg" src="/n1-ep-door.jpg" alt="熄灯后的 704 门后" />
      <div class="dd-vignette" id="ddVig"></div>

      <!-- Visual Doorway Threat Layer: Animated Handle + Under-door Light Crack + Boots + Flashlight -->
      <div class="dd-handle-box" id="ddHandleBox" aria-hidden="true">
        <div class="dd-lock-plate">
          <div class="dd-cylinder"><i></i></div>
          <div class="dd-lever" id="ddLever"></div>
        </div>
        <span class="dd-handle-tag" id="ddHandleTag">新换锁芯 · 已反锁</span>
      </div>

      <div class="dd-door-crack" id="ddCrack" aria-hidden="true">
        <div class="dd-crack-glow"></div>
        <div class="dd-crack-boots" id="ddBoots"><i></i><i></i></div>
        <div class="dd-crack-beam" id="ddBeam"></div>
      </div>

      <!-- Top HUD: Visual Threat Wave Radar + Breath & Exposure Bars -->
      <header class="dd-top">
        <div class="dd-radar-head">
          <span class="dd-radar-title">门外威胁预警轨（红区=按住屏息 · 青区=松手换气）</span>
          <strong id="ddClock">16.0s</strong>
        </div>
        <div class="dd-wave-track" id="ddWaveTrack">
          ${waveBlocksHtml}
          <div class="dd-wave-playhead" id="ddPlayhead"></div>
        </div>
        <div class="dd-meters">
          <div class="dd-meter">
            <div class="dd-meter-lbl">
              <span>肺部余气 ${composureBonus ? '★镇定加成' : ''}</span>
              <b id="ddBreathPct">100%</b>
            </div>
            <div class="dd-bar-track"><i id="ddBreathBar" class="cyan"></i></div>
          </div>
          <div class="dd-meter">
            <div class="dd-meter-lbl">
              <span>暴露风险</span>
              <b id="ddExpPct">0%</b>
            </div>
            <div class="dd-bar-track"><i id="ddExpBar" class="red"></i></div>
          </div>
        </div>
      </header>

      <!-- Center: Unmistakable Giant Action Ring -->
      <div class="dd-center" id="ddCenter">
        <div class="dd-pulse-outer" id="ddPulseOuter"></div>
        <div class="dd-pulse-inner" id="ddPulseInner"></div>
        <button type="button" class="dd-hold-btn" id="ddHoldBtn">
          <em class="dd-state-kicker" id="ddKicker">熄灯屏息生存 · 16 秒</em>
          <strong id="ddBigCue">按住屏幕 / 空格 开始躲藏</strong>
          <span id="ddSubCue">红灯逼近时死按不松 ｜ 绿灯空档立刻松手吸气</span>
        </button>
      </div>

      <!-- Bottom: Single Crisp Short-Drama Subtitle -->
      <div class="dd-sub-box" id="ddSubBox">
        <p id="ddCaption">咔哒——你反手合上 704 防盗门拨死暗栓。门外急促脚步已拐进走廊！</p>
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

  function currentWave(t) {
    return WAVES.find((w) => t >= w.start && t < w.end) || null
  }
  function upcomingWave(t) {
    return WAVES.find((w) => w.start > t && w.start - t <= 0.9) || null
  }

  function setHolding(v) {
    if (done) return
    if (v && !started) {
      started = true
      sound.play('cabinet')
      sound.tension(0.96)
      lastT = performance.now()
      raf = requestAnimationFrame(loop)
    }
    if (started && !v && holding) {
      // Soft breath-in cue when releasing during safe window
      if (!currentWave(elapsed)) sound.play('click')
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

  function shakeDoor() {
    stage.classList.remove('shake')
    void stage.offsetWidth
    stage.classList.add('shake')
  }

  function triggerBeats(t) {
    if (t >= 1.0 && beatStage < 0) {
      beatStage = 0
      sound.play('step')
      sound.speak('n1_e1_1')
      boots.classList.add('show')
      capEl.textContent = '门外打手：「停！门垫上有把湿伞，刚滴的水——拍门看看！」'
    } else if (t >= 2.6 && beatStage < 1) {
      beatStage = 1
      sound.play('knock')
      shakeDoor()
      capEl.textContent = '咚！咚！咚！铁拳狠狠砸在防盗门板上，门框震得簌簌发抖！'
    } else if (t >= 5.2 && beatStage < 2) {
      beatStage = 2
      capEl.textContent = '门外脚步错开半步低声嘀咕……趁这两秒空档【立刻松手】轻吸一口气！'
    } else if (t >= 7.2 && beatStage < 3) {
      beatStage = 3
      sound.play('step')
      beam.classList.add('sweep')
      capEl.textContent = '刷——刺眼手电强光贴着门缝底端横扫进来！紧贴墙角屏死呼吸！'
    } else if (t >= 10.6 && beatStage < 4) {
      beatStage = 4
      beam.classList.remove('sweep')
      capEl.textContent = '强光移开一秒——快松手补满最后一口气，门外还没走！'
    } else if (t >= 12.1 && beatStage < 5) {
      beatStage = 5
      sound.play('shock')
      sound.speak('n1_e1_2')
      shakeDoor()
      handleBox.classList.add('wrenching')
      handleTag.textContent = '⚠ 门把被暴力下压！'
      beam.classList.add('sweep')
      stage.classList.add('intimate')
      capEl.textContent = '咔哒！门把手被猛地往下拧动！黑暗中许川掌心轻覆你唇瓣：「别抖……你的新锁救了咱俩。」'
    } else if (t >= 13.7 && beatStage < 6) {
      beatStage = 6
      sound.play('click')
      shakeDoor()
    } else if (t >= 15.2 && beatStage < 7) {
      beatStage = 7
      sound.play('step')
      sound.speak('n1_e1_3')
      boots.classList.remove('show')
      beam.classList.remove('sweep')
      handleBox.classList.remove('wrenching')
      handleTag.textContent = '✓ 新锁纹丝未动'
      capEl.textContent = '门外骂声远去：「黑灯瞎火锁也拧不开，去车库堵！」——撑住了！'
    }
  }

  function fail(reason) {
    if (done) return
    done = true
    cleanup()
    sound.play('shock')
    stage.classList.add('caught')
    handleBox.classList.remove('wrenching')
    const msg =
      reason === 'air'
        ? '你一直憋着没在青色空档松手换气，肺部灼痛忍不住发出一声呛咳——门外脚步瞬间死停！'
        : '红区威胁正压在门外，急促的喘息声漏出了门缝——门外立刻响起暴喝，铁门遭重撞！'
    overlay.querySelector('#ddSubBox').innerHTML = `
      <div class="dd-fail-title">⚠ 躲藏暴露！</div>
      <p>${msg}</p>
      <div class="mini-actions" style="margin-top:10px;">
        <button type="button" class="mini-btn" id="ddRetryBtn">再试一次（红区按住屏息 · 青区松手吸气）</button>
        <button type="button" class="mini-btn accent" id="ddFailEndBtn">防线失守 · 进入结局一《局中人》</button>
      </div>
    `
    overlay.querySelector('#ddRetryBtn').onclick = () => {
      sound.play('click')
      retryCleanup = runDarkDoorHold({ overlay, sound, composureBonus, onSurvive, onCaught })
    }
    overlay.querySelector('#ddFailEndBtn').onclick = () => {
      sound.play('click')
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
      exposure = Math.max(0, exposure - dt * 34)
    } else {
      breath = Math.min(100, breath + dt * 58)
      if (danger) {
        exposure = Math.min(100, exposure + dt * 62)
      } else {
        exposure = Math.max(0, exposure - dt * 28)
      }
    }

    // Heartbeat thump
    const beatMs = wave?.type === 'handle' ? 420 : danger ? 560 : 920
    if (now - lastHeart > beatMs) {
      lastHeart = now
      sound.play('heartbeat')
      pulseOuter.classList.remove('beat')
      void pulseOuter.offsetWidth
      pulseOuter.classList.add('beat')
    }
    pulseInner.style.transform = `scale(${holding ? 0.96 : 1.18})`

    // Update HUD
    const rem = Math.max(0, TOTAL - elapsed)
    clockEl.textContent = rem.toFixed(1) + 's'
    playhead.style.left = (elapsed / TOTAL) * 100 + '%'
    breathBar.style.width = breath + '%'
    breathBar.classList.toggle('low', breath < 28)
    breathPct.textContent = Math.round(breath) + '%'
    expBar.style.width = exposure + '%'
    expPct.textContent = Math.round(exposure) + '%'

    vig.classList.toggle('danger', danger && !holding)
    vig.classList.toggle('low-air', breath < 28)
    vig.classList.toggle('safe-breath', !danger && elapsed >= 5.2 && elapsed < 15.2)

    holdBtn.classList.remove('mode-danger', 'mode-safe', 'mode-warn')
    if (elapsed >= 15.2) {
      holdBtn.classList.add('mode-safe')
      kickerEl.textContent = '✓ 危机解除'
      bigCueEl.textContent = '追兵撤离楼道！'
      subCueEl.textContent = '门后只剩两颗撞得震耳欲聋的心跳…'
    } else if (danger) {
      holdBtn.classList.add('mode-danger')
      kickerEl.textContent =
        wave.type === 'handle' ? '🔴 终极威胁 · 门把被拧' : `🔴 危险 · ${wave.label}`
      bigCueEl.textContent = holding ? '屏息稳住！别松手' : '⚠️ 立刻按住屏息！'
      subCueEl.textContent = holding
        ? breath < 28
          ? '快撑过这波红区，一进青区立刻松手！'
          : '贴紧门后与他心跳同频，纹丝不动…'
        : '按住画面任意处或长按空格 Space！'
    } else if (elapsed < 1.2) {
      holdBtn.classList.add('mode-warn')
      kickerEl.textContent = '⚠ 脚步贴近 704'
      bigCueEl.textContent = '准备按住屏息！'
      subCueEl.textContent = '红区马上撞上防盗门'
    } else {
      holdBtn.classList.add(coming ? 'mode-warn' : 'mode-safe')
      kickerEl.textContent = coming ? `⚠ 下一波【${coming.label}】即将袭来！` : '🟢 短暂安全空档'
      bigCueEl.textContent = holding ? '💨 快松手吸一口气！' : '✓ 正在极轻换气…'
      subCueEl.textContent = coming
        ? '准备立刻重新按住屏息！'
        : `肺部余气恢复中（${Math.round(breath)}%）`
    }

    if (exposure >= 100) return fail('noise')
    if (breath <= 0) return fail('air')
    if (elapsed >= TOTAL) {
      done = true
      cleanup()
      sound.play('unlock')
      onSurvive?.({ perfect: exposure < 15 })
      return
    }
    raf = requestAnimationFrame(loop)
  }

  return cleanup
}
