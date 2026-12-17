import * as T from 'three'
import { buildRoom } from './room.js'
import { buildPool } from './pool.js'
import { apartment, deck, water, blocked, path } from './navigation.js'
import { sound } from './sound.js'

const clamp = T.MathUtils.clamp
const $ = (id) => document.getElementById(id)
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const near = (a, b, t) => a + (b - a) * t

function disposeScene(scene) {
  const resources = new Set()
  function texture(value) {
    if (value?.isTexture) resources.add(value)
  }
  texture(scene.background)
  texture(scene.environment)
  scene.traverse((obj) => {
    if (obj.geometry) resources.add(obj.geometry)
    if (obj.isInstancedMesh) resources.add(obj)
    if (obj.shadow) resources.add(obj.shadow)
    if (!obj.material) return
    for (const mat of [obj.material].flat()) {
      if (resources.has(mat)) continue
      resources.add(mat)
      Object.values(mat).forEach(texture)
      if (mat.uniforms) Object.values(mat.uniforms).forEach((uniform) => texture(uniform.value))
    }
  })
  resources.forEach((resource) => resource.dispose())
  scene.clear()
}

export function explore(visit, updateDistance) {
  const cam = new T.PerspectiveCamera(62, 1, 0.033, 42)
  cam.rotation.order = 'YXZ'
  const pos = cam.position
  const canvas = $('world')
  const gl = canvas.getContext('webgl2', { antialias: true })
  const renderer = gl && new T.WebGLRenderer({ canvas, context: gl })
  if (!gl) document.body.classList.add('flat')

  // The renderer and controls outlive chapter-specific scenes.
  let world,
    area,
    labels = []
  function enter(next, spawn = next.spawn) {
    release()
    area = next
    pos.set(spawn[0], area.eye, spawn[1])
    yaw = area.yaw ?? 0
    pitch = area.pitch ?? 0
    stick.style.display = area.fixed ? 'none' : ''
    $('help').style.display = area.fixed ? 'none' : ''
    stride = nextStep = opening = 0
    opened = tracking = false
    goal = closest = focus = null
    route = []
    $('points').replaceChildren()
    labels = Object.entries(area.spots).map(([id, { name, at }]) => {
      const el = document.createElement('button')
      el.dataset.spot = id
      el.className = 'mark'
      el.innerHTML = '<i></i><span>' + name + '</span>'
      el.onclick = () => walk(id)
      $('points').append(el)
      return { id, el, point: new T.Vector3(...at) }
    })
  }
  function clear() {
    enabled = false
    release()
    labels = []
    area = null
    $('points').replaceChildren()
    if (!world) return
    world.model?.dispose?.()
    disposeScene(world.scene)
    renderer?.renderLists.dispose()
    world = null
  }
  function mount(next, build) {
    clear()
    elapsed = 0
    const scene = new T.Scene()
    world = { scene }
    try {
      if (gl) world.model = build(scene)
      enter(next)
      return world.model
    } catch (error) {
      clear()
      throw error
    }
  }
  function reset(location = 'room') {
    if (location === 'pool') return mount(deck, buildPool)
    return mount(apartment, buildRoom)
  }
  function dive(submerged) {
    if (area !== deck && area !== water) return
    if (submerged) enter(water)
    else enter(deck, deck.spots.start.stand)
  }
  function resize() {
    if (!renderer) return
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.5, Math.sqrt(2350000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    cam.aspect = innerWidth / innerHeight
    cam.fov = cam.aspect < 1 ? 76 : 66
    cam.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  addEventListener('orientationchange', () => setTimeout(resize, 120))
  window.visualViewport?.addEventListener('resize', resize)
  resize()
  const keys = new Set()
  const stick = $('stick')
  let enabled = false,
    yaw = 0,
    pitch = 0,
    goal,
    closest,
    focus,
    opening = 0,
    opened = false
  let tracking = false,
    moving = false,
    route = [],
    moveX = 0,
    moveZ = 0,
    last = 0,
    elapsed = 0,
    stride = 0,
    nextStep = 0
  const paused = () => document.querySelector('dialog[open]') !== null
  function spotReach(id) {
    const s = area.spots[id]
    const [tx, , tz] = s.at
    const dAt = Math.hypot(pos.x - tx, pos.z - tz)
    const dStand = s.stand ? Math.hypot(pos.x - s.stand[0], pos.z - s.stand[1]) : dAt
    const dist = Math.min(dAt, dStand)
    if (area === water) return { ok: dAt <= 3.4, dist: dAt }
    if (area === apartment) return { ok: dStand <= 1.85 || dAt <= 2.35, dist }
    if (area === deck) return { ok: dStand <= 2.6 || dAt <= 4.1, dist }
    return { ok: true, dist: 0 }
  }
  function walk(id) {
    if (!enabled || !area?.spots[id] || paused()) return
    if (!gl || area.fixed) {
      visit(id)
      return
    }
    if (tracking && id === 'closet') {
      const distC = Math.hypot(pos.x + 1.81, pos.z - 4.9)
      if (distC > 2.35) {
        const tipsEl = $('tips')
        if (tipsEl)
          tipsEl.textContent = '请用 WASD / 摇杆在卧室里移动，跟着顶部蓝牙信号强度亲自找出震动源！'
        return
      }
    }
    const { ok, dist } = spotReach(id)
    if (!ok) {
      const tipsEl = $('tips')
      if (tipsEl) {
        tipsEl.textContent =
          area === water
            ? '距离目标还有 ' + dist.toFixed(1) + 'm！请用 WASD / 摇杆亲自游近再点击（红光扫过时停下屏息）'
            : '距离「' + area.spots[id].name + '」还有 ' + dist.toFixed(1) + 'm · 请用 WASD / 摇杆亲自走近调查'
      }
      return
    }
    visit(id)
  }
  function look(dx, dy) {
    goal = null
    yaw -= dx * 0.004
    pitch = clamp(pitch - dy * 0.004, -1.15, 1.02)
  }
  let drag
  let stickId = null
  canvas.oncontextmenu = (e) => e.preventDefault()
  stick.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (!enabled || paused()) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  canvas.onpointermove = (e) => {
    if (!enabled || drag?.id !== e.pointerId) return
    look(e.clientX - drag.x, e.clientY - drag.y)
    drag.x = e.clientX
    drag.y = e.clientY
  }
  canvas.onpointerup = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  canvas.onlostpointercapture = () => (drag = null)
  const joystick = (e) => {
    const rect = stick.getBoundingClientRect()
    const dx = e.clientX - rect.x - rect.width / 2
    const dy = e.clientY - rect.y - rect.height / 2
    const scale = Math.max(32, Math.hypot(dx, dy))
    moveX = dx / scale
    moveZ = dy / scale
    stick.firstElementChild.style.transform = 'translate(' + moveX * 26 + 'px,' + moveZ * 26 + 'px)'
  }
  const releaseStick = () => {
    stickId = null
    moveX = moveZ = 0
    stick.firstElementChild.style.transform = ''
  }
  stick.onpointerdown = (e) => {
    if (!enabled || paused()) return
    e.preventDefault()
    stickId = e.pointerId
    stick.setPointerCapture(e.pointerId)
    joystick(e)
  }
  stick.onpointermove = (e) => {
    if (stickId === e.pointerId && stick.hasPointerCapture(e.pointerId)) joystick(e)
  }
  stick.onpointerup = (e) => {
    if (stickId === e.pointerId) releaseStick()
  }
  stick.onpointercancel = (e) => {
    if (stickId === e.pointerId) releaseStick()
  }
  stick.onlostpointercapture = releaseStick
  const release = () => {
    keys.clear()
    drag = null
    releaseStick()
  }
  addEventListener('blur', release)
  addEventListener('keydown', (e) => {
    if (!enabled || paused()) return
    if (e.code === 'KeyE' && !e.repeat) walk(closest || focus)
    keys.add(e.code)
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  const held = (code) => Number(keys.has(code))
  function advance(dt) {
    const startX = pos.x,
      startZ = pos.z
    const dx = moveX + held('KeyD') - held('KeyA')
    const dz = moveZ + held('KeyS') - held('KeyW')
    const turn = held('ArrowRight') - held('ArrowLeft')
    const tilt = held('ArrowDown') - held('ArrowUp')
    if (turn || tilt) look(turn * 400 * dt, tilt * 400 * dt)
    if (!area.fixed && (dx || dz)) {
      goal = null
      const speed = area === water ? 2.15 : area === apartment ? 2.45 : 3.9
      const k = (dt * speed) / Math.max(1, Math.hypot(dx, dz))
      const x = pos.x + k * (dx * Math.cos(yaw) + dz * Math.sin(yaw))
      const z = pos.z + k * (dz * Math.cos(yaw) - dx * Math.sin(yaw))
      const currentlyStuck = blocked(area, pos.x, pos.z, opened)
      if (!blocked(area, x, pos.z, opened)) pos.x = x
      else if (currentlyStuck) {
        const curDist = Math.hypot(pos.x - area.spawn[0], pos.z - area.spawn[1])
        const nextDist = Math.hypot(x - area.spawn[0], pos.z - area.spawn[1])
        if (nextDist < curDist) pos.x = x
      }
      if (!blocked(area, pos.x, z, opened)) pos.z = z
      else if (currentlyStuck) {
        const curDist = Math.hypot(pos.x - area.spawn[0], pos.z - area.spawn[1])
        const nextDist = Math.hypot(pos.x - area.spawn[0], z - area.spawn[1])
        if (nextDist < curDist) pos.z = z
      }
    }
    if (goal) {
      const [x, y, z] = area.spots[goal].at
      if (route.length) {
        const [u, v] = route[0],
          length = Math.hypot(u - pos.x, v - pos.z)
        const speed = area === apartment ? 3.65 : 6
        const f = Math.min(1, (dt * speed) / Math.max(0.001, length))
        pos.x = near(pos.x, u, f)
        pos.z = near(pos.z, v, f)
        if (f === 1) route.shift()
      }
      const turnBy = angle(Math.atan2(pos.x - x, pos.z - z) - yaw)
      const lookTo = Math.atan2(y - area.eye, Math.hypot(pos.x - x, pos.z - z))
      const damping = 1 - Math.exp(-dt * 8.6)
      yaw += turnBy * damping
      pitch = near(pitch, lookTo, damping)
      if (!route.length && Math.abs(turnBy) < 0.023 && Math.abs(pitch - lookTo) < 0.023) {
        const selected = goal
        goal = null
        visit(selected)
      }
    }
    const moved = Math.hypot(startX - pos.x, startZ - pos.z)
    moving = moved > 0.004
    stride += moved
    if (moved && stride > nextStep) {
      sound.play(area === water ? 'swim' : 'step')
      nextStep = stride + (area === water ? 3.5 : area === deck ? 1.6 : 0.96)
    }
  }

  const v = new T.Vector3()
  function indicators() {
    // Project onto the fixed camera before adding subtle breathing to the scene.
    // The targets stay still for touch and mouse while the swimmer floats.
    pos.y = area.eye
    cam.rotation.set(pitch, yaw, 0, 'YXZ')
    cam.updateMatrixWorld()
    let min = Infinity
    closest = null
    const closetDist = Math.hypot(pos.x + 1.81, pos.z - 4.9)
    for (const { el, point, id } of labels) {
      el.classList.toggle('primary', id === focus && !tracking && area !== deck && area !== apartment)
      // During Bluetooth hunt, keep the wardrobe marker completely hidden until the player walks right up to it!
      if (tracking && id === 'closet' && closetDist > 2.35) {
        el.hidden = true
        continue
      }
      if (area === water) {
        el.hidden = id !== (focus === 'seven' ? 'seven' : 'goggles')
        if (el.hidden) continue
        const horiz = Math.hypot(pos.x - point.x, pos.z - point.z)
        const span = el.querySelector('span')
        if (span) {
          span.textContent =
            area.spots[id].name + (horiz <= 3.4 ? ' · 点击调查 [E]' : ' · ' + horiz.toFixed(1) + 'm')
        }
        el.classList.toggle('in-reach', horiz <= 3.4)
      } else if (!area.fixed) {
        const { ok, dist } = spotReach(id)
        const span = el.querySelector('span')
        if (span) {
          if (tracking && id === 'closet') {
            span.textContent = '📶 信号锁定！衣柜 · 点击打开 [E]'
          } else {
            span.textContent =
              area.spots[id].name + (ok ? ' · 点击调查 [E]' : ' · ' + dist.toFixed(1) + 'm')
          }
        }
        el.classList.toggle('in-reach', ok)
      }
      if (!gl) continue
      v.copy(point).project(cam)
      const inRange = id === focus || area !== deck || point.distanceTo(pos) < 15
      const visible = inRange && v.z < 1 && v.z > 0 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.78
      el.hidden = !visible
      if (!visible) continue
      el.style.left = clamp(Math.round((v.x * 0.5 + 0.5) * innerWidth), 54, innerWidth - 54) + 'px'
      el.style.top = Math.round((0.5 - v.y * 0.5) * innerHeight) + 'px'
      const dist = Math.hypot(v.x, v.y)
      if (dist < min) {
        min = dist
        closest = id
      }
    }
    if (tracking) updateDistance(closetDist)
  }
  function frame(time) {
    requestAnimationFrame(frame)
    if (!world) return
    if (paused()) {
      if (enabled) release()
      return
    }
    if (
      document.hidden ||
      document.body.dataset.view === 'cover' ||
      document.body.dataset.view === 'ending'
    )
      return
    const dt = Math.min(0.066, (time - last) * 0.001)
    if (!enabled && dt < 0.048) return
    last = time
    elapsed += dt
    if (enabled) advance(dt)
    if (!world) return
    if (enabled) indicators()
    cam.rotation.set(pitch + 0.0016 * Math.sin(elapsed), yaw, 0, 'YXZ')
    const bob = area === water ? 0.055 * Math.sin(elapsed * 2) : 0.019 * Math.sin(stride * 6.4)
    pos.y = area.eye + bob
    opening = near(opening, opened ? 1 : 0, 1 - Math.exp(-dt * 3.7))
    cam.updateMatrixWorld()
    if (area === apartment) world.model?.animate(elapsed, opening)
    else if (area === deck || area === water) world.model?.animate(elapsed, area === water)
    else world.model?.animate?.(elapsed, cam, enabled)
    if (world) renderer?.render(world.scene, cam)
  }
  frame(0)
  return {
    mount,
    clear,
    reset,
    returnToSpawn() {
      enter(area)
    },
    dive,
    walk,
    isMoving() {
      return moving
    },
    unlock() {
      opened = true
    },
    mode(active, target, signal) {
      enabled = active
      focus = target
      tracking = signal
      if (!active) {
        release()
        goal = null
      } else indicators()
    },
  }
}
