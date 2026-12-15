// Module 2 (Upgraded): SIMULACRA Cracked Phone with Glare-Reveal Smudges + 2-Frame CCTV Forensic Capture
// Phase A: 3x4 cracked keypad; toggle [🔦 斜光看指纹] to reveal oily smudge sheen on digits 1,9,0,4.
// Phase B: 3 apps ([加密短信], [9021 草稿], [暗室偷拍原片]); scrub/capture BOTH real high-evidence windows on the 15s tape to synthesize the Golden Trump Card!

export function runCrackedPhone({
  overlay,
  sound,
  alreadyUnlocked = false,
  alreadyCaptured = false,
  hasPhotoClue = false,
  initialTab = 'sms',
  exitLabel = '握紧旧手机，留神门外动静 →',
  onUnlock,
  onWrongPin,
  onCaptureFrame,
  onFinish,
  onBackToRoom,
}) {
  overlay.classList.remove('theater-mode')
  overlay.hidden = false

  let unlocked = alreadyUnlocked
  let pin = ''
  let glareOn = false
  let activeTab = initialTab
  let readSms = alreadyUnlocked
  let readDraft = alreadyUnlocked
  let openedTape = alreadyCaptured || initialTab === 'tape'
  // 2 exact real windows in n1-v2-tape.mp4 (duration ~15.1s)
  let capDeal = alreadyCaptured // 01.0s .. 08.5s: Old K cash stacks + open black ledger + open silver briefcase
  let capFace = alreadyCaptured // 10.8s .. 15.1s: Guard staring straight into door crack + Old K face alert
  let keyHandler = null

  const allCaptured = () => capDeal && capFace

  function cleanup() {
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
    overlay.querySelectorAll('video').forEach((v) => {
      v.pause()
      v.removeAttribute('src')
      v.load()
    })
  }

  function renderLockscreen() {
    overlay.innerHTML = `
      <div class="cp-device ${glareOn ? 'glare-on' : ''}" id="cpDev">
        <div class="cp-crack" aria-hidden="true"></div>
        <div class="cp-glare-beam" aria-hidden="true"></div>
        <div class="cp-status">
          <span>XC-704 · 加密工作机</span>
          <span>电量 14% ⚡</span>
        </div>
        <div class="cp-lock-body">
          <div class="cp-lock-head">
            <h3>🔒 输入 4 位锁屏密码</h3>
            <button type="button" class="cp-glare-btn ${glareOn ? 'on' : ''}" id="cpGlareBtn">
              🔦 ${glareOn ? '关闭斜光' : '斜光看指纹'}
            </button>
          </div>
          <p class="cp-lock-hint">备忘提示：<strong>B3 柜号末两位 ＋ 房号末两位</strong></p>
          <div class="cp-dots" id="cpDots"><i></i><i></i><i></i><i></i></div>
          <div class="cp-error" id="cpErr">${
            hasPhotoClue
              ? '可打开右上角「斜光看指纹」检查常用按键反光，再结合线索推算顺序'
              : '还没凑齐数字？可先退回房间查床头旧书/搬家纸箱里的 B3 柜号'
          }</div>
          <div class="cp-pad" id="cpPad">
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']
              .map((k) => {
                const smudge = ['1', '9', '0', '4'].includes(k) ? ' smudge' : ''
                const fn = k === '⌫' ? ' fn' : k === '✓' ? ' ok' : ''
                return `<button type="button" class="cp-key${smudge}${fn}" data-k="${k}">${k}</button>`
              })
              .join('')}
          </div>
          <div class="cp-lock-foot">
            <button type="button" class="mini-btn secondary" id="cpBackBtn" style="padding:7px 14px;font-size:12.5px;">先退回房间找线索</button>
          </div>
        </div>
      </div>
    `

    const dots = Array.from(overlay.querySelectorAll('#cpDots i'))
    const errEl = overlay.querySelector('#cpErr')
    const dev = overlay.querySelector('#cpDev')
    const glareBtn = overlay.querySelector('#cpGlareBtn')

    glareBtn.onclick = () => {
      glareOn = !glareOn
      sound.play('click')
      dev.classList.toggle('glare-on', glareOn)
      glareBtn.classList.toggle('on', glareOn)
      glareBtn.textContent = glareOn ? '🔦 关闭斜光' : '🔦 斜光看指纹'
      if (glareOn) {
        errEl.classList.remove('bad')
        errEl.textContent = '斜光下，按键 1、4、9、0 表面浮现出反复按压留下的淡蓝指纹反光！'
      }
    }

    function syncDots() {
      dots.forEach((d, i) => d.classList.toggle('filled', i < pin.length))
    }

    function submitPin() {
      if (pin.length < 4) return
      if (pin === '1904') {
        unlocked = true
        sound.play('unlock')
        onUnlock?.()
        renderDesktop()
        return
      }
      sound.play('shock')
      dev.classList.remove('shake')
      void dev.offsetWidth
      dev.classList.add('shake')
      errEl.classList.add('bad')
      errEl.textContent =
        pin === '0719'
          ? '密码错误！只要「B3 柜号末两位 (19)」拼上「房号末两位 (04)」！'
          : '密码错误！提示：0719 柜末两位 ＋ 704 房号末两位（也可开斜光看指纹）'
      pin = ''
      syncDots()
      onWrongPin?.()
    }

    function press(k) {
      if (k === '⌫') {
        pin = pin.slice(0, -1)
        sound.play('click')
        syncDots()
        return
      }
      if (k === '✓') {
        submitPin()
        return
      }
      if (pin.length >= 4) return
      pin += k
      sound.play('click')
      syncDots()
      if (pin.length === 4) setTimeout(submitPin, 160)
    }

    overlay.querySelectorAll('.cp-key').forEach((b) => {
      b.onclick = () => press(b.dataset.k)
    })
    overlay.querySelector('#cpBackBtn').onclick = () => {
      sound.play('click')
      cleanup()
      onBackToRoom?.()
    }

    if (keyHandler) window.removeEventListener('keydown', keyHandler)
    keyHandler = (e) => {
      if (unlocked) return
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        press(e.key)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        press('⌫')
      } else if (e.key === 'Enter') {
        e.preventDefault()
        press('✓')
      }
    }
    window.addEventListener('keydown', keyHandler)
  }

  function renderDesktop() {
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
    overlay.innerHTML = `
      <div class="cp-device wide">
        <div class="cp-status">
          <span>XC-704 · 已解锁（双端加密同步）</span>
          <span style="color:#ff868c;">⚠ 02:30 夺命死限逼近</span>
        </div>
        <nav class="cp-tabs" id="cpTabs">
          <button type="button" data-tab="sms" class="active">📨 加密短信 <em id="bSms">3</em></button>
          <button type="button" data-tab="draft">📝 9021 草稿 <em id="bDraft">1</em></button>
          <button type="button" data-tab="tape">🎬 暗室原片取证 <em id="bTape">${allCaptured() ? '✓' : '0/2'}</em></button>
        </nav>
        <div class="cp-screen" id="cpScreen"></div>
        <div class="cp-desk-foot">
          <span class="cp-foot-note" id="cpFootNote">
            ${
              allCaptured()
                ? '★ 已合成【老K 暗室双帧铁证】——猫眼对峙解锁黄金王牌 + 门后躲藏获得镇定加成！'
                : '刑侦提示：按顺序看完【9021 草稿】与【暗室原片取证】，可解锁猫眼终极黄金王牌！'
            }
          </span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="mini-btn secondary" id="cpSkipBtn" style="padding:8px 12px;font-size:12px;">先收起</button>
            <button type="button" class="mini-btn accent" id="cpExitBtn" style="padding:10px 18px;font-size:13.5px;">
              ${exitLabel}
            </button>
          </div>
        </div>
      </div>
    `

    const screen = overlay.querySelector('#cpScreen')
    const tabs = Array.from(overlay.querySelectorAll('#cpTabs button'))
    const footNote = overlay.querySelector('#cpFootNote')
    const exitBtn = overlay.querySelector('#cpExitBtn')
    const skipBtn = overlay.querySelector('#cpSkipBtn')

    function syncPrimaryCta() {
      if (!exitBtn) return
      if (!readDraft) {
        exitBtn.textContent = '下一步：查 9021 专线草稿箱 ›'
        exitBtn.classList.remove('accent')
        if (skipBtn) skipBtn.hidden = false
      } else if (!openedTape) {
        exitBtn.textContent = '下一步：播放暗室偷拍原片 (15s) ›'
        exitBtn.classList.remove('accent')
        if (skipBtn) skipBtn.hidden = false
      } else {
        exitBtn.textContent = exitLabel
        exitBtn.classList.add('accent')
        if (skipBtn) skipBtn.hidden = true
      }
    }

    function updateBadges() {
      const bSms = overlay.querySelector('#bSms')
      const bDraft = overlay.querySelector('#bDraft')
      const bTape = overlay.querySelector('#bTape')
      if (bSms && readSms) bSms.classList.add('done')
      if (bDraft && readDraft) bDraft.classList.add('done')
      const count = (capDeal ? 1 : 0) + (capFace ? 1 : 0)
      if (bTape) {
        bTape.textContent = count === 2 ? '✓' : `${count}/2`
        bTape.classList.toggle('done', count === 2)
      }
      if (allCaptured() && footNote) {
        footNote.textContent =
          '★ 已合成【老K 暗室双帧铁证】——猫眼对峙解锁黄金王牌 + 门后躲藏获得镇定加成！'
        footNote.style.color = '#84f5c6'
      }
      syncPrimaryCta()
    }

    function openTab(tab) {
      activeTab = tab
      overlay.querySelectorAll('video').forEach((v) => v.pause())
      tabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab))

      if (tab === 'sms') {
        readSms = true
        sound.speak('n1_spot_phone')
        screen.innerHTML = `
          <div class="cp-verdict">⚠ 02:30 夺命死限 · 老K 的人马上就到兰庭公寓 704！</div>
          <div class="cp-sms-list">
            <div class="cp-sms">
              <div class="cp-sms-meta"><strong>老K（加密中继）</strong><span>02:05</span></div>
              <p>货还在 <b>704</b> 吗？条子最近在暗查 <b>B3 泳馆</b> 那条线，那边迟早停业清场。<b>02:30 前把 0719 的交易录像和账本交出来</b>，不然我们亲自上楼找人。</p>
            </div>
            <div class="cp-sms">
              <div class="cp-sms-meta"><strong>老K（加密中继）</strong><span>02:11</span></div>
              <p>别想着拿退租当幌子拖时间。我们查过物业，你上周仓促搬走根本没把东西带出去。</p>
            </div>
            <div class="cp-sms urgent">
              <div class="cp-sms-meta"><strong>老K（加密中继）</strong><span>02:14</span></div>
              <p>别装死，眼线刚看见你冒雨回了兰庭公寓。<b>02:30 见不到东西，老规矩办。</b></p>
            </div>
          </div>
          <div class="cp-inline-act">
            <button type="button" class="mini-btn" id="goDraftBtn" style="padding:9px 16px;font-size:13px;">去查【9021 专线草稿箱】›</button>
          </div>
        `
        screen.querySelector('#goDraftBtn').onclick = () => {
          sound.play('click')
          openTab('draft')
        }
      } else if (tab === 'draft') {
        readDraft = true
        screen.innerHTML = `
          <div class="cp-verdict cyan">📝 未发送举报名单 · 许川并不是老K 同伙，他在暗中搜证！</div>
          <div class="cp-draft-card">
            <div class="cp-draft-row"><span>收件专线：</span><strong>9021 加密专线（待发送）</strong></div>
            <div class="cp-draft-row"><span>主题：</span><strong>夜城地下洗钱与涉毒核心名单及现场录像</strong></div>
            <p class="cp-draft-body">
              已拿到「夜城地下洗钱与涉毒」完整现场录像与核心人员名单，暂藏 <b>704</b> 衣柜旧机。<br/>
              今晚若我失联，<b>B3 泳馆 0719 柜</b> 暗格留有另一条线与备用线索。<br/>
              —— <b>X.C.</b>
            </p>
            <button type="button" class="cp-attach" id="openTapeFromDraft">
              <img src="/n1-backstory.jpg" alt="偷拍录像缩略图" />
              <div>
                <strong>📎 ENCRYPTED_0719.MP4（15 秒暗室偷拍原片）</strong>
                <span>点进原片，在 2 个高能红峰区定格抓拍【账本交易】与【正脸惊觉】双帧铁证 ›</span>
              </div>
            </button>
          </div>
        `
        screen.querySelector('#openTapeFromDraft').onclick = () => {
          sound.play('click')
          openTab('tape')
        }
      } else {
        openedTape = true
        sound.speak('n1_tape_1')
        screen.innerHTML = `
          <div class="cp-tape-wrap">
            <div class="cp-tape-stage">
              <video id="cpVid" playsinline muted loop preload="auto" poster="/n1-backstory.jpg" src="/video/n1-v2-tape.mp4"></video>
              <div class="cp-tape-rec"><i></i><span>REC · CAM-RAW · 0719</span><strong id="cpTime">00:00.0 / 00:15.1</strong></div>
              <div class="cp-tape-flash" id="cpFlash"></div>
            </div>
            <div class="cp-scrub-box">
              <div class="cp-wave-marks" aria-hidden="true">
                <span class="cp-peak ${capDeal ? 'done' : ''}" id="pkDeal" style="left:8%;width:48%;">峰区 ① 账本现钞交接</span>
                <span class="cp-peak ${capFace ? 'done' : ''}" id="pkFace" style="left:72%;width:27%;">峰区 ② 正脸惊觉逼近</span>
              </div>
              <div class="cp-scrub-row">
                <button type="button" class="mini-btn secondary" id="cpPlayBtn" style="padding:6px 12px;font-size:12.5px;">暂停</button>
                <input type="range" id="cpScrub" min="0" max="15.1" step="0.1" value="0" />
                <button type="button" class="mini-btn accent" id="cpSnapBtn" style="padding:7px 14px;font-size:13px;">📷 定格抓拍当前帧</button>
              </div>
            </div>
            <div class="cp-chips">
              <div class="cp-chip ${capDeal ? 'done' : ''}" id="chipDeal">${capDeal ? '✓ 帧① 账本与敞开银箱交易铁证' : '○ 帧① 01.2s–08.5s：推现钞核对账本'}</div>
              <div class="cp-chip ${capFace ? 'done' : ''}" id="chipFace">${capFace ? '✓ 帧② 老K 抬头正脸与保镖逼近' : '○ 帧② 10.8s–15.1s：惊觉直视门缝'}</div>
            </div>
            <div class="cp-tape-status ${allCaptured() ? 'captured' : ''}" id="cpTapeStatus">
              ${
                allCaptured()
                  ? '★ 双帧刑侦铁证已合成！猫眼对峙解锁黄金王牌证物，门后屏息躲藏获得镇定加成！'
                  : '拖动或播放进度条，分别在上方两个【高能红峰区间】按下「定格抓拍」，锁定完整交易与正脸铁证！'
              }
            </div>
          </div>
        `
        const vid = screen.querySelector('#cpVid')
        const timeEl = screen.querySelector('#cpTime')
        const scrub = screen.querySelector('#cpScrub')
        const playBtn = screen.querySelector('#cpPlayBtn')
        const snapBtn = screen.querySelector('#cpSnapBtn')
        const statusEl = screen.querySelector('#cpTapeStatus')
        const flash = screen.querySelector('#cpFlash')
        const pkDeal = screen.querySelector('#pkDeal')
        const pkFace = screen.querySelector('#pkFace')
        const chipDeal = screen.querySelector('#chipDeal')
        const chipFace = screen.querySelector('#chipFace')

        vid.play().catch(() => {})
        vid.ontimeupdate = () => {
          const d = vid.duration || 15.1
          scrub.max = d.toFixed(1)
          scrub.value = vid.currentTime.toFixed(1)
          timeEl.textContent = `00:${vid.currentTime.toFixed(1).padStart(4, '0')} / 00:${d.toFixed(1).padStart(4, '0')}`
        }
        scrub.oninput = () => {
          vid.currentTime = Number(scrub.value)
        }
        playBtn.onclick = () => {
          if (vid.paused) {
            vid.play().catch(() => {})
            playBtn.textContent = '暂停'
          } else {
            vid.pause()
            playBtn.textContent = '播放'
          }
        }
        snapBtn.onclick = () => {
          const t = vid.currentTime
          const hitDeal = t >= 1.0 && t <= 8.6
          const hitFace = t >= 10.6
          if (!hitDeal && !hitFace) {
            sound.play('click')
            statusEl.classList.remove('captured')
            statusEl.textContent =
              '⚠ 这一秒恰好是合箱过渡帧！请把进度条拖入前段【账本交接 (1–8.5s)】或尾段【正脸惊觉 (10.8–15s)】红峰区间再按快门！'
            return
          }
          vid.pause()
          playBtn.textContent = '继续播放'
          flash.classList.remove('pop')
          void flash.offsetWidth
          flash.classList.add('pop')
          sound.play('unlock')
          if (hitDeal) {
            capDeal = true
            pkDeal.classList.add('done')
            chipDeal.classList.add('done')
            chipDeal.textContent = '✓ 帧① 账本与敞开银箱交易铁证'
          }
          if (hitFace) {
            capFace = true
            pkFace.classList.add('done')
            chipFace.classList.add('done')
            chipFace.textContent = '✓ 帧② 老K 抬头正脸与保镖逼近'
          }
          if (allCaptured()) {
            statusEl.classList.add('captured')
            statusEl.textContent =
              '★ 双帧刑侦铁证已合成！交易现钞 + 老K 正脸 + 保镖逼近铁证齐全——猫眼黄金王牌与门后镇定加成已解锁！'
            onCaptureFrame?.({ time: t, perfect: true })
          } else {
            statusEl.textContent = capDeal
              ? '✓ 帧① 交易账本已锁定！请把进度条拉到后段 11 秒以后，抓拍老K 抬头正脸与保镖逼近的帧②！'
              : '✓ 帧② 惊觉正脸已锁定！请把进度条拉回前段 2–8 秒，抓拍老K 推现钞核对账本的帧①！'
          }
          updateBadges()
        }
      }
      updateBadges()
    }

    tabs.forEach((b) => {
      b.onclick = () => {
        sound.play('click')
        openTab(b.dataset.tab)
      }
    })
    function doExit() {
      sound.play('click')
      sound.stopVoice()
      cleanup()
      onFinish?.({ captured: allCaptured() })
    }
    if (skipBtn) skipBtn.onclick = doExit
    exitBtn.onclick = () => {
      if (!readDraft) {
        sound.play('click')
        openTab('draft')
        return
      }
      if (!openedTape) {
        sound.play('click')
        openTab('tape')
        return
      }
      doExit()
    }

    openTab(activeTab)
  }

  if (unlocked) renderDesktop()
  else renderLockscreen()

  return cleanup
}
