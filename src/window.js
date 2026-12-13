import { sound } from './sound.js'

// A translucent condensation layer sits over the live view through the glass.
// Remove it locally with a finger or the mouse, exposing the print underneath.
export function frostedWindow(reveal) {
  const fog = document.querySelector('#fog')
  const hand = document.querySelector('#print')
  const ice = fog.getContext('2d')
  const palm = hand.getContext('2d')
  const help = document.querySelector('#wipeHelp')
  const w = 540,
    h = 620
  fog.width = hand.width = w
  fog.height = hand.height = h
  const grain = (ctx, strength) => {
    const pixels = ctx.getImageData(0, 0, w, h)
    for (let i = 3; i < pixels.data.length; i += 4) {
      if (pixels.data[i]) pixels.data[i] = Math.max(0, pixels.data[i] - Math.random() * strength)
    }
    ctx.putImageData(pixels, 0, 0)
  }
  function mark(x, y, rx, ry, a) {
    palm.beginPath()
    palm.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)
    palm.fill()
  }
  palm.fillStyle = '#c1e7f4ca'
  palm.filter = 'blur(4px)'
  mark(261, 345, 103, 59, 0.11)
  mark(203, 405, 42, 81, -0.33)
  mark(306, 430, 52, 58, 0.42)
  mark(273, 472, 52, 29, 0.19)
  mark(365, 403, 79, 29, -0.65)
  mark(430, 344, 23, 36, 0.74)
  for (const [x, y, angle, length] of [
    [124, 190, -0.38, 107],
    [186, 114, -0.2, 162],
    [258, 69, -0.07, 207],
    [347, 117, 0.12, 172],
  ]) {
    for (let part = 0; part < 3; part++) {
      const dy = (length * part) / 3
      mark(x - Math.sin(angle) * dy, y + Math.cos(angle) * dy, 19, length * 0.154, angle)
    }
  }
  for (const [x, y, len] of [
    [176, 419, 76],
    [242, 477, 101],
    [326, 449, 42],
    [268, 209, 65],
    [344, 249, 43],
  ]) {
    mark(x, y + len / 2, 3, len / 2, 0)
    mark(x, y + len, 6, 9, 0)
  }
  grain(palm, 125)
  const frost = ice.createRadialGradient(270, 310, 85, 270, 310, 278)
  frost.addColorStop(0, '#5b8595')
  frost.addColorStop(0.55, '#547989fd')
  frost.addColorStop(1, '#4a737b00')
  ice.fillStyle = frost
  ice.fillRect(0, 0, w, h)
  grain(ice, 21)
  ice.globalCompositeOperation = 'destination-out'
  ice.lineCap = 'round'
  ice.lineWidth = 103
  ice.filter = 'blur(9px)'
  let last = null,
    done = false
  const wiped = new Set()
  const finish = () => {
    if (done) return
    done = true
    sound.play('heartbeat')
    help.textContent = '玻璃里面……有个手印。'
    fog.style.opacity = 0
    hand.style.opacity = 1
    help.onclick = reveal
  }
  function wipe(e) {
    const rect = fog.getBoundingClientRect()
    const x = ((e.clientX - rect.x) * w) / rect.width,
      y = ((e.clientY - rect.y) * h) / rect.height
    ice.beginPath()
    ice.moveTo(last?.x ?? x, last?.y ?? y)
    ice.lineTo(x, y)
    ice.stroke()
    last = { x, y }
    if (x > 84 && x < 455 && y > 40 && y < 547) wiped.add(Math.floor(x / 50) + ',' + Math.floor(y / 50))
    if (wiped.size >= 8) finish()
  }
  fog.onpointerdown = (e) => {
    if (done) {
      reveal()
      return
    }
    fog.setPointerCapture(e.pointerId)
    wipe(e)
  }
  fog.onpointermove = (e) => {
    if (fog.hasPointerCapture(e.pointerId) && !done) wipe(e)
  }
  fog.onlostpointercapture = () => (last = null)
  fog.style.opacity = 1
  hand.style.opacity = 0.54
  help.textContent = '拖动擦去雾气'
  help.onclick = finish
}
