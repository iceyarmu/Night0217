import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { water } from './water.js'

const half = Math.PI / 2
const iron = 0x192634,
  chrome = 0xc3dcdf,
  blue = 0x105a89,
  red = 0xe13439,
  white = 0xf6f9f7

function painted(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function ceramic() {
  return painted(512, 512, (ctx) => {
    ctx.fillStyle = '#465356'
    ctx.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 64)
      for (let y = 0; y < 512; y += 64) {
        const l = 62 + Math.random() * 9
        ctx.fillStyle = 'hsl(190 19% ' + l + '%)'
        ctx.fillRect(x + 1, y + 1, 62, 62)
        ctx.strokeStyle = '#ffffff36'
        ctx.strokeRect(x + 2, y + 2, 60, 60)
      }
    const image = ctx.getImageData(0, 0, 512, 512)
    for (let i = 0; i < image.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 29
      for (let j = 0; j < 3; j++) image.data[i + j] += noise
    }
    ctx.putImageData(image, 0, 0)
  })
}

export function buildPool(scene) {
  scene.background = new T.Color(0x03141d)
  scene.fog = new T.FogExp2(0x0b2835, 0.036)
  const air = scene.fog
  const sea = new T.FogExp2(0x034459, 0.128)
  const staticParts = []
  function part(geometry, color, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const c = new T.Color(color)
    const data = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) c.toArray(data, i)
    g.setAttribute('color', new T.BufferAttribute(data, 3))
    staticParts.push(g.translate(x, y, z))
  }
  function box(color, x, y, z, w, h, d, angle = 0) {
    part(new T.BoxGeometry(w, h, d).rotateZ(angle), color, x, y, z)
  }
  function rod(x, y, z, dx, dy, dz, r = 0.025, color = chrome) {
    const direction = new T.Vector3(dx, dy, dz)
    const geometry = new T.CylinderGeometry(r, r, direction.length(), 10)
    geometry.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize()),
    )
    part(geometry, color, x + dx / 2, y + dy / 2, z + dz / 2)
  }
  function plane(mat, x, y, z, w, h, turn = 0, slope = 0) {
    const obj = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    obj.position.set(x, y, z)
    obj.rotation.set(slope, turn, 0, 'YXZ')
    scene.add(obj)
    return obj
  }
  function light(x, y, z, strength, range, color = 0x79e9ff) {
    const bulb = new T.PointLight(color, strength, range)
    bulb.position.set(x, y, z)
    scene.add(bulb)
    return bulb
  }
  const tiled = ceramic()
  const poolTile = new T.MeshPhongMaterial({
    map: tiled,
    shininess: 50,
    specular: 0x5f8899,
    bumpMap: tiled,
    bumpScale: 0.006,
  })
  tiled.wrapS = tiled.wrapT = T.RepeatWrapping
  function tile(x, y, z, w, h, turn = 0, slope = 0, size = 0.26) {
    const { geometry } = plane(poolTile, x, y, z, w, h, turn, slope)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * w) / (8 * size), (uv.getY(i) * h) / (8 * size))
  }

  const halo = painted(128, 128, (ctx) => {
    const fill = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    fill.addColorStop(0, '#ffffffff')
    fill.addColorStop(0.27, '#ffffff74')
    fill.addColorStop(1, '#ffffff00')
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, 128, 128)
  })
  const shadow = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    color: 0x01030b,
  })
  function glow(x, y, z, w, h, color = 0x7bedff, opacity = 0.5) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        transparent: true,
        opacity,
        depthWrite: false,
        color,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    scene.add(sprite)
  }
  function sign(label, x, y, z, w, h, turn = 0, background = '#0d1b25', ink = '#d2eff2', slope = 0) {
    const width = 512,
      height = Math.round((width * h) / w)
    const map = painted(width, height, (ctx) => {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)
      ctx.font = 'bold ' + Math.round(height * 0.68) + 'px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = ink
      ctx.fillText(label, width / 2, height * 0.535, width * 0.91)
    })
    return plane(new T.MeshBasicMaterial({ map }), x, y, z, w, h, turn, slope)
  }

  // Basement hall: tiled deck, exposed trusses and fluorescent strips.
  scene.add(new T.HemisphereLight(0x8fccdf, 0x31708d, 0.56))
  light(0, 3, 10, 25, 13)
  light(-4.5, 3, -3, 22, 13)
  light(4, 3, -9, 17, 13)
  light(1, -1.8, 3, 9, 9)
  light(5, -1.86, -5.4, 5, 5)
  const alarm = light(0, 3.38, -13.9, 19, 6, 0xff2120)
  const fluorescent = new T.MeshBasicMaterial({ color: new T.Color(1.4, 2.4, 2.9) })
  const submergedLamp = new T.MeshBasicMaterial({ color: 0xa7ffff })
  tile(0, -3, 0, 12, 22, 0, -half, 0.125)
  box(0x14232b, 0, 6, 0, 18, 0.08, 30)
  for (const side of [-1, 1]) {
    tile(0, 0, 13 * side, 18, 4, 0, -half)
    tile(7.5 * side, 0, 0, 3, 22, 0, -half)
    tile(0, 3, 15 * side, 18, 6, side > 0 ? Math.PI : 0)
    tile(9 * side, 3, 0, 30, 6, -side * half)
    tile(6 * side, -1.5, 0, 22, 3, -side * half, 0, 0.125)
    tile(0, -1.5, 11 * side, 12, 3, side > 0 ? Math.PI : 0, 0, 0.125)
    box(iron, 8.98 * side, 1.09, 0, 0.05, 0.32, 30)
    box(iron, 0, 1.09, 14.98 * side, 18, 0.32, 0.05)
    box(blue, 8.98 * side, 1.32, 0, 0.05, 0.055, 30)
    box(blue, 0, 1.32, 14.98 * side, 18, 0.055, 0.05)
    box(iron, side * 6.19, 0.002, 0, 0.18, 0.021, 22.64)
    box(iron, 0, 0.002, side * 11.21, 12.55, 0.021, 0.18)
    for (const z of [-8, -3, 2, 7]) {
      plane(submergedLamp, side * 5.97, -1.21, z, 0.82, 0.08, -half * side)
      glow(5.9 * side, -1.21, z, 1.76, 1.45)
    }
    for (let i = 0; i < 5; i++) {
      const z = 5 * i - 10
      box(0x314650, side * 8.8, 2.95, z + 2.5, 0.49, 5.9, 0.48)
      for (const y of [4.12, 4.47, 4.82]) box(iron, side * 8.93, y, z, 0.14, 0.28, 4.3)
      box(iron, side * 4.52, 5.04, z, 3.95, 0.11, 0.41)
      for (const x of [2.98, 6.1]) rod(x * side, 5, z, 0, 1, 0, 0.021, iron)
      plane(fluorescent, side * 4.52, 4.976, z, 3.85, 0.31, 0, half)
      glow(side * 4.52, 4.957, z, 6, 1.45, 0xa7edff, 0.32)
      if (i % 2 === 0) {
        plane(fluorescent, side * 8.86, 2.87, z, 2.72, 0.11, -side * half)
        glow(side * 8.8, 2.87, z, 4.61, 1.83, 0x82f4ff, 0.4)
      }
    }
    for (const x of [1.43, 1.98, 7.64]) rod(side * x, 5.55, -15, 0, 0, 30, 0.112, 0x3c4752)
    for (const z of [-7.6, 7.6]) {
      for (const dz of [-0.28, 0.28]) {
        rod(5.8 * side, -1.21, z + dz, 0, 1.69, 0, 0.04)
        rod(6.56 * side, 0, z + dz, 0, 0.48, 0, 0.04)
        part(new T.TorusGeometry(0.38, 0.045, 8, 22, Math.PI), chrome, side * 6.18, 0.48, z + dz)
      }
      for (const y of [-0.26, -0.55, -0.84, -1.13]) box(chrome, 5.79 * side, y, z, 0.15, 0.049, 0.62)
    }
  }
  for (let i = 0; i < 6; i++) box(0x2e4048, 0, 5.7, i * 5 - 12.5, 18, 0.53, 0.43)
  for (let x = -5; x <= 5; x += 2) {
    // Lane markings and block numbers face the starting end.
    box(0x0c293d, x, -3, 0, 0.23, 0.009, 18)
    for (const side of [-1, 1]) {
      box(iron, x, -3, side * 9, 1.23, 0.009, 0.23)
      box(blue, x, -1.52, side * 10.99, 0.24, 2.97, 0.01)
      box(blue, x, -1, side * 10.985, 0.92, 0.21, 0.012)
    }
    box(white, x, 0.07, 11.51, 0.58, 0.14, 0.65)
    box(white, x, 0.31, 11.51, 0.3, 0.47, 0.42)
    box(white, x, 0.525, 11.48, 0.71, 0.12, 0.8)
    box(blue, x, 0.603, 11.48, 0.706, 0.05, 0.788)
    rod(x - 0.31, 0.39, 11, 0.62, 0, 0)
    for (const signX of [-1, 1]) rod(x + signX * 0.27, 0.39, 11, 0, 0.1, 0.11)
    sign(String((x + 7) / 2), x, 0.294, 11.727, 0.224, 0.25, 0, '#091b29', '#a0c0cc')
    plane(shadow, x, 0.016, 11.55, 1.43, 1.8, 0, -half)
  }

  // The lane lines share one instanced draw call.
  const floats = new T.InstancedMesh(
    new T.CylinderGeometry(0.058, 0.058, 0.18, 9).rotateX(half),
    new T.MeshPhongMaterial(),
    5 * 110,
  )
  let idx = 0
  const mat = new T.Matrix4()
  for (let x = -4; x <= 4; x += 2)
    for (let i = 0; i < 110; i++) {
      const tint = i < 16 || i >= 94 ? red : i % 10 < 4 ? white : blue
      floats.setMatrixAt(idx, mat.makeTranslation(x, -0.146, -10.9 + i * 0.2))
      floats.setColorAt(idx++, new T.Color(tint))
    }
  scene.add(floats)
  for (const z of [-6.8, 6.8]) {
    const y = z < 0 ? 4.26 : 3.18
    rod(-8.98, y, z, 17.96, 0, 0, 0.012, iron)
    for (let i = -12; i <= 12; i++) {
      const pennant = new T.ConeGeometry(0.295, 0.47, 3, 1, true).rotateZ(Math.PI).scale(1, 1, 0.12)
      part(pennant, i % 2 ? red : white, i * 0.54, y - 0.235, z)
    }
  }
  box(iron, 0, 3.99, -14.93, 3.6, 1.41, 0.13)
  const digits = sign('02:17', 0, 4, -14.847, 3.45, 1.27, 0, '#180709', '#ff5751')
  digits.material.fog = false
  glow(0, 4, -14.81, 6.5, 3, 0xff221f, 0.29)
  for (const x of [-5, 5]) {
    box(iron, x, 1.23, -14.95, 2.6, 2.46, 0.14)
    for (const dx of [-0.59, 0.59]) {
      box(0x43515b, x + dx, 1.17, -14.84, 1.14, 2.34, 0.09)
      box(iron, x + dx, 1.74, -14.78, 0.81, 0.62, 0.04)
      box(chrome, x + dx, 0.98, -14.72, 1.03, 0.06, 0.06)
    }
    sign('安全出口', x, 2.7, -14.92, 1.15, 0.35, 0, '#006e61', '#c0fff4')
    glow(x, 2.69, -14.88, 2.6, 1.2, 0x34ffc2, 0.28)
  }

  // Safety notice & duty roster board, lockers, and the unoccupied lifeguard stand.
  const board = painted(640, 822, (ctx) => {
    ctx.fillStyle = '#c5d6dc'
    ctx.fillRect(0, 0, 640, 822)
    ctx.fillStyle = '#142f3c'
    ctx.fillRect(10, 10, 620, 118)
    ctx.font = 'bold 42px sans-serif'
    ctx.fillStyle = '#e6f3f6'
    ctx.fillText('B3 泳馆安全须知与值班公示', 48, 84)
    const rules = [
      '本池共设六条泳道，凌晨闭馆清场。',
      '非工作人员严禁进入深水机房检修区。',
      '逾期失物统一暂存至 0719 储物柜。',
    ]
    rules.forEach((rule, i) => {
      const y = 188 + i * 86
      ctx.fillStyle = '#294359'
      ctx.font = 'bold 30px monospace'
      ctx.fillText('0' + (i + 1), 36, y)
      ctx.fillStyle = '#13253a'
      ctx.font = '30px sans-serif'
      ctx.fillText(rule, 96, y, 508)
      ctx.fillRect(36, y + 26, 568, 2)
    })
    // Duty roster box
    ctx.fillStyle = '#e7eff2'
    ctx.fillRect(32, 434, 576, 174)
    ctx.strokeStyle = '#335469'
    ctx.lineWidth = 3
    ctx.strokeRect(32, 434, 576, 174)
    ctx.fillStyle = '#142f3c'
    ctx.font = 'bold 30px sans-serif'
    ctx.fillText('晚班救生教练值班公示栏', 54, 480)
    ctx.fillStyle = '#485d6b'
    ctx.font = '30px sans-serif'
    ctx.fillText('原晚班教练：周野（工号 014）', 54, 534)
    // Red strikethrough line on resigned coach
    ctx.strokeStyle = '#a82632'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(50, 524)
    ctx.lineTo(485, 524)
    ctx.stroke()
    ctx.fillStyle = '#183749'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('当前值守：临时外聘代班', 54, 584)
    // Yellow taped property memo
    ctx.save()
    ctx.translate(42, 628)
    ctx.rotate(-0.025)
    ctx.fillStyle = '#e9dfa9'
    ctx.fillRect(0, 0, 556, 152)
    ctx.strokeStyle = '#9c8c4c'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, 556, 152)
    ctx.fillStyle = '#8b1f29'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('【物业人事与停业通知】', 22, 44)
    ctx.fillStyle = '#242118'
    ctx.font = '26px sans-serif'
    ctx.fillText('原教练周野已于 7 月 19 日办结离职。', 22, 90)
    ctx.fillText('本馆明晨 06:00 起停业整顿清场！', 22, 130)
    ctx.restore()
  })
  box(iron, -5, 1.55, 14.93, 1.35, 1.72, 0.15)
  plane(new T.MeshBasicMaterial({ map: board }), -5, 1.55, 14.85, 1.28, 1.65, Math.PI)
  box(iron, 8.72, 1, 10, 0.56, 2, 4.27)
  for (let i = -3; i <= 3; i++) {
    const z = 10 + i * 0.6
    box(i === 0 ? 0x195674 : 0x486b7f, 8.43, 1, z, 0.044, 1.94, 0.574)
    for (const y of [0.23, 0.29, 1.64, 1.7, 1.76]) box(iron, 8.4, y, z, 0.02, 0.029, 0.31)
    box(iron, 8.39, 1, z + 0.18, 0.08, 0.18, 0.076)
    sign('07' + (19 + i), 8.402, 1.46, z, 0.32, 0.133, -half, '#071825', i === 0 ? '#ff726a' : '#9aadb9')
  }
  plane(shadow, 8.49, 0.01, 10, 2, 6.7, 0, -half)
  plane(shadow, -7, 0.01, 3, 2.95, 2.24, 0, -half)
  box(red, -7, 1.77, 3, 0.69, 0.136, 0.69)
  box(red, -7.32, 2.1, 3, 0.118, 0.651, 0.68)
  for (const z of [2.69, 3.31]) {
    rod(-7.68, 0, z, 0.411, 1.8, 0, 0.04)
    rod(-6.43, 0, z, -0.24, 2, 0, 0.04)
    rod(-6.67, 2, z, -0.64, 0, 0, 0.04)
  }
  for (let i = 1; i < 6; i++) rod(-7.68 + i * 0.066, i * 0.29, 2.69, 0, 0, 0.62)
  part(new T.TorusGeometry(0.32, 0.085, 12, 30), 0xff572b, -7.04, 1, 3.37)

  // The anomaly in the deep pool: sunken goggles mid-pool with nylon guide line to hatch 7.
  sign('7', 5, -2.99, -6.9, 1.51, 2.44, 0, '#04182a', '#8fe5ed', -half)
  glow(5, -2.84, -6.9, 1.6, 0.7, 0x22dbfc, 0.24)
  plane(shadow, -1.2, -2.97, -0.6, 0.7, 0.36, 0, -half)
  for (const x of [-1.29, -1.11]) {
    part(new T.TorusGeometry(0.071, 0.015, 9, 26).scale(1, 0.71, 1).rotateX(-1.08), red, x, -2.912, -0.6)
    part(new T.SphereGeometry(0.066, 18, 8).scale(1, 0.32, 0.71), iron, x, -2.919, -0.6)
  }
  rod(-1.23, -2.915, -0.6, 0.06, 0, 0, 0.012, iron)
  part(new T.TorusGeometry(0.16, 0.014, 7, 27, Math.PI).rotateX(-half), iron, -1.2, -2.935, -0.6)
  glow(-1.2, -2.83, -0.6, 1.4, 0.6, 0x22dbfc, 0.28)
  // Subtle taut nylon guide line from sunken goggles toward hatch 7
  rod(-1.2, -2.95, -0.6, 6.2, 0, -6.3, 0.012, 0x76d6ea)

  const solids = new T.Mesh(
    mergeGeometries(staticParts),
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 45 }),
  )
  scene.add(solids)
  const positions = []
  for (let i = 0; i < 850; i++)
    positions.push(Math.random() * 12 - 6, -0.36 - Math.random() * 2.38, 22 * Math.random() - 11)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.024,
      color: 0x8ceaff,
      transparent: true,
      opacity: 0.42,
      map: halo,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(motes)
  const ripple = water(scene)
  return {
    animate(t, submerged) {
      floats.position.y = 0.01 * Math.cos(t * 1.5)
      motes.visible = submerged
      motes.position.y = 0.171 * Math.sin(t * 0.36)
      scene.fog = submerged ? sea : air
      alarm.intensity = 19 + Math.sin(t * 1.7) * 4
      ripple(t, submerged)
    },
  }
}
