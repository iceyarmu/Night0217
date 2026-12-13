import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const half = Math.PI / 2,
  leather = 0x131924,
  metal = 0x748289
function painted(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function screen(map) {
  return new T.MeshBasicMaterial({ map, fog: false })
}
function gauge() {
  return painted(1024, 400, (c) => {
    c.fillStyle = '#020b11'
    c.fillRect(0, 0, 1024, 400)
    c.textAlign = 'center'
    for (const x of [213, 811]) {
      c.save()
      c.translate(x, 211)
      c.strokeStyle = '#b2faff'
      c.lineWidth = 5
      c.shadowColor = '#52ffff'
      c.shadowBlur = 17
      c.beginPath()
      c.arc(0, 0, 165, 0.8 * Math.PI, 2.2 * Math.PI)
      c.stroke()
      for (let i = 0; i <= 40; i++) {
        c.save()
        c.rotate((0.8 + i * 0.035) * Math.PI)
        c.fillStyle = i > 34 ? '#f35a57' : '#9dddff'
        c.fillRect(134 + (i % 5 ? 11 : 0), 0, 21 - (i % 5 ? 11 : 0), i % 5 ? 2 : 5)
        c.translate(111, 0)
        c.rotate(-(0.8 + i * 0.035) * Math.PI)
        c.font = 'bold 24px Arial'
        if (i % 5 === 0) c.fillText((i / 5) * (x === 213 ? 20 : 1), 0, 7)
        c.restore()
      }
      c.rotate(-0.52)
      c.fillStyle = '#ff5633'
      c.fillRect(-145, -2, 162, 5)
      c.restore()
    }
    c.fillStyle = '#c1f0f9'
    c.font = 'bold 42px Arial'
    c.fillText('02:17', 512, 157)
    c.font = '26px monospace'
    c.fillText('D   0719 km', 512, 249)
  })
}
function towers() {
  return painted(512, 1024, (c) => {
    c.fillStyle = '#060d15'
    c.fillRect(0, 0, 512, 1024)
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 14; x++) {
        c.fillStyle = ['#1c333a', '#0e1f26', '#213b47', '#72909d', '#bf9376', '#7edfff'][
          Math.floor(Math.random() ** 3 * 6)
        ]
        c.fillRect(36 * x, 32 * y, 28, 21)
      }
  })
}
function glowMap() {
  return painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    g.addColorStop(0, 'white')
    g.addColorStop(0.19, '#ffffff8c')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}

export function build(scene) {
  scene.background = new T.Color(0x153041)
  scene.fog = new T.FogExp2(0x19455b, 0.052)
  const standard = new Map()
  function mesh(geometry, mat, x, y, z, parent = scene) {
    if (typeof mat === 'number') {
      if (!standard.has(mat))
        standard.set(mat, new T.MeshPhongMaterial({ color: mat, specular: 0x425368, shininess: 63 }))
      mat = standard.get(mat)
    }
    const obj = new T.Mesh(geometry, mat)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function box(color, x, y, z, w, h, d, r = 0, parent) {
    return mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      color,
      x,
      y,
      z,
      parent,
    )
  }
  function plane(mat, x, y, z, w, h, parent) {
    return mesh(new T.PlaneGeometry(w, h), mat, x, y, z, parent)
  }
  const halo = glowMap()
  function glow(x, y, z, w, h, color, opacity = 0.55, parent = scene) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        transparent: true,
        opacity,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    parent.add(sprite)
  }
  function lamp(color, level, x, y, z) {
    const bulb = new T.PointLight(color, level, 2.45)
    bulb.position.set(x, y, z)
    scene.add(bulb)
    return bulb
  }
  const cyan = new T.MeshBasicMaterial({ color: 0xb3faff })
  const ruby = new T.MeshBasicMaterial({ color: 0xff483d })
  scene.add(new T.HemisphereLight(0x88d3ee, 0x525b59, 0.78))
  lamp(0x66d3ff, 0.48, -0.26, 1.56, -0.73)
  const red = lamp(0xfc4032, 0.79, 0.86, 1.49, -0.32)
  // Footwell, roof, front pillars, side doors and rear bench.
  box(leather, 0.42, 0.26, 0.22, 2.15, 0.17, 2.98)
  box(leather, 0.42, 1.78, 0.49, 2.25, 0.14, 2.51, 0.05)
  box(leather, 0.42, 0.85, 1.63, 2.18, 1.7, 0.12)
  box(0x1e2c36, 0.42, 0.82, 1.37, 2.09, 0.95, 0.32, 0.12)
  for (const x of [-0.62, 1.46]) {
    box(leather, x, 1.32, -0.93, 0.103, 0.95, 0.13, 0.04).rotation.x = 0.49
    box(leather, x, 0.626, 0.14, 0.17, 0.83, 2.88, 0.054)
    box(0x52626e, x, 0.94, 0.14, 0.174, 0.011, 2.46)
    box(leather, x, 1.26, 0.42, 0.085, 1, 0.14)
    box(leather, x, 1.26, 1.47, 0.14, 1, 0.16)
  }
  for (const x of [-0.04, 0.92]) {
    box(leather, x, 1.31, 1.4, 0.46, 0.35, 0.25, 0.1)
    box(0x1e2c36, x, 0.93, 0.39, 0.715, 0.795, 0.2, 0.09)
    box(0x213141, x, 1.45, 0.415, 0.43, 0.334, 0.225, 0.087)
    box(0x25313d, x, 0.53, 0.03, 0.77, 0.2, 0.96, 0.07)
  }
  // Three-dimensional steering column and illuminated instruments.
  box(leather, 0.42, 0.8, -0.997, 2.18, 0.491, 0.613, 0.125)
  box(metal, 0.42, 0.897, -0.7, 2.08, 0.02, 0.04, 0.009)
  box(0x0a101b, 0, 1.016, -0.906, 0.57, 0.23, 0.336, 0.077)
  plane(screen(gauge()), 0, 1.019, -0.732, 0.49, 0.177)
  const wheel = new T.Group()
  scene.add(wheel)
  wheel.position.set(0, 0.886, -0.447)
  mesh(new T.TorusGeometry(0.218, 0.02, 12, 64), leather, 0, 0, 0, wheel)
  mesh(new T.TorusGeometry(0.196, 0.004, 6, 64), metal, 0, 0, 0, wheel)
  box(leather, 0, -0.03, 0, 0.421, 0.065, 0.04, 0.023, wheel)
  box(leather, 0, -0.118, 0, 0.067, 0.183, 0.035, 0.015, wheel)
  box(0x303843, 0, -0.037, 0.01, 0.169, 0.138, 0.069, 0.041, wheel)
  mesh(new T.TorusGeometry(0.027, 0.0024, 6, 32), metal, 0, -0.021, 0.045, wheel)
  for (const x of [-0.132, 0.132])
    for (let i = 0; i < 3; i++)
      box(metal, x + i * 0.02 - 0.02, -0.033, 0.021, 0.012, 0.006, 0.004, 0, wheel)
  box(metal, -0.221, 1, -0.567, 0.25, 0.018, 0.021, 0.009)
  box(leather, -0.326, 1, -0.567, 0.084, 0.035, 0.045, 0.012)
  box(leather, 0.49, 0.912, -0.694, 0.39, 0.37, 0.15, 0.014)
  const nav = painted(480, 270, () => {})
  const navCtx = nav.image.getContext('2d')
  function radio(value) {
    navCtx.fillStyle = '#081d27'
    navCtx.fillRect(0, 0, 480, 270)
    navCtx.fillStyle = '#62e9ee'
    navCtx.textAlign = 'center'
    navCtx.font = '26px sans-serif'
    navCtx.fillText('夜 城   /   F M', 240, 55)
    navCtx.fillStyle = '#dbfcff'
    navCtx.font = 'bold 72px monospace'
    navCtx.fillText(value, 240, 153)
    navCtx.fillStyle = '#54b0d3'
    for (let i = 0; i < 71; i++) navCtx.fillRect(28 + i * 6, 225, 2, -8 - 28 * Math.random())
    nav.needsUpdate = true
  }
  radio('87.5')
  plane(screen(nav), 0.49, 0.97, -0.615, 0.342, 0.194)
  for (const x of [0.365, 0.615]) {
    mesh(new T.CylinderGeometry(0.03, 0.029, 0.03, 24), metal, x, 0.826, -0.608).rotation.x = half
    box(leather, x, 0.826, -0.591, 0.008, 0.025, 0.004)
  }
  box(metal, 0.978, 0.855, -0.68, 0.247, 0.02, 0.029, 0.009)
  box(0xc5a984, -0.4, 1.05, -0.951, 0.149, 0.011, 0.224).rotation.y = 0.24
  // A second passenger emerges only in the rear-view mirror.
  const glass = painted(512, 148, () => {})
  function passenger(visible) {
    const ctx = glass.image.getContext('2d')
    ctx.fillStyle = '#0e3145'
    ctx.fillRect(0, 0, 512, 148)
    for (let i = 0; i < 61; i++) {
      ctx.beginPath()
      ctx.fillStyle = i % 4 ? '#28abd95a' : '#f595667d'
      ctx.arc(Math.random() * 512, Math.random() * 96, 1 + Math.random() * 6, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#020810'
    ctx.fillRect(0, 115, 512, 33)
    for (const x of [40, 370]) {
      ctx.beginPath()
      ctx.roundRect(x, 58, 104, 97, 25)
      ctx.fill()
    }
    if (visible) {
      ctx.beginPath()
      ctx.ellipse(259, 63, 37, 49, -0.18, 0, Math.PI * 2)
      ctx.ellipse(259, 155, 100, 56, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#d1e8e8'
      ctx.fillRect(242, 60, 9, 2)
      ctx.fillRect(270, 55, 9, 2)
    }
    glass.needsUpdate = true
  }
  passenger(false)
  box(leather, 0.329, 1.604, -0.652, 0.046, 0.167, 0.047, 0.015)
  box(leather, 0.329, 1.506, -0.615, 0.303, 0.104, 0.037, 0.014)
  plane(screen(glass), 0.329, 1.506, -0.595, 0.279, 0.082)
  // Wet road and reflections from storefronts. Scrolling texture coordinates
  // keep the horizon stable while the car crosses each junction.
  const street = painted(1024, 1536, (c) => {
    c.fillStyle = '#07141e'
    c.fillRect(0, 0, 1024, 1536)
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 1024
      c.fillStyle = x > 620 ? '#e9213328' : x < 300 ? '#377fa136' : '#26749e22'
      c.fillRect(x, 1536 * Math.random(), Math.random() * 11, Math.random() * 3)
    }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#a5c5c5'
      for (const x of [340, 680]) c.fillRect(x, 512 * i, 9, 207)
    }
    for (const x of [55, 969]) c.fillRect(x, 0, 8, 1536)
  })
  street.wrapT = T.RepeatWrapping
  street.repeat.y = 3
  const road = plane(new T.MeshBasicMaterial({ map: street }), 0, 0, 0, 14, 73)
  road.rotation.x = -half
  const city = towers()
  const buildings = new T.MeshBasicMaterial({ map: city })
  const scenery = new T.Group()
  scene.add(scenery)
  for (const side of [-1, 1]) {
    const light = side === 1 ? ruby : cyan
    const color = side === 1 ? 0xff3424 : 0x48ceff
    for (let n = -2; n < 6; n++) {
      const z = -n * 8
      box(buildings, side * 11.3, 10, z, 5, 20, 7.87, 0, scenery)
      box(0x040d15, side * 7.26, 2.73, z, 0.088, 5.46, 0.088, 0, scenery)
      box(metal, side * 6.45, 5.42, z, 1.66, 0.114, 0.12, 0, scenery)
      box(cyan, side * 5.92, 5.39, z, 0.75, 0.075, 0.232, 0, scenery)
      glow(side * 5.92, 5.27, z, 4.8, 2.7, 0x97ecff, 0.48, scenery)
      box(light, side * 8.56, 3, z, 0.13, 0.29, 7.68, 0, scenery)
      box(light, side * 8.5, 5.28, z, 0.18, 3.46, 0.33, 0, scenery)
      glow(side * 8.49, 5, z, 3.82, 8, color, 0.47, scenery)
      glow(side * 4.05, 0.14, z, 3, 3.23, color, 0.28, scenery)
    }
  }
  const cityMap = new T.TextureLoader().load('city.webp')
  cityMap.colorSpace = T.SRGBColorSpace
  plane(new T.MeshBasicMaterial({ map: cityMap, fog: false, color: 0x89acbd }), 0, 8, -35, 54, 36)
  const signMap = painted(768, 134, () => {})
  function junction(index) {
    const ctx = signMap.image.getContext('2d')
    ctx.fillStyle = '#b0dbe1'
    ctx.fillRect(0, 0, 768, 134)
    ctx.fillStyle = '#024055'
    ctx.fillRect(6, 6, 756, 122)
    ctx.fillStyle = '#c8fbff'
    ctx.textAlign = 'center'
    ctx.font = 'bold 48px sans-serif'
    ctx.fillText(
      ['←  河堤路       星河桥  →', '←  兰庭巷       郊外  →', '←  旧站口       公寓  →'][index],
      384,
      87,
    )
    signMap.needsUpdate = true
  }
  junction(0)
  box(leather, -5.26, 3.31, -16, 0.145, 6.62, 0.14)
  box(leather, -0.6, 6.54, -16, 9.42, 0.118, 0.15)
  plane(screen(signMap), 0, 5.72, -15.9, 8.65, 1.51)
  for (const x of [-3.7, 3.7]) {
    box(leather, x, 4.33, -16, 1.51, 0.52, 0.22)
    mesh(new T.SphereGeometry(0.152, 12, 8), ruby, x - 0.43, 4.33, -15.84)
    glow(x - 0.43, 4.33, -15.71, 2.8, 2.8, 0xff3325, 0.94)
  }
  // Windshield rain sheet and articulated wiper blades.
  const rainGeometry = new T.BufferGeometry()
  const coords = new Float32Array(1100 * 6)
  for (let i = 0; i < coords.length; i += 6) {
    coords[i] = Math.random() * 2.4 - 0.75
    coords[i + 1] = Math.random() * 0.99
    coords[i + 2] = -0.965 - Math.random() * 0.23
    coords[i + 3] = coords[i] - 0.004
    coords[i + 4] = coords[i + 1] + Math.random() * 0.037
    coords[i + 5] = coords[i + 2]
  }
  rainGeometry.setAttribute('position', new T.BufferAttribute(coords, 3))
  const rain = new T.LineSegments(
    rainGeometry,
    new T.LineBasicMaterial({ color: 0xa3e0ff, transparent: true, opacity: 0.25, depthWrite: false }),
  )
  scene.add(rain)
  const wipers = [0.26, 1.06].map((x) => {
    const group = new T.Group()
    scene.add(group)
    group.position.set(x, 1.048, -1.175)
    group.rotation.order = 'XYZ'
    group.rotation.x = 0.42
    box(leather, -0.253, 0, 0, 0.521, 0.011, 0.009, 0, group)
    box(0x0a0d13, -0.493, 0.009, 0, 0.541, 0.024, 0.013, 0, group)
    return group
  })
  let timer = 0,
    travel = 0,
    sign = 0,
    fast = false
  function drive(direction) {
    travel = timer + 1.7
    sign = direction
  }
  return {
    passenger,
    radio,
    junction,
    drive,
    wipe(on = true) {
      fast = on
    },
    animate(t) {
      timer = t
      const motion = Math.max(0, Math.min(1, (travel - t) / 1.7))
      const steering = Math.sin(motion * Math.PI)
      wheel.rotation.z = sign * steering * 0.55
      scenery.position.z = motion ? (1 - motion) * 8 : 0
      street.offset.y = motion ? motion : 0
      red.intensity = 0.52 + steering * 0.8 + 0.09 * Math.sin(t * 2)
      rain.position.y = 1.12
      for (let i = 1; i < coords.length; i += 6) {
        const speed = 0.6 + (i % 29) * 0.026
        const length = 0.011 + (i % 11) * 0.002
        coords[i] = 1 - ((t * speed + i * 0.61803) % 1)
        coords[i + 3] = coords[i] + length
      }
      rainGeometry.attributes.position.needsUpdate = true
      for (const wiper of wipers)
        wiper.rotation.z = -0.042 - 1.28 * Math.sin(Math.min(1, t % (fast ? 1.15 : 3.3)) * Math.PI) ** 2
    },
  }
}
