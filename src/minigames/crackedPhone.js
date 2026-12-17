// Rebooted Minigame #4: Cracked Spare Phone from Beneath the Bloody Gauze (Act 3 Twist)
// Zero math quizzes, zero mechanic jargon!
// 1. Lockscreen shows K's chilling 02:18 preview + the physical red tag "0719" tied to the phone.
// 2. Unlocking reveals an unsent draft to 9021 with an 8s raw bloody voice memo + 12s darkroom video.

export function runCrackedPhone({
  overlay,
  sound,
  alreadyUnlocked = false,
  onUnlock,
  onFinish,
}) {
  overlay.hidden = false
  overlay.className = 'mg-overlay mg-cp'

  let unlocked = alreadyUnlocked
  let pin = ''
  let heardMemo = alreadyUnlocked
  let playingMemo = false
  let memoTimer = null
  let keyHandler = null

  const MEMO_BEATS = [
    { at: 0, line: '（旧机电流沙沙作响。急促喘息，撕开纱布的脆响）', sfx: 'gauzeTear' },
    { at: 0.08, line: '许川：「七月十九号，凌晨两点。」', sfx: null },
    { at: 0.24, line: '许川：「B3 泳馆暗房那单拍全了。老K的人堵在楼下，我挨了一刀，刚夺了刀逃回 704。」', sfx: 'heartbeat' },
    { at: 0.63, line: '许川：「机子藏进衣柜底板。要是我今晚没挺过去——把这段发给 9021。」', sfx: 'click' },
  ]
  const beatTimers = []

  function clearMemoTimers() {
    beatTimers.forEach((t) => clearTimeout(t))
    beatTimers.length = 0
    clearInterval(memoTimer)
    memoTimer = null
    playingMemo = false
    sound?.stopVoice?.()
  }

  function cleanup() {
    clearMemoTimers()
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
    overlay.querySelectorAll('video').forEach((v) => {
      v.pause()
      v.removeAttribute('src')
      v.load()
    })
    overlay.hidden = true
    overlay.className = ''
    overlay.replaceChildren()
  }

  function renderLockscreen() {
    overlay.innerHTML = `
      <div class="cp-device reboot" id="cpDev">
        <div class="cp-crack" aria-hidden="true"></div>
        <div class="cp-status">
          <span>4G · 信号 1 格 · 静音</span>
          <span>02:22 · 电量 11%</span>
        </div>

        <div class="cp-notif">
          <div class="cp-notif-head"><strong>未知号码 (K)</strong><span>02:18</span></div>
          <p>上面盯上 B3 了。两点半我的人上 704 清场。货不在，屋里的人留着也没用。</p>
        </div>

        <div class="cp-tag-strip">
          <span class="cp-red-tag">红塑料牌 · <strong>0719</strong></span>
          <small>拴在机身挂绳上，背面印着「夜城商业中心 · B3 泳馆」</small>
        </div>

        <div class="cp-lock-body">
          <div class="cp-dots" id="cpDots"><i></i><i></i><i></i><i></i></div>
          <div class="cp-error" id="cpErr">碎屏反光里，0、7、1、9 四个数字键沾着浅淡油印。</div>
          <div class="cp-pad">
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']
              .map((k) => {
                const smudge = ['0', '7', '1', '9'].includes(k) ? ' smudge-on' : ''
                const fn = k === '⌫' ? ' fn' : k === '✓' ? ' ok' : ''
                return `<button type="button" class="cp-key${smudge}${fn}" data-k="${k}">${k}</button>`
              })
              .join('')}
          </div>
        </div>
      </div>
    `

    const dots = Array.from(overlay.querySelectorAll('#cpDots i'))
    const errEl = overlay.querySelector('#cpErr')
    const dev = overlay.querySelector('#cpDev')

    function syncDots() {
      dots.forEach((d, i) => d.classList.toggle('filled', i < pin.length))
    }

    function submitPin() {
      if (pin.length < 4) return
      if (pin === '0719') {
        unlocked = true
        sound?.play?.('unlock')
        onUnlock?.()
        renderDraft()
        return
      }
      sound?.play?.('shock')
      dev.classList.remove('shake')
      void dev.offsetWidth
      dev.classList.add('shake')
      errEl.classList.add('bad')
      errEl.textContent = '不对。拴在机子上的红塑料牌写着 0719，试试这四位。'
      pin = ''
      syncDots()
    }

    function press(k) {
      if (k === '⌫') {
        pin = pin.slice(0, -1)
        sound?.play?.('click')
        syncDots()
        return
      }
      if (k === '✓') return submitPin()
      if (pin.length >= 4) return
      pin += k
      sound?.play?.('click')
      syncDots()
      if (pin.length === 4) setTimeout(submitPin, 160)
    }

    overlay.querySelectorAll('.cp-key').forEach((b) => {
      b.onclick = () => press(b.dataset.k)
    })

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

  function renderDraft() {
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
    overlay.innerHTML = `
      <div class="cp-device wide reboot">
        <div class="cp-status">
          <span>草稿箱 · 未发送</span>
          <span style="color:#ff8f94;">02:24 · 离两点半还剩 6 分钟</span>
        </div>

        <div class="cp-draft-wrap">
          <div class="cp-draft-to"><span>收件人</span><strong>9021</strong><em>待发送</em></div>

          <div class="cp-memo-card" id="cpMemoCard">
            <div class="cp-memo-top">
              <button type="button" class="cp-play-memo" id="cpPlayMemo">▶ 播放带血语音</button>
              <div class="cp-wave" id="cpWave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              <strong id="cpMemoTime">00:00 / 00:21</strong>
            </div>
            <div class="cp-memo-sub" id="cpMemoSub">
              ${
                heardMemo
                  ? '「机子藏进衣柜底板。要是我今晚没挺过去——把这段发给 9021。」'
                  : '一条 7 月 19 日凌晨 02:00 录下的受伤语音备忘。点开听。'
              }
            </div>
          </div>

          <div class="cp-video-card">
            <div class="cp-vid-head"><span>附件 · 0719_暗房原片.mp4（12 秒）</span><em>可随时点播</em></div>
            <video id="cpRawVid" playsinline muted loop controls preload="metadata" poster="n1-backstory.jpg" src="video/n1-v2-tape.mp4"></video>
          </div>
        </div>

        <div class="cp-desk-foot">
          <span class="cp-foot-note" id="cpFootNote">
            ${
              heardMemo
                ? '那把折刀不是他用来杀人的……走廊深处，电梯响了。'
                : '先点开那条受伤语音备忘。'
            }
          </span>
          <button type="button" class="mini-btn accent" id="cpDoneBtn" ${heardMemo ? '' : 'disabled'}>
            ${heardMemo ? '走廊电梯响了——快去门口看猫眼 →' : '听完语音后继续'}
          </button>
        </div>
      </div>
    `

    const playBtn = overlay.querySelector('#cpPlayMemo')
    const waveEl = overlay.querySelector('#cpWave')
    const timeEl = overlay.querySelector('#cpMemoTime')
    const subEl = overlay.querySelector('#cpMemoSub')
    const footEl = overlay.querySelector('#cpFootNote')
    const doneBtn = overlay.querySelector('#cpDoneBtn')

    const fmtSec = (sec) => {
      const s = Math.max(0, Math.floor(sec))
      return `00:${String(s).padStart(2, '0')}`
    }

    function finishMemo(totalSec = 21) {
      if (!playingMemo) return
      clearMemoTimers()
      waveEl.classList.remove('playing')
      timeEl.textContent = `${fmtSec(totalSec)} / ${fmtSec(totalSec)}`
      playBtn.textContent = '↻ 重听语音'
      heardMemo = true
      sound?.hardCut?.(640)
      beatTimers.push(setTimeout(() => sound?.play?.('ding'), 620))
      beatTimers.push(setTimeout(() => sound?.play?.('stepsApproach'), 1080))
      beatTimers.push(setTimeout(() => sound?.play?.('knock'), 1950))
      footEl.style.color = '#ffd2c8'
      footEl.textContent = '语音刚停，走廊电梯“叮”了一声——紧接着，704 门口响起三声极轻的敲门声！'
      doneBtn.disabled = false
      doneBtn.textContent = '攥紧旧手机，贴近门边看猫眼 →'
    }

    playBtn.onclick = () => {
      if (playingMemo) return
      clearMemoTimers()
      playingMemo = true
      waveEl.classList.add('playing')
      playBtn.textContent = '播放中…'
      sound?.play?.('click')
      sound?.play?.('gauzeTear')
      subEl.textContent = MEMO_BEATS[0].line

      let shownIdx = 0
      const startedAudio = sound?.speak?.('n1v_xc_memo', {
        filter: 'phone',
        onTimeUpdate: (cur, dur) => {
          if (!playingMemo) return
          const total = dur > 0 ? dur : 21
          timeEl.textContent = `${fmtSec(cur)} / ${fmtSec(total)}`
          const ratio = cur / total
          for (let i = shownIdx + 1; i < MEMO_BEATS.length; i++) {
            if (ratio >= MEMO_BEATS[i].at) {
              shownIdx = i
              subEl.textContent = MEMO_BEATS[i].line
              if (MEMO_BEATS[i].sfx) sound?.play?.(MEMO_BEATS[i].sfx)
            }
          }
        },
        onEnd: () => finishMemo(21),
      })

      if (!startedAudio) {
        const fallbackMs = 9200
        const startAt = performance.now()
        memoTimer = setInterval(() => {
          const s = Math.min(9, Math.floor((performance.now() - startAt) / 1000))
          timeEl.textContent = `${fmtSec(s)} / 00:09`
        }, 250)
        MEMO_BEATS.forEach((b) => {
          const t = setTimeout(() => {
            subEl.textContent = b.line
          }, b.at * fallbackMs)
          beatTimers.push(t)
        })
        beatTimers.push(setTimeout(() => finishMemo(9), fallbackMs))
      }
    }

    doneBtn.onclick = () => {
      if (!heardMemo) return
      sound?.play?.('click')
      cleanup()
      onFinish?.()
    }
  }

  if (unlocked) renderDraft()
  else renderLockscreen()

  return cleanup
}
