import { sound } from './sound.js'

// Tactile Mirror / Window Condensation Wipe
// Real back-and-forth wiping required — clicking the hint label NEVER skips the interaction!
export function frostedWindow(reveal, { mode = 'mirror' } = {}) {
  const wrap = document.querySelector('#wipe')
  const fog = document.querySelector('#fog')
  const hand = document.querySelector('#print')
  const help = document.querySelector('#wipeHelp')
  const ice = fog.getContext('2d')
  const under = hand.getContext('2d')
  const w = 720,
    h = 480
  fog.width = hand.width = w
  fog.height = hand.height = h
  wrap?.classList.toggle('mirror-mode', mode === 'mirror')

  const drawUnderlay = () => {
    under.clearRect(0, 0, w, h)
    if (mode === 'mirror') {
      const bg = new Image()
      bg.src = 'n1r-bath-blood.jpg'
      bg.onload = () => {
        under.drawImage(bg, 0, 0, w, h)
      }
      // Subtle cold fallback while image loads
      const g = under.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#1c2b35')
      g.addColorStop(1, '#0e171f')
      under.fillStyle = g
      under.fillRect(0, 0, w, h)
    } else {
      under.fillStyle = '#c1e7f4ca'
      under.filter = 'blur(4px)'
      under.beginPath()
      under.ellipse(w * 0.5, h * 0.52, 95, 65, 0.1, 0, Math.PI * 2)
      under.fill()
      under.filter = 'none'
    }
  }
  drawUnderlay()

  // Build dense steamed-glass condensation layer
  ice.globalCompositeOperation = 'source-over'
  ice.filter = 'none'
  ice.clearRect(0, 0, w, h)
  const frost = ice.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.62)
  frost.addColorStop(0, 'rgba(176, 206, 218, 0.96)')
  frost.addColorStop(0.6, 'rgba(122, 156, 170, 0.94)')
  frost.addColorStop(1, 'rgba(64, 92, 106, 0.92)')
  ice.fillStyle = frost
  ice.fillRect(0, 0, w, h)

  // Add steamed moisture grain and vertical condensation streaks
  for (let i = 0; i < 65; i++) {
    const sx = Math.random() * w
    const sy = Math.random() * h * 0.65
    const len = 35 + Math.random() * 110
    ice.strokeStyle = 'rgba(225, 245, 255, 0.18)'
    ice.lineWidth = 1.5 + Math.random() * 2
    ice.beginPath()
    ice.moveTo(sx, sy)
    ice.lineTo(sx + (Math.random() - 0.5) * 4, sy + len)
    ice.stroke()
  }

  ice.globalCompositeOperation = 'destination-out'
  ice.lineCap = 'round'
  ice.lineJoin = 'round'
  ice.lineWidth = 54
  ice.filter = 'blur(6px)'

  let last = null
  let done = false
  let lastSfx = 0
  const TARGET_CELLS = 28
  const wiped = new Set()

  const finish = () => {
    if (done) return
    done = true
    sound.play('heartbeat')
    fog.style.opacity = '0'
    hand.style.opacity = '1'
    help.classList.add('ready')
    help.textContent = mode === 'mirror' ? '瓷砖缝里……那是血？ 点击凑近看 →' : '看清了 · 点击继续 →'
    help.onclick = () => {
      sound.play('click')
      wrap?.classList.remove('mirror-mode')
      reveal()
    }
  }

  function wipe(e) {
    const rect = fog.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = ((e.clientX - rect.left) * w) / rect.width
    const y = ((e.clientY - rect.top) * h) / rect.height

    // Only register real dragging stroke distance so single taps never clear the mirror!
    if (last) {
      const dist = Math.hypot(x - last.x, y - last.y)
      if (dist < 4) return
      ice.beginPath()
      ice.moveTo(last.x, last.y)
      ice.lineTo(x, y)
      ice.stroke()
      const steps = Math.max(1, Math.ceil(dist / 16))
      for (let s = 1; s <= steps; s++) {
        const px = last.x + ((x - last.x) * s) / steps
        const py = last.y + ((y - last.y) * s) / steps
        if (px > 48 && px < w - 48 && py > 36 && py < h - 36) {
          wiped.add(Math.floor(px / 44) + ',' + Math.floor(py / 44))
        }
      }
      const now = performance.now()
      if (now - lastSfx > 155) {
        lastSfx = now
        sound.play('wipe')
      }
      const pct = Math.min(100, Math.round((wiped.size / TARGET_CELLS) * 100))
      help.textContent = `按住镜面来回擦去水汽（${pct}%）`
      if (wiped.size >= TARGET_CELLS) finish()
    }
    last = { x, y }
  }

  fog.oncontextmenu = (e) => e.preventDefault()
  fog.onpointerdown = (e) => {
    if (done) {
      sound.play('click')
      wrap?.classList.remove('mirror-mode')
      reveal()
      return
    }
    e.preventDefault()
    fog.setPointerCapture(e.pointerId)
    const rect = fog.getBoundingClientRect()
    last = {
      x: ((e.clientX - rect.left) * w) / rect.width,
      y: ((e.clientY - rect.top) * h) / rect.height,
    }
  }
  fog.onpointermove = (e) => {
    if (fog.hasPointerCapture(e.pointerId) && !done) wipe(e)
  }
  fog.onpointerup = () => (last = null)
  fog.onlostpointercapture = () => (last = null)

  fog.style.opacity = '1'
  hand.style.opacity = '1'
  help.classList.remove('ready')
  help.textContent = mode === 'mirror' ? '镜子全是水汽，按住来回擦开看看（0%）' : '按住来回擦去玻璃雾气（0%）'
  // Explicitly DO NOT bind finish() to help.onclick — wiping must be genuinely performed!
  help.onclick = () => {
    if (done) return
    sound.play('click')
    help.textContent = '直接在上方镜面上按住拖动、来回擦拭！'
  }
}
