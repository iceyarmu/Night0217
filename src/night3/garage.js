import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const half = Math.PI / 2
const black = 0x10141a,
  steel = 0x808c91,
  ice = 0xcbe4eb
const amber = 0xe4a640,
  red = 0xbe1c1e

function paint(w, h, draw) {
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  draw(sheet.getContext('2d'))
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function concrete() {
  const map = paint(512, 512, (g) => {
    g.fillStyle = '#989da4'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1900; i++) {
      const width = Math.random() * 84
      g.fillStyle = Math.random() < 0.52 ? '#acd3db19' : '#18292c10'
      g.fillRect(Math.random() * 512, Math.random() * 512, width, 1 + Math.random() * 6)
    }
    const pixels = g.getImageData(0, 0, 512, 512)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = Math.random() * 38 - 19
      for (let n = 0; n < 3; n++) pixels.data[i + n] += value
    }
    g.putImageData(pixels, 0, 0)
    g.strokeStyle = '#132a3380'
    g.lineWidth = 2
    g.strokeRect(0, 0, 512, 512)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export function build(scene) {
  scene.background = new T.Color(0x06121c)
  scene.fog = new T.FogExp2(0x0f2535, 0.088)
  scene.add(new T.HemisphereLight(0xa5bfdc, 0x7e788e, 0.6))
  function light(color, power, x, y, z, distance = 9) {
    const bulb = new T.PointLight(color, power, distance)
    bulb.position.set(x, y, z)
    scene.add(bulb)
    return bulb
  }
  function show(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    return mesh
  }
  const surfaces = [],
    bulbs = []
  function part(geometry, tint, x, y, z, glow = false) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry
    const color = new T.Color(tint)
    const vertices = shape.attributes.position.count
    const colors = new Float32Array(vertices * 3)
    for (let i = 0; i < vertices; i++) color.toArray(colors, i * 3)
    shape.setAttribute('color', new T.BufferAttribute(colors, 3))
    const group = glow ? bulbs : surfaces
    group.push(shape.translate(x, y, z))
  }
  function box(color, x, y, z, w, h, d, tilt = 0, glow = false) {
    part(new T.BoxGeometry(w, h, d).rotateZ(tilt), color, x, y, z, glow)
  }
  function plane(mat, x, y, z, w, h, angle = 0, tilt = 0) {
    const mesh = show(new T.PlaneGeometry(w, h), mat, x, y, z)
    mesh.rotation.set(tilt, angle, 0, 'YXZ')
    return mesh
  }
  function label(text, fill, ink, x, y, z, w, h, rotation = 0) {
    const map = paint(512, 160, (g) => {
      g.fillStyle = fill
      g.fillRect(0, 0, 512, 160)
      g.font = 'bold 106px "Microsoft YaHei", sans-serif'
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillStyle = ink
      g.fillText(text, 256, 84, 454)
    })
    return plane(new T.MeshBasicMaterial({ map }), x, y, z, w, h, rotation)
  }
  const glow = paint(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.4, '#fff5')
    grad.addColorStop(1, '#fff0')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })
  function flare(color, opacity, x, y, z, w, h, floor = false) {
    const params = {
      color,
      map: glow,
      transparent: true,
      depthWrite: false,
      opacity,
      blending: T.AdditiveBlending,
    }
    if (floor) return plane(new T.MeshBasicMaterial(params), x, 0.012, z, w, h, 0, -half)
    const sprite = new T.Sprite(new T.SpriteMaterial(params))
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    scene.add(sprite)
    return sprite
  }
  const map = concrete()
  map.repeat.set(7, 9)
  const pavement = new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.04,
    color: 0x73878c,
    specular: 0x416978,
    shininess: 20,
  })
  plane(pavement, 0, 0, 0, 20, 28, 0, -half)
  plane(new T.MeshLambertMaterial({ map, color: 0x7c818c }), 0, 3.63, 0, 20, 28, 0, half)
  // Structural beams, fire mains, suspended lights and striped columns.
  for (const z of [-11, -6, 0, 6, 11]) {
    box(steel, 0, 3.425, z, 18, 0.43, 0.41)
    for (const side of [-1, 1]) {
      const x = side * 2.56
      if (z !== 0 && Math.abs(z) !== 11) continue
      box(0xc0bec0, x, 1.66, z, 0.74, 3.32, 0.7)
      box(0x166579, x, 1.65, z, 0.756, 1.48, 0.715)
      box(black, x, 0.45, z, 0.765, 0.9, 0.74)
      for (let i = 0; i < 5; i++) {
        box(amber, x, 0.105 + 0.169 * i, z, 0.774, 0.086, 0.748)
      }
      if (z === 0) {
        for (const dir of [-1, 1]) {
          label('B2', '#165065', '#dcf9ff', x, 1.84, dir * 0.362, 0.75, 0.55, dir > 0 ? 0 : Math.PI)
          label('07–19', '#165065', '#96e7ff', x, 1.403, dir * 0.362, 0.59, 0.2, dir > 0 ? 0 : Math.PI)
        }
      }
    }
  }
  for (const x of [-3.48, -2.9, -2.62, 1.65, 1.92, 3.37]) {
    part(
      new T.CylinderGeometry(0.083, 0.083, 26, 12).rotateX(half),
      x > 0 ? steel : 0x922e2d,
      x,
      3.066,
      0,
    )
    for (const z of [-9, -3, 3, 9]) {
      part(new T.CylinderGeometry(0.103, 0.103, 0.072, 12).rotateX(half), black, x, 3.066, z)
    }
  }
  for (const z of [-10, -4.2, 1.92, 7.88]) {
    for (const x of [-5.25, 0, 5.25]) {
      box(black, x, 3.17, z, 2.18, 0.11, 0.285)
      box(0xbdf8ff, x, 3.102, z, 2.09, 0.05, 0.192, 0, true)
      flare(0x9deaff, 0.28, x, 3.065, z, 4.05, 0.64)
      if (x === 0) flare(0x76deff, 0.15, x, 0, z, 2.5, 1.1, true)
    }
  }
  const overhead = light(0x94d9ff, 9, 0, 2.92, 1.92)
  light(0x92dfff, 7.5, 0, 2.9, -4.2)
  light(0x92dfff, 5, -0.7, 2.92, 6.2)
  for (const side of [-1, 1]) {
    box(steel, side * 8.47, 1.8, 0, 0.3, 3.6, 28)
    box(0x055c69, side * 8.29, 1.45, 0, 0.11, 0.87, 28)
    box(ice, side * 2.99, 0.004, 0, 0.069, 0.008, 26)
    for (let i = -4; i <= 4; i++) box(ice, side * 5.52, 0.004, i * 2.76, 5, 0.008, 0.07)
  }
  for (const z of [-4, 1.3, 5.7]) {
    box(ice, 0, 0.003, z, 0.215, 0.006, 1.55)
    for (const side of [-1, 1]) {
      part(
        new T.BoxGeometry(0.212, 0.007, 0.853).rotateY(0.72 * side),
        ice,
        side * 0.255,
        0.004,
        z - 0.522,
      )
    }
  }

  // A tapered cabin, smoked windows, inset alloy wheels and a separate rear fascia.
  function sedan(x, z, color, hero = false) {
    part(new RoundedBoxGeometry(4.46, 0.718, 1.84, 2, 0.177), color, x, 0.596, z)
    box(black, x, 0.249, z, 4.21, 0.114, 1.7)
    box(black, x + 2.204, 0.352, z, 0.066, 0.116, 1.45)
    box(black, x + 2.231, 0.795, z, 0.018, 0.014, 1.432)
    box(steel, x + 2.239, 0.735, z, 0.015, 0.018, 0.506)
    const cabin = new T.BoxGeometry(2.17, 0.518, 1.6)
    const points = cabin.attributes.position
    for (let i = 0; i < points.count; i++) {
      const top = points.getY(i) > 0
      const u = points.getX(i)
      points.setX(i, u * (top ? 0.68 : 1.26) + (top ? 0.13 : 0.04))
      if (top) points.setZ(i, points.getZ(i) * 0.86)
    }
    cabin.computeVertexNormals()
    part(cabin, 0x14202a, x, 1.167, z)
    part(new RoundedBoxGeometry(1.56, 0.08, 1.416, 1, 0.04), color, x + 0.13, 1.432, z)
    for (const side of [-1, 1]) {
      for (const axle of [-1.442, 1.385]) {
        const wheel = x + axle
        part(
          new T.CylinderGeometry(0.335, 0.335, 0.261, 24).rotateX(half),
          black,
          wheel,
          0.337,
          z + side * 0.829,
        )
        part(
          new T.CylinderGeometry(0.209, 0.209, 0.013, 20).rotateX(half),
          steel,
          wheel,
          0.337,
          z + side * 0.961,
        )
        if (hero) {
          for (let i = 0; i < 4; i++)
            box(black, wheel, 0.337, z + side * 0.97, 0.335, 0.049, 0.009, i * 0.786)
          box(steel, wheel, 0.337, z + side * 0.98, 0.09, 0.09, 0.018)
        }
      }
      part(
        new T.BoxGeometry(0.083, 0.51, 0.052).rotateX(-0.22 * side),
        black,
        x + 0.17,
        1.174,
        z + side * 0.752,
      )
      box(color, x - 1.04, 0.987, z + side * 0.95, 0.15, 0.087, 0.25)
      for (const door of [-0.18, 0.989]) box(steel, x + door, 0.786, z + side * 0.92, 0.174, 0.029, 0.02)
      box(0x4d0b11, x + 2.221, 0.73, z + side * 0.562, 0.049, 0.131, 0.594)
      box(hero ? 0xff3739 : 0x6e121e, x + 2.247, 0.753, z + side * 0.562, 0.009, 0.034, 0.57, 0, hero)
      box(hero ? 0xff9e62 : 0x71252a, x + 2.247, 0.706, z + side * 0.623, 0.009, 0.014, 0.417, 0, hero)
      part(
        new T.CylinderGeometry(0.055, 0.055, 0.108, 16).rotateZ(half),
        steel,
        x + 2.219,
        0.339,
        z + side * 0.586,
      )
      part(
        new T.CylinderGeometry(0.045, 0.045, 0.005, 16).rotateZ(half),
        black,
        x + 2.275,
        0.339,
        z + side * 0.586,
      )
      box(0x323942, x - 2.213, 0.704, z + side * 0.604, 0.058, 0.12, 0.442)
      if (hero) {
        box(0xff232a, x + 2.111, 0.75, z + side * 0.846, 0.272, 0.069, 0.055, 0, true)
        flare(0xff1721, 0.98, x + 2.29, 0.75, z + side * 0.611, 1.36, 0.61)
        flare(0xff0715, 0.54, x + 2.7, 0, z + side * 0.611, 2.25, 0.83, true)
      }
    }
    box(black, x + 2.227, 0.54, z, 0.045, 0.223, 0.576)
    if (hero) {
      label('夜 A·0719', '#154393', '#ecfaff', x + 2.255, 0.536, z, 0.523, 0.161, half)
      box(black, x + 2.066, 0.947, z, 0.129, 0.033, 1.526)
      for (let i = 0; i < 8; i++)
        box(0x374354, x + 1.381 - i * 0.078, 0.959 + i * 0.066, z, 0.016, 0.009, 1.27)
      part(new T.TorusGeometry(0.034, 0.008, 8, 28).rotateY(half), ice, x + 2.245, 0.853, z)
      part(new RoundedBoxGeometry(0.138, 0.036, 0.067, 1, 0.013), 0xcd1d21, x + 2.044, 0.984, z + 0.387)
      part(new T.TorusGeometry(0.033, 0.004, 6, 28), steel, x + 2.129, 0.974, z + 0.387)
    }
    plane(
      new T.MeshBasicMaterial({
        color: 0,
        transparent: true,
        opacity: 0.96,
        map: glow,
        depthWrite: false,
      }),
      x,
      0.011,
      z,
      6.32,
      2.94,
      0,
      -half,
    )
  }
  sedan(-4.52, 1.38, 0xe4131e, true)
  sedan(-5.47, -4.17, 0xd8d9de)
  sedan(-5.29, 6.85, 0x455e6e)
  sedan(5.48, -1.4, 0x334357)
  sedan(5.56, 4.14, 0xb6cbcd)
  sedan(5.24, -9.53, 0xba2625)
  const tail = light(0xff1834, 1.5, -1.568, 0.416, 1.64, 5.45)
  light(0xffd4cd, 2.65, -4.3, 2.92, 1.926)

  // Keep the sight line to the trunk clear from the aisle and the inspection point.
  const portrait = new T.TextureLoader().load(new URL('./jiang.webp', import.meta.url).href)
  portrait.colorSpace = T.SRGBColorSpace
  portrait.anisotropy = 4
  const jiang = plane(
    new T.MeshBasicMaterial({
      map: portrait,
      color: 0xc9dce8,
      transparent: true,
      alphaTest: 0.08,
    }),
    -1.48, 0.923, 0.68, 1.28, 1.92,
  )
  const shade = new T.MeshBasicMaterial({
    map: glow,
    color: 0x01040a,
    transparent: true,
    depthWrite: false,
    opacity: 0.94,
  })
  const contact = plane(shade, -1.48, 0.018, 0.68, 1.02, 0.49, 0, -half)
  const shadow = plane(shade.clone(), -1.74, 0.016, 0.46, 1.58, 0.78, -0.67, -half)
  shadow.material.opacity = 0.55
  function actor(visible) {
    jiang.visible = contact.visible = shadow.visible = visible
  }

  const stub = paint(512, 224, (g) => {
    g.fillStyle = '#fff0a5'
    g.fillRect(0, 0, 512, 224)
    g.fillStyle = '#a9372d'
    g.fillRect(0, 0, 512, 49)
    g.fillStyle = '#fff1bb'
    g.font = 'bold 31px sans-serif'
    g.fillText('夜城影城   /   午夜场', 21, 36)
    g.fillStyle = '#382222'
    g.font = 'bold 55px sans-serif'
    g.fillText('07 排  18 座', 20, 127)
    g.font = '26px monospace'
    g.fillText('07.19    00:10', 23, 176)
    for (let i = 0; i < 224; i += 16) g.fillRect(368, i, 3, 9)
    for (let i = 0; i < 16; i++) g.fillRect(390 + i * 7, 69, 2 + (i * 7) % 5, 114)
    g.globalCompositeOperation = 'destination-out'
    g.beginPath()
    g.moveTo(411, 0)
    g.lineTo(437, 24)
    g.lineTo(433, 33)
    g.lineTo(462, 48)
    g.lineTo(470, 69)
    g.lineTo(512, 96)
    g.lineTo(512, 0)
    g.fill()
    for (const y of [0, 224]) {
      g.beginPath()
      g.arc(370, y, 12, 0, Math.PI * 2)
      g.fill()
    }
  })
  const ticket = plane(
    new T.MeshBasicMaterial({ map: stub, side: T.DoubleSide, alphaTest: 0.5 }),
    -2.245, 0.853, 1.696, 0.29, 0.127, half, 0.44,
  )
  ticket.rotation.z = -0.075
  ticket.visible = false

  // Intercom and payment terminal face the drive aisle.
  box(black, 2.135, 1.412, 0, 0.108, 0.482, 0.304)
  for (let i = 0; i < 6; i++) box(steel, 2.08, 1.588 - 0.021 * i, 0, 0.011, 0.009, 0.195)
  part(new T.CylinderGeometry(0.067, 0.067, 0.029, 24).rotateZ(half), 0xff531f, 2.067, 1.338, 0, true)
  label('呼 叫', '#192b34', '#fffdcb', 2.075, 1.218, 0, 0.245, 0.071, -half)
  box(0x425460, 1.26, 0.884, 7.136, 0.916, 1.768, 0.676)
  box(black, 1.26, 1.291, 6.8, 0.81, 0.683, 0.053)
  label('缴 费 处', '#23727b', '#e7fbfd', 1.26, 1.487, 6.767, 0.689, 0.218, Math.PI)
  box(0xffcf63, 1.26, 1.139, 6.763, 0.388, 0.026, 0.061, 0, true)
  box(0xdbe6dc, 1.26, 1.12, 6.705, 0.29, 0.008, 0.12)
  const green = light(0x44ff95, 2.85, 0, 2.177, -6.92, 5)
  box(black, 0, 2.319, -7.506, 2.44, 0.745, 0.21)
  for (const side of [-1, 1]) box(black, side * 0.916, 2.999, -7.5, 0.027, 0.93, 0.027)
  const sign = label('↑  出口  EXIT', '#007553', '#d6ffed', 0, 2.319, -7.383, 2.334, 0.653)
  flare(0x16ff99, 0.24, 0, 2.32, -7.315, 5.04, 1.52)
  box(amber, -1.97, 0.624, -7.16, 0.472, 1.249, 0.433)
  box(black, -1.97, 1.197, -7.16, 0.496, 0.262, 0.451)
  label('STOP', '#da2020', '#ffffff', -1.97, 1.206, -6.924, 0.4, 0.144)
  box(ice, 0.13, 1.028, -7.07, 4.2, 0.127, 0.086)
  for (let i = 0; i < 10; i++) box(red, -1.677 + i * 0.409, 1.028, -7.024, 0.205, 0.124, 0.021)
  box(black, 0, 1.8, -13.42, 18, 3.6, 0.15)
  box(black, 0, 1.8, 13.42, 18, 3.6, 0.15)
  show(
    mergeGeometries(surfaces),
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 31 }),
    0,
    0,
    0,
  )
  show(mergeGeometries(bulbs), new T.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0)

  let alarm = false,
    split = false,
    watch,
    progress,
    previous
  const target = new T.Vector3()
  return {
    actor,
    ticket(visible) {
      ticket.visible = visible
    },
    reset() {
      alarm = split = false
      watch = null
      actor(true)
      ticket.visible = false
    },
    alarm() {
      alarm = true
    },
    split() {
      split = true
      actor(false)
    },
    watch(onTick) {
      watch = onTick
      progress = 0
    },
    animate(t, camera, enabled) {
      if (jiang.visible) {
        jiang.rotation.y = Math.atan2(camera.position.x - jiang.position.x, camera.position.z - jiang.position.z)
        contact.rotation.y = jiang.rotation.y
      }
      const blink = Math.sin(t * 3.5)
      tail.intensity = alarm ? 0.57 + 1.25 * (blink + 1) : 1.57
      overhead.intensity = split ? (blink > 0.98 ? 6 : 0.45) : 9
      green.intensity = split ? 1.65 + blink : 2.85
      const dt = Math.min(0.1, t - (previous ?? t))
      previous = t
      if (!watch || !enabled) return
      target.copy(sign.position).project(camera)
      const centered = target.z < 1 && target.z > 0 && Math.hypot(target.x, target.y) <= 0.39
      progress = centered ? progress + dt : 0
      watch(centered ? 3 - progress : 4)
    },
  }
}
