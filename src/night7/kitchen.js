import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function canvasMap(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function paintSurface(base, pattern) {
  const map = canvasMap(768, 768, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    if (pattern === 'tile') {
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 12; j++) {
          ctx.fillStyle = (i + j) % 2 ? '#38505a' : '#c3b699'
          ctx.fillRect(i * 64, j * 64, 62, 62)
        }
    } else if (pattern === 'wood') {
      for (let i = 0; i < 4500; i++) {
        ctx.fillStyle = Math.random() < 0.5 ? '#1a0f0229' : '#ffe4af27'
        ctx.fillRect(Math.random() * 768 - 120, Math.random() * 768, Math.random() * 216, 0.8)
      }
    } else if (pattern === 'wall') {
      for (let y = 448; y < 768; y += 64)
        for (let x = 0; x < 768; x += 64) {
          ctx.fillStyle = '#436468'
          ctx.fillRect(x, y, 62, 62)
        }
    }
    const pixels = ctx.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = (Math.random() - 0.5) * 23
      for (let c = 0; c < 3; c++) pixels.data[i + c] += v
    }
    ctx.putImageData(pixels, 0, 0)
    for (let k = 0; k < 4; k++) {
      const edge = ctx.createLinearGradient(0, 0, 72, 0)
      edge.addColorStop(0, '#050e1bbb')
      edge.addColorStop(1, '#050e1b00')
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, w, h)
      ctx.translate(w, 0)
      ctx.rotate(Math.PI / 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: pattern === 'tile' ? 0.33 : 0.76 })
}

export function build(scene) {
  scene.background = new T.Color(0x071223)
  scene.fog = new T.FogExp2(0x07182a, 0.05)
  scene.add(new T.HemisphereLight(0xa9caef, 0x8895a7, 0.49))
  const materials = new Map()
  const cube = new T.BoxGeometry()
  const plane = new T.PlaneGeometry()
  const fixed = new T.Group()
  const paint = (color) => new T.MeshBasicMaterial({ color })
  function shape(geometry, material, x, y, z, parent = fixed) {
    if (typeof material === 'number') {
      if (!materials.has(material))
        materials.set(material, new T.MeshStandardMaterial({ color: material }))
      material = materials.get(material)
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(mat, x, y, z, w, h, d, parent) {
    const m = shape(cube, mat, x, y, z, parent)
    m.scale.set(w, h, d)
    return m
  }
  function round(mat, x, y, z, top, bottom, h, parent) {
    const geo = new T.CylinderGeometry(top, bottom, h, 24)
    return shape(geo, mat, x, y, z, parent)
  }
  function poster(mat, x, y, z, w, h, angle = 0, parent) {
    const p = shape(plane, mat, x, y, z, parent)
    p.scale.set(w, h, 1)
    p.rotation.y = angle
    return p
  }
  function lamp(color, intensity, x, y, z) {
    const bulb = new T.PointLight(color, intensity, 6)
    bulb.position.set(x, y, z)
    scene.add(bulb)
    return bulb
  }
  const shadowMap = canvasMap(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 7, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.6, '#ffffff66')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const shade = new T.MeshBasicMaterial({
    map: shadowMap,
    color: 0x020710,
    transparent: true,
    depthWrite: false,
  })
  function shadow(x, z, w, d, y = 0.008, parent) {
    const p = poster(shade, x, y, z, w, d, 0, parent)
    p.rotation.x = -Math.PI / 2
  }
  const wood = paintSurface('#855940', 'wood')
  const wall = paintSurface('#aaa28c', 'wall')
  const cream = 0xd8cbb1,
    blue = 0x34617b,
    dark = 0x142632
  const metal = new T.MeshStandardMaterial({ color: 0xc3cecd, roughness: 0.22, metalness: 0.36 })
  const floor = paintSurface('#17202a', 'tile')
  poster(floor, 0, 0, 0, 7, 7).rotation.x = -Math.PI / 2
  poster(wall, 0, 3, 0, 7, 7).rotation.x = Math.PI / 2
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    const x = -Math.sin(angle),
      z = -Math.cos(angle)
    poster(wall, 3.5 * x, 1.5, 3.5 * z, 7, 3, angle)
    box(dark, 3.46 * x, 0.06, 3.46 * z, 7, 0.12, 0.08).rotation.y = angle
    box(dark, 3.44 * x, 2.95, 3.44 * z, 7, 0.12, 0.12).rotation.y = angle
  }
  // Rain-lit kitchen window beyond the preparation counter.
  const city = new T.TextureLoader().load('city.webp')
  city.colorSpace = T.SRGBColorSpace
  poster(new T.MeshBasicMaterial({ map: city }), 0.18, 1.86, -3.45, 3.76, 1.72)
  for (const x of [-1.72, -0.45, 0.84, 2.07]) box(dark, x, 1.86, -3.41, 0.07, 1.86, 0.093)
  for (const y of [0.98, 2.37, 2.74]) box(dark, 0.18, y, -3.41, 3.88, 0.069, 0.093)
  for (let i = 0; i < 7; i++)
    box(0x556266, 0.18, 2.8 - i * 0.06, -3.31, 3.9, 0.017, 0.107).rotation.x = -0.46
  const moon = lamp(0x47dafe, 3, 0.4, 2.15, -2.62)
  const fill = lamp(0xffcb96, 1.08, 0, 2.17, 2.48)
  const danger = lamp(0xff3925, 0, -2.09, 1.78, -1.61)
  box(wood, 0.74, 0.46, -3.13, 5.47, 0.92, 0.68)
  box(cream, 0.74, 0.93, -3.13, 5.5, 0.08, 0.79)
  for (let i = 0; i < 8; i++) {
    const x = -1.62 + i * 0.67
    box(0x305558, x, 0.49, -2.77, 0.65, 0.78, 0.05)
    box(metal, x, 0.81, -2.73, 0.25, 0.02, 0.035)
  }
  shadow(0.74, -2.82, 6.5, 1.1)
  for (const [x, y] of [
    [-0.95, 0.991],
    [-0.32, 0.991],
  ])
    round(dark, x, y, -3.09, 0.224, 0.224, 0.031)
  round(0x71624b, -0.95, 1.12, -3.09, 0.21, 0.176, 0.232)
  round(dark, -0.95, 1.252, -3.09, 0.06, 0.223, 0.051)
  round(0x53342b, -0.95, 1.298, -3.09, 0.04, 0.04, 0.051)
  for (const x of [-1.19, -0.71]) box(dark, x, 1.174, -3.09, 0.13, 0.03, 0.059)
  box(metal, 0.78, 0.978, -3.09, 0.94, 0.03, 0.52)
  box(dark, 0.78, 0.994, -3.09, 0.86, 0.009, 0.46)
  round(metal, 0.78, 1.2, -3.37, 0.022, 0.022, 0.48)
  box(metal, 0.78, 1.44, -3.22, 0.046, 0.046, 0.329)
  round(metal, 0.78, 1.39, -3.08, 0.022, 0.022, 0.12)
  for (let i = 0; i < 3; i++) {
    const x = 1.55 + i * 0.14
    round([0x913723, 0xbf834a, 0x2b5146][i], x, 1.11, -3.18, 0.048, 0.06, 0.295)
    round(dark, x, 1.306, -3.18, 0.022, 0.038, 0.104)
  }
  // Landline and its call indicator.
  box(dark, 2.61, 1.021, -2.97, 0.41, 0.12, 0.292)
  box(0x202d39, 2.61, 1.119, -3.056, 0.434, 0.067, 0.087)
  for (const x of [2.449, 2.771]) box(0x222835, x, 1.115, -3.05, 0.119, 0.093, 0.137)
  for (let i = 0; i < 12; i++)
    box(cream, 2.55 + (i % 4) * 0.044, 1.089, -2.946 + Math.floor(i / 4) * 0.046, 0.038, 0.017, 0.033)
  const ringing = paint(0x285242)
  box(ringing, 2.452, 1.09, -2.895, 0.046, 0.023, 0.062)

  // The refrigerator carries a hand-lettered print of each rule set.
  box(dark, -2.58, 1.032, -3, 0.999, 2.09, 0.79)
  for (const [y, h] of [
    [0.41, 0.807],
    [1.457, 1.233],
  ]) {
    box(0x90b6ae, -2.58, y, -2.591, 0.994, h, 0.074)
    box(metal, -2.17, y, -2.51, 0.041, 0.37, 0.072)
  }
  shadow(-2.54, -2.62, 1.96, 1.49)
  const papers = ['入住须知', '合租须知'].map((title, i) => {
    const map = canvasMap(420, 566, (c, w, h) => {
      c.fillStyle = '#e5d2ad'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#323635'
      c.font = 'bold 42px serif'
      c.fillText(title, 104, 98)
      c.font = '26px serif'
      c.fillText('一　工牌挂在门边', 35, 190)
      c.fillText('三　蓝拖鞋留给陈屿', 35, 337)
      c.fillStyle = i ? '#b63c30' : '#323635'
      c.fillText(i ? '二　给第三个人留饭' : '二　只摆两副碗筷', 35, 263)
      c.fillText(i ? '四　只有陈屿能提退租' : '四　两人均可退租', 35, 411)
      c.font = '25px cursive'
      c.fillText('陈屿   林澈', 215, 523)
    })
    const paper = poster(new T.MeshStandardMaterial({ map }), -2.64, 1.44, -2.54, 0.485, 0.64, 0, scene)
    paper.rotation.z = 0.068
    paper.visible = !i
    return paper
  })
  round(0xaa2822, -2.69, 1.72, -2.531, 0.04, 0.04, 0.03).rotation.x = Math.PI / 2

  // Three places around a table for two.
  box(wood, 0.4, 0.781, -0.62, 1.73, 0.112, 1.12)
  for (const x of [-0.35, 1.15])
    for (const z of [-1.048, -0.19]) box(wood, x, 0.39, z, 0.095, 0.78, 0.095)
  shadow(0.4, -0.62, 2.66, 2.84)
  for (const z of [-1.41, 0.226]) {
    box(wood, 0.39, 0.446, z, 0.51, 0.063, 0.483)
    const edge = z > 0 ? z + 0.212 : z - 0.215
    for (const x of [0.18, 0.596]) {
      box(wood, x, 0.485, edge, 0.045, 0.95, 0.045)
      box(wood, x, 0.21, 2 * z - edge, 0.045, 0.42, 0.045)
    }
    box(wood, 0.39, 0.865, edge, 0.464, 0.174, 0.043)
    shadow(0.39, z, 0.924, 0.97)
  }
  const extra = new T.Group()
  scene.add(extra)
  const soup = [
    [-0.135, -0.49, blue, 1],
    [0.398, -0.823, cream, -1],
    [0.93, -0.49, cream, 1],
  ]
  for (const [x, z, rim, side] of soup) {
    const group = x === 0.93 ? extra : fixed
    round(cream, x, 0.898, z, 0.137, 0.072, 0.12, group)
    round(rim, x, 0.965, z, 0.146, 0.146, 0.026, group)
    round(0xb96f30, x, 0.98, z, 0.124, 0.124, 0.01, group)
    for (let i = 0; i < 7; i++) {
      box(
        0x447333,
        x + 0.073 * Math.sin(i),
        0.988,
        z + 0.084 * Math.cos(i * 2),
        0.026,
        0.008,
        0.011,
        group,
      ).rotation.y = i
    }
    for (const d of [0.169, 0.186]) box(wood, x + side * d, 0.847, z, 0.011, 0.014, 0.28, group)
    shadow(x, z, 0.39, 0.39, 0.838, group)
  }
  const warm = lamp(0xffaa4d, 4.1, 0.4, 1.867, -0.62)
  const fabric = paint(0xffc269)
  round(dark, 0.4, 2.68, -0.62, 0.016, 0.016, 0.667)
  round(fabric, 0.4, 2.215, -0.62, 0.087, 0.34, 0.311)
  round(0x752b10, 0.4, 2.061, -0.62, 0.353, 0.354, 0.018)
  const inner = paint(0xffe3aa)
  round(inner, 0.4, 2.047, -0.62, 0.32, 0.32, 0.012)
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: shadowMap,
      color: 0xff991e,
      opacity: 0.32,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(glow)
  glow.position.set(0.4, 2.023, -0.62)
  glow.scale.set(2, 1.73, 1)

  // A coat, ID lanyard and the apartment entrance.
  box(wood, -3.424, 1.92, 1.56, 0.14, 0.182, 1.77)
  for (const z of [0.91, 1.55, 2.18]) box(metal, -3.29, 1.92, z, 0.21, 0.04, 0.039)
  box(wood, -3.124, 0.31, 1.57, 0.735, 0.613, 1.47)
  box(0x212632, -3.124, 0.631, 1.57, 0.757, 0.041, 1.51)
  shadow(-3.19, 1.58, 1.33, 2.11)
  const coat = shape(new T.CylinderGeometry(0.17, 0.26, 1, 32, 16, true), cream, -3.23, 1.254, 1.637)
  const cloth = coat.geometry.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const u = cloth.getY(i) + 0.5
    const z = cloth.getZ(i)
    cloth.setXYZ(i, cloth.getX(i) * 0.435 + 0.012 * Math.sin(z * 60 + u * 2), u - 0.5, z * 1.51)
  }
  coat.geometry.computeVertexNormals()
  for (const dir of [-1, 1])
    box(blue, -3.088, 1.615, 1.56 + dir * 0.073, 0.018, 0.588, 0.032).rotation.x = -dir * 0.25
  box(0x1b415f, -3.07, 1.235, 1.56, 0.043, 0.231, 0.164)
  box(cream, -3.045, 1.229, 1.56, 0.018, 0.191, 0.144)
  box(0x456076, -3.033, 1.254, 1.56, 0.012, 0.077, 0.067)
  box(dark, 0, 1.17, 3.428, 1.473, 2.34, 0.144)
  box(wood, 0, 1.126, 3.34, 1.214, 2.237, 0.074)
  for (const y of [0.48, 1.618]) box(0x653d2a, 0, y, 3.29, 1.02, y < 1 ? 0.666 : 0.962, 0.048)
  box(metal, -0.47, 1.037, 3.238, 0.089, 0.315, 0.06)
  box(metal, -0.391, 1.06, 3.184, 0.214, 0.041, 0.053)
  for (let i = 0; i < 12; i++) {
    const link = shape(
      new T.TorusGeometry(0.017, 0.004, 5, 10),
      metal,
      -0.671 + 0.026 * i,
      1.435 - 0.074 * Math.sin((i / 11) * Math.PI),
      3.198,
    )
    link.rotation.x = i % 2 ? 0.92 : 0
  }
  box(paint(0xffac66), 0, 0.021, 3.208, 1.21, 0.018, 0.027)
  box(wood, 3.041, 0.473, 2.297, 0.79, 0.945, 1.88)
  for (const y of [0.188, 0.491, 0.779]) box(0x45291e, 2.627, y, 2.291, 0.065, 0.267, 1.672)
  for (const z of [2.04, 2.34]) {
    const sole = round(blue, 2.264, 0.047, z, 0.129, 0.129, 0.058)
    sole.scale.x = 1.654
    const slipper = shape(
      new T.SphereGeometry(0.126, 16, 8, 0, Math.PI * 2, 0, 1.57),
      blue,
      2.332,
      0.078,
      z,
    )
    slipper.scale.set(1.125, 0.68, 0.897)
    shadow(2.264, z, 0.67, 0.345)
  }
  // Wall clock and hanging pan above the tiled wall.
  round(dark, 3.428, 2.23, -0.54, 0.305, 0.305, 0.105).rotation.z = Math.PI / 2
  round(cream, 3.367, 2.23, -0.54, 0.276, 0.276, 0.016).rotation.z = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(
      dark,
      3.35,
      2.23 + 0.238 * Math.cos(a),
      -0.54 + 0.238 * Math.sin(a),
      0.024,
      0.035,
      0.01,
    ).rotation.x = a
  }
  for (const [length, angle] of [
    [0.142, 1.193],
    [0.212, 1.78],
  ]) {
    box(
      dark,
      3.326,
      2.23 + (length / 2) * Math.cos(angle),
      -0.54 + (length / 2) * Math.sin(angle),
      0.023,
      length,
      0.019,
    ).rotation.x = angle
  }
  for (const z of [-1.66, -0.97, -0.28]) {
    box(metal, -3.33, 2.08, z, 0.283, 0.045, 0.041)
    box(dark, -3.206, 1.855, z, 0.056, 0.455, 0.044)
    round(0x3f4245, -3.227, 1.551, z, 0.183, 0.222, 0.09).rotation.z = Math.PI / 2
  }

  // Bake the many static props into one draw call per finish.
  const batches = new Map()
  for (const item of fixed.children) {
    item.updateMatrix()
    const geometry = item.geometry.clone().applyMatrix4(item.matrix)
    if (!batches.has(item.material)) batches.set(item.material, [])
    batches.get(item.material).push(geometry)
  }
  for (const [material, items] of batches) {
    scene.add(new T.Mesh(mergeGeometries(items), material))
  }
  let darkened = false
  return {
    turn() {
      darkened = true
      extra.visible = false
      papers[0].visible = false
      papers[1].visible = true
      fabric.color.setHex(0x481b16)
      inner.color.setHex(0x451d21)
      glow.visible = false
      warm.intensity = 0.08
      moon.intensity = 4
      fill.intensity = 0.15
    },
    restore() {
      darkened = false
      papers[0].visible = true
      papers[1].visible = false
      fabric.color.setHex(0xffb863)
      inner.color.setHex(0xffda91)
      glow.visible = true
      warm.intensity = 3
      fill.intensity = 1
    },
    animate(t) {
      danger.intensity = darkened ? 0.94 + 0.65 * Math.sin(3.21 * t) : 0
      ringing.color.setHex(darkened && Math.sin(7 * t) > 0 ? 0xff3130 : 0x285242)
      glow.position.x = 0.4 + 0.023 * Math.sin(t)
    },
  }
}
