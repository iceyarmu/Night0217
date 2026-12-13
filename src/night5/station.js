import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const half = Math.PI / 2

function painted(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const pen = canvas.getContext('2d')
  draw(pen)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function label(pen, text, x, y, size, color, align = 'left') {
  pen.textAlign = align
  pen.textBaseline = 'middle'
  pen.fillStyle = color
  pen.font = '600 ' + size + 'px "Microsoft YaHei", sans-serif'
  pen.fillText(text, x, y)
}

function tiles() {
  const map = painted(512, 512, (p) => {
    p.fillStyle = '#596461'
    p.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        p.fillStyle = ['#9aa39b', '#9ea69f', '#a1a89d', '#9ca6a4'][(i + 3 * j) % 4]
        p.fillRect(i * 128, j * 128, 126, 126)
        p.fillStyle = '#c9cec2'
        p.fillRect(i * 128, j * 128, 126, 1)
      }
    }
    for (let i = 0; i < 42000; i++) {
      p.fillStyle = i % 2 ? '#292f3330' : '#f3ecd637'
      p.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.1, 1.6)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(4, 4)
  return map
}

export function build(scene) {
  const steel = '#537276'
  const trim = '#243a42'
  const black = '#11202a'
  const gold = '#c59552'
  const paper = '#ebd4aa'
  const ivory = '#e1ead9'
  const jade = '#0d524e'
  const red = '#b53f28'
  const colors = new Map()
  const fixed = new T.Group()
  const cube = new T.BoxGeometry()
  const panel = new T.PlaneGeometry()
  const bulb = new T.MeshBasicMaterial({ color: '#faffea' })
  const amber = new T.MeshBasicMaterial({ color: '#ffd88d' })
  const glass = new T.MeshPhongMaterial({
    color: '#9ef6ff',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    shininess: 60,
  })
  const ceramic = new T.MeshPhongMaterial({ map: tiles(), shininess: 18, specular: '#596465' })

  function mesh(geometry, color, x, y, z, group = fixed) {
    if (typeof color === 'string' && !colors.has(color)) {
      colors.set(color, new T.MeshPhongMaterial({ color, shininess: 22 }))
    }
    const m = new T.Mesh(geometry, colors.get(color) || color)
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  function box(x, y, z, w, h, d, color, group) {
    const m = mesh(cube, color, x, y, z, group)
    m.scale.set(w, h, d)
    return m
  }
  function round(x, y, z, w, h, d, radius, color) {
    return mesh(new RoundedBoxGeometry(w, h, d, 2, radius), color, x, y, z)
  }
  function cylinder(x, y, z, top, bottom, height, color) {
    return mesh(new T.CylinderGeometry(top, bottom, height, 20), color, x, y, z)
  }
  function sign(x, y, z, w, h, map, angle = 0, group = fixed) {
    const m = mesh(panel, new T.MeshBasicMaterial({ map }), x, y, z, group)
    m.rotation.y = angle
    m.scale.set(w, h, 1)
    return m
  }
  const glowMap = painted(128, 128, (p) => {
    const gradient = p.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.25, '#ffffff70')
    gradient.addColorStop(1, '#ffffff00')
    p.fillStyle = gradient
    p.fillRect(0, 0, 128, 128)
  })
  function pool(x, y, z, w, d, color, opacity, vertical = false) {
    const m = mesh(
      panel,
      new T.MeshBasicMaterial({
        color,
        map: glowMap,
        transparent: true,
        depthWrite: false,
        opacity,
        blending: color === '#000000' ? T.NormalBlending : T.AdditiveBlending,
      }),
      x,
      y,
      z,
      scene,
    )
    m.rotation.x = vertical ? 0 : -half
    m.scale.set(w, d, 1)
    return m
  }
  function light(x, y, z, color, power, radius) {
    const point = new T.PointLight(color, power, radius, 1.72)
    point.position.set(x, y, z)
    scene.add(point)
    return point
  }
  // All fixed meshes use the same material palette, including the drawers and train.
  function batch(group) {
    const batches = new Map()
    for (const part of group.children) {
      part.updateMatrix()
      const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()
      geometry.applyMatrix4(part.matrix)
      if (!batches.has(part.material)) batches.set(part.material, [])
      batches.get(part.material).push(geometry)
    }
    group.clear()
    for (const [material, geometry] of batches) {
      group.add(new T.Mesh(mergeGeometries(geometry), material))
      for (const part of geometry) part.dispose()
    }
    scene.add(group)
  }

  scene.background = new T.Color('#071621')
  scene.fog = new T.FogExp2('#0b2330', 0.062)
  scene.add(new T.HemisphereLight('#b5d6df', '#465375', 0.53))
  light(-0.81, 1.68, -1.97, '#ffaf5b', 3.6, 4.9)
  light(-3.22, 2.88, -1.08, '#90e2db', 4.0, 5.4)
  light(3.34, 2.68, -1.55, '#adeaff', 4.1, 4.8)
  light(0.35, 2.77, 1.8, '#86cddd', 4.8, 6.0)
  light(3.73, 2.29, 1.84, '#ffb875', 1.3, 3.1)
  const passing = light(0, 2.42, -5.8, '#84d8ec', 7, 9)

  box(0, -0.05, 0, 9.92, 0.1, 9.36, ceramic)
  box(0, 3.65, 0, 10, 0.2, 9.4, trim)
  for (let j = 0; j < 26; j++) box(0, 3.49, -4.42 + j * 0.35, 10, 0.14, 0.32, steel)
  for (const x of [-5, 5]) {
    box(x, 1.8, 0, 0.22, 3.6, 9.4, ceramic)
    box(x * 0.97, 2.62, 0, 0.08, 0.34, 9.4, jade)
    box(x * 0.97, 2.81, 0, 0.08, 0.04, 9.4, gold)
    box(x * 0.97, 0.11, 0, 0.08, 0.22, 9.4, trim)
    for (const z of [-1.98, 1.23]) {
      box(x * 0.67, 3.26, z, 0.46, 0.22, 2.15, black)
      box(x * 0.67, 3.14, z, 0.35, 0.04, 2.04, bulb)
      pool(x * 0.67, 0.008, z, 1.62, 3.3, '#8bddd9', 0.39)
    }
  }
  box(0, 1.8, 4.54, 10, 3.6, 0.17, ceramic)
  box(0, 2.6, 4.44, 10, 0.32, 0.06, jade)
  box(0, 1.26, 4.32, 1.7, 2.52, 0.21, black)
  for (const side of [-1, 1]) {
    box(side * 0.38, 1.21, 4.19, 0.74, 2.41, 0.13, steel)
    box(side * 0.38, 1.63, 4.12, 0.49, 1.1, 0.02, black)
    box(side * 0.18, 1.04, 4.04, 0.046, 0.37, 0.08, gold)
    box(side * 2.88, 1.48, 4.41, 1.6, 1.9, 0.08, trim)
    for (let i = 0; i < 4; i++) {
      const x = side * 2.88 - 0.57 + (i % 4) * 0.38
      box(x, 1.48, 4.3, 0.34, 1.76, 0.18, steel)
      box(x, 1.28, 4.2, 0.07, 0.14, 0.05, trim)
      for (let j = 0; j < 4; j++) box(x, 2.05 - j * 0.033, 4.2, 0.18, 0.012, 0.02, black)
    }
  }
  sign(
    0,
    2.82,
    4.29,
    1.2,
    0.33,
    painted(512, 144, (p) => {
      p.fillStyle = '#137466'
      p.fillRect(0, 0, 512, 144)
      label(p, '↑   北口   EXIT', 256, 75, 62, '#d9ffea', 'center')
    }),
    Math.PI,
  )

  // Platform, glass mullions, track and motor car.
  box(0, -0.15, -5.12, 33, 0.29, 1.65, steel)
  box(0, 0.008, -5.83, 33, 0.025, 0.19, gold)
  box(0, 1.8, -10.8, 35, 5, 0.2, trim)
  for (const x of [-9, -3, 3, 9]) {
    box(x, 1.85, -10.5, 0.55, 4, 0.58, ceramic)
    box(x, 2.43, -10.1, 4.1, 0.073, 0.2, bulb)
  }
  const train = new T.Group()
  const windowLight = new T.MeshBasicMaterial({ color: '#9ad3cf' })
  const windowFrame = new T.MeshBasicMaterial({ color: '#142e39' })
  const trainSkin = new T.MeshBasicMaterial({ color: '#43606b' })
  const stripe = new T.MeshBasicMaterial({ color: '#974034' })
  for (let i = -5; i <= 5; i++) {
    const x = i * 5.6
    box(x, 1.35, -7.17, 5.59, 2.9, 1.5, trainSkin, train)
    box(x, 0.89, -6.39, 5.59, 0.19, 0.04, stripe, train)
    for (const side of [-1, 1]) {
      const door = x + side * 0.435
      box(door, 1.3, -6.36, 0.864, 2.55, 0.05, windowFrame, train)
      box(door, 1.3, -6.33, 0.8, 2.46, 0.025, trainSkin, train)
      box(door, 1.78, -6.3, 0.56, 1.18, 0.024, windowLight, train)
      const center = x + side * 1.83
      box(center, 1.74, -6.35, 1.69, 1.21, 0.08, windowFrame, train)
      box(center, 1.74, -6.28, 1.54, 1.09, 0.08, windowLight, train)
      box(center, 1.28, -6.21, 1.54, 0.17, 0.02, trainSkin, train)
      box(center - 0.3, 1.74, -6.17, 0.046, 1.08, 0.022, windowFrame, train)
      for (const k of [-0.5, 0.15, 0.58]) {
        box(center + k, 2.17, -6.17, 0.03, 0.25, 0.03, trainSkin, train)
        mesh(new T.TorusGeometry(0.07, 0.015, 4, 10), windowFrame, center + k, 1.99, -6.17, train)
      }
    }
  }
  batch(train)
  box(0, 0.43, -4.31, 10, 0.86, 0.24, jade)
  box(0, 1.97, -4.33, 10, 2.4, 0.013, glass)
  for (const x of [-4.62, -2.82, -1.86, 1.86, 2.82, 4.62]) box(x, 2, -4.26, 0.104, 3.1, 0.16, trim)
  box(0, 0.88, -4.25, 10, 0.09, 0.27, steel)
  box(0, 2.54, -4.25, 10, 0.08, 0.24, trim)
  box(0, 1.67, -4.23, 10, 0.056, 0.03, gold)
  box(0, 3.04, -4.26, 10, 0.96, 0.36, jade)

  // Station light box and bilingual signage.
  const header = painted(1600, 250, (p) => {
    p.fillStyle = '#102831'
    p.fillRect(0, 0, 1600, 250)
    p.fillStyle = '#85bead'
    p.fillRect(0, 228, 1600, 22)
    p.fillStyle = '#b45335'
    p.beginPath()
    p.arc(124, 110, 76, 0, 2 * Math.PI)
    p.fill()
    label(p, '5', 124, 113, 113, '#fffbd7', 'center')
    label(p, '北 街 站', 234, 90, 66, '#d7efe5')
    label(p, 'BEIJIE  STATION', 234, 166, 28, '#73aaa9')
    label(p, '失 物 招 领 处', 810, 90, 91, '#f4ffe3', 'center')
    label(p, 'L O S T    &    F O U N D', 810, 179, 36, '#a1cac3', 'center')
    label(p, '00:17', 1340, 114, 102, '#ff9255', 'center')
  })
  box(0, 2.64, -2.56, 5.8, 0.99, 0.26, black)
  sign(0, 2.64, -2.416, 5.65, 0.88, header)
  for (const x of [-2.25, 2.25]) box(x, 3.3, -2.58, 0.056, 0.64, 0.07, steel)
  pool(0, 2.73, -2.39, 4.62, 1.39, '#b3fff0', 0.115, true)
  pool(1.92, 2.66, -2.38, 1.52, 1.12, '#ff772d', 0.18, true)

  // Counter, intercom, shaded reading light, stamp and paperwork.
  box(0, 0.51, -2.46, 4.97, 1.02, 1.12, jade)
  for (let i = 0; i < 39; i++) box(-2.39 + i * 0.126, 0.47, -1.887, 0.109, 0.76, 0.031, trim)
  for (const y of [0.12, 0.88]) box(0, y, -1.857, 4.97, 0.018, 0.05, gold)
  round(0, 1.035, -2.45, 5.1, 0.12, 1.34, 0.024, '#4b372c')
  pool(0, 0.007, -1.72, 8.2, 1.66, '#000000', 1)
  for (const x of [-3.52, 3.54]) pool(x, 0.007, -1.86, 3.2, 1.47, '#000000', 0.89)
  for (const x of [-4.73, 4.73]) pool(x, 0.007, 0, 1.8, 10.3, '#000000', 0.66)
  pool(-0.86, 1.098, -2.38, 2.3, 1.18, '#ffbb70', 0.51)
  pool(-0.9, 0.008, -0.72, 1.64, 3.76, '#f89d42', 0.28)
  cylinder(-0.89, 1.15, -2.31, 0.11, 0.2, 0.1, gold)
  cylinder(-0.89, 1.46, -2.31, 0.026, 0.026, 0.67, gold)
  cylinder(-0.89, 1.85, -2.31, 0.138, 0.334, 0.24, jade)
  cylinder(-0.89, 1.73, -2.31, 0.34, 0.34, 0.035, amber)
  pool(-0.89, 1.69, -1.95, 1.19, 0.78, '#ffaf48', 0.51, true)
  round(0, 1.17, -2.15, 0.49, 0.148, 0.38, 0.047, black)
  round(0, 1.31, -2.26, 0.58, 0.076, 0.115, 0.034, red)
  for (const x of [-0.224, 0.224]) cylinder(x, 1.28, -2.26, 0.082, 0.093, 0.12, red)
  for (let i = 0; i < 12; i++)
    box(-0.075 + (i % 3) * 0.07, 1.255, -2.15 + Math.floor(i / 3) * 0.047, 0.055, 0.029, 0.032, ivory)
  const indicator = new T.MeshBasicMaterial({ color: '#ff3b27' })
  box(0.18, 1.25, -2.07, 0.043, 0.016, 0.034, indicator)
  const ring = pool(0, 1.32, -1.95, 0.72, 0.4, '#ff4217', 0.46, true)
  for (let i = 0; i < 6; i++) {
    box(0.68, 1.102 + i * 0.009, -2.1, 0.44, 0.009, 0.33, i % 2 ? paper : ivory).rotation.y = i * 0.056
    box(1.77 + i * 0.074, 1.39, -2.56, 0.073, 0.58, 0.38, i % 2 ? steel : jade)
    box(1.77 + i * 0.074, 1.52, -2.361, 0.045, 0.19, 0.012, paper)
  }
  cylinder(1.3, 1.14, -2.11, 0.084, 0.084, 0.09, red)
  cylinder(1.3, 1.23, -2.11, 0.052, 0.023, 0.12, '#603a1e')
  cylinder(-1.48, 1.235, -2.16, 0.116, 0.106, 0.28, ivory)
  cylinder(-1.48, 1.38, -2.16, 0.118, 0.118, 0.009, trim)
  cylinder(-1.48, 1.386, -2.16, 0.106, 0.106, 0.006, paper)
  mesh(new T.TorusGeometry(0.073, 0.016, 6, 16), ivory, -1.586, 1.25, -2.16)
  for (const x of [-1.49, -0.89, 0, 0.68, 1.3]) pool(x, 1.099, -2.19, 0.83, 0.69, '#000000', 0.89)
  const form = sign(
    0.68,
    1.154,
    -2.1,
    0.432,
    0.327,
    painted(400, 300, (p) => {
      p.fillStyle = '#d0b792'
      p.fillRect(0, 0, 400, 300)
      label(p, '失 物 移 交 单', 200, 47, 34, '#685634', 'center')
      p.strokeStyle = '#876e47'
      p.lineWidth = 3
      for (let j = 0; j < 4; j++) p.strokeRect(35, 89 + j * 42, 330, 42)
      p.strokeStyle = '#b13a20'
      p.lineWidth = 6
      p.beginPath()
      p.arc(298, 219, 42, 0, 2 * Math.PI)
      p.stroke()
      label(p, '归档', 298, 219, 27, '#b13a20', 'center')
    }),
  )
  form.rotation.set(-half, 0.28, 0, 'YXZ')
  sign(
    0,
    0.54,
    -1.84,
    1.58,
    0.41,
    painted(796, 208, (p) => {
      p.fillStyle = '#102629'
      p.fillRect(0, 0, 796, 208)
      p.strokeStyle = '#ac884c'
      p.lineWidth = 4
      p.strokeRect(12, 12, 772, 184)
      label(p, '夜 间 服 务 窗 口', 398, 84, 62, '#e5c286', 'center')
      label(p, 'NIGHT   SERVICE    ·    23:00 – 01:00', 398, 152, 25, '#ae8959', 'center')
    }),
  )

  // Three tagged umbrellas and the lit display cabinet.
  box(-3.53, 0.14, -2.34, 1.46, 0.25, 0.69, trim)
  for (const x of [-4.17, -2.89]) cylinder(x, 0.61, -2.13, 0.034, 0.034, 1.1, steel)
  box(-3.53, 1.04, -2.13, 1.34, 0.054, 0.054, steel)
  for (let i = 0; i < 3; i++) {
    const x = -3.98 + i * 0.45
    const handle = i === 0 ? ivory : gold
    cylinder(x, 0.85, -2.33, 0.122, 0.019, 1.21, black)
    cylinder(x, 1.54, -2.33, 0.024, 0.024, 0.235, handle)
    mesh(new T.TorusGeometry(0.09, 0.025, 8, 25, Math.PI), handle, x + 0.09, 1.65, -2.33)
    cylinder(x + 0.18, 1.61, -2.33, 0.025, 0.025, 0.08, handle)
    cylinder(x, 1.35, -2.33, 0.119, 0.114, 0.054, '#2d91c7')
    if (i < 2) box(x + 0.09, 1.24, -2.19, 0.046, 0.24, 0.022, '#2d91c7').rotation.z = 0.4
    sign(
      x,
      0.89,
      -2.08,
      0.19,
      0.22,
      painted(96, 112, (p) => {
        p.fillStyle = '#d8c499'
        p.fillRect(0, 0, 96, 112)
        label(p, 'ABC'[i], 48, 60, 72, '#3c4145', 'center')
      }),
    )
  }
  box(3.56, 0.4, -2.39, 1.84, 0.8, 1, trim)
  box(3.56, 0.81, -2.39, 1.84, 0.05, 1, jade)
  box(3.56, 1.11, -2.39, 1.84, 0.62, 1, glass)
  for (const x of [2.65, 4.46]) for (const z of [-2.87, -1.9]) box(x, 1.09, z, 0.04, 0.65, 0.04, steel)
  box(3.56, 1.44, -2.39, 1.88, 0.09, 1, trim)
  box(3.56, 1.404, -1.87, 1.81, 0.026, 0.03, bulb)
  for (let i = 0; i < 3; i++) {
    const x = 3.03 + i * 0.54
    box(x, 1.02, -2.22, 0.095, 0.36, 0.056, i === 1 ? steel : black)
    cylinder(x, 1.04, -2.17, 0.104, 0.104, 0.08, i === 2 ? gold : ivory).rotation.x = half
    cylinder(x, 1.04, -2.119, 0.086, 0.086, 0.02, black).rotation.x = half
    const minutes = [17, 10, 24][i]
    for (const [angle, length] of [
      [(minutes * Math.PI) / 30, 0.078],
      [(minutes * Math.PI) / 360, 0.05],
    ]) {
      box(
        x + (Math.sin(angle) * length) / 2,
        1.04 + (Math.cos(angle) * length) / 2,
        -2.1,
        0.008,
        length,
        0.01,
        ivory,
      ).rotation.z = -angle
    }
    pool(x, 0.838, -2.22, 0.49, 0.45, '#000000', 0.95)
  }
  light(3.46, 1.26, -1.92, '#abf1ff', 0.36, 1.1)

  const timetable = painted(768, 640, (p) => {
    p.fillStyle = '#112427'
    p.fillRect(0, 0, 768, 640)
    p.fillStyle = '#167570'
    p.fillRect(0, 0, 768, 122)
    label(p, '北街站    行车记录', 52, 62, 49, '#daf4eb')
    label(p, '07.19', 710, 62, 45, '#f1c977', 'right')
    label(p, '时刻                运行状态                  档案', 57, 181, 31, '#96b3ab')
    const rows = [
      '00:03     回库车        0703',
      '00:10     末班车        0719',
      '00:17     空车通过    0717',
    ]
    rows.forEach((text, i) => {
      p.fillStyle = '#426361'
      p.fillRect(56, 231 + i * 125, 652, 2)
      label(p, text, 57, 291 + i * 125, 47, '#f5bd6d')
    })
  })
  box(-4.74, 1.66, 1.36, 0.24, 1.88, 2.2, black)
  sign(-4.61, 1.66, 1.36, 2.1, 1.75, timetable, half)
  box(4.76, 1.27, 1.54, 0.44, 2.54, 2.86, black)
  const drawer = new T.Group()
  for (let i = 0; i < 24; i++) {
    const z = 0.49 + (i % 4) * 0.7
    const y = 0.24 + Math.floor(i / 4) * 0.41
    const group = i === 14 ? drawer : fixed
    box(4.56, y, z, 0.38, 0.397, 0.683, steel, group)
    box(4.344, y - 0.047, z, 0.067, 0.04, 0.23, gold, group)
    box(4.354, y + 0.082, z, 0.024, 0.089, 0.2, paper, group)
    if (i !== 14) {
      for (let j = 0; j < 3; j++) {
        box(4.34, y + 0.104 - j * 0.021, z - 0.012, 0.008, 0.008, j === 2 ? 0.086 : 0.128, trim)
      }
    }
  }
  sign(
    4.339,
    1.552,
    1.89,
    0.19,
    0.08,
    painted(240, 100, (p) => {
      p.fillStyle = '#e3c591'
      p.fillRect(0, 0, 240, 100)
      label(p, '0719', 120, 52, 73, '#472821', 'center')
    }),
    -half,
    drawer,
  )
  batch(drawer)
  batch(fixed)
  let stage = 0
  return {
    update(value) {
      stage = value
    },
    animate(t) {
      train.position.x = 5.6 * ((t * 0.23) % 1)
      passing.position.x = 4.7 * Math.sin(t * 0.8)
      drawer.position.x = T.MathUtils.lerp(drawer.position.x, stage >= 4 ? -0.31 : 0, 0.14)
      const ringing = stage === 0 && Math.sin(5.5 * t) > 0
      indicator.color.set(ringing ? '#ff6925' : '#411b17')
      ring.visible = ringing
    },
  }
}
