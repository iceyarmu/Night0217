import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, abs, exp, pow, PI } = Math
const bell = (value) => exp(-value * value)

function texture(size, pixel) {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      data.set(pixel(x, y), (y * size + x) * 4)
    }
  }
  const map = new THREE.DataTexture(data, size, size)
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Sample a rounded, hanging surface with a darker tint in the creases.
function fabric(cols, rows, sample) {
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows)
  const { position } = geometry.attributes
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const [x, y, z, tint] = sample(col / cols, row / rows)
      const index = row * (cols + 1) + col
      position.setXYZ(index, x, y, z)
      colors.setXYZ(index, tint, tint, tint)
    }
  }
  geometry.setAttribute('color', colors)
  geometry.computeVertexNormals()
  return geometry
}

function pillow(u, v, side) {
  const a = 2 * u - 1
  const b = 2 * v - 1
  const thickness = pow((1 - a ** 4) * (1 - b ** 4), 0.51)
  const x = 0.254 * a * (1 - 0.038 * cos(b * 6)) + 0.008 * sin(b * 12)
  const z = 0.37 * b * (1 - 0.024 * cos(a * 3)) + 0.006 * sin(a * 11)
  const creases = sin(19 * b + 6 * a) * a ** 4 + cos(17 * a - 4 * b) * b ** 4
  const dent = bell(2.6 * a) * bell(2.1 * b)
  const y = 0.012 * sin(7 * a + 6 * b) + side * thickness * (0.119 + 0.023 * creases - 0.035 * dent)
  return [x, y, z, side === 1 ? 1 + 0.1 * creases - 0.25 * dent : 0.35]
}

// Fold lines taper at both ends. The two long edges roll over the mattress.
function duvet(u, v) {
  const side = 2 * v - 1
  const start = -2.69 + 0.18 * sin(v * 7.3) + 0.042 * sin(v * 23)
  const xFold = pow(u, 12)
  const zFold = pow(side, 10)
  const x = start + (-1.01 - start) * u - 0.095 * xFold + 0.018 * xFold * sin(53 * v + u * 5)
  const z = -0.235 + side * (1.072 - 0.128 * zFold + zFold * 0.024 * sin(45 * u + 7 * side))
  const ripple = 0.037 * sin(14 * v - 8 * u) + 0.018 * sin(19 * u + 12 * v + sin(v * 11))
  let folds = 0
  for (let i = 1; i <= 19; i++) {
    const along = u - 0.5 - 0.48 * cos(i * 3.7)
    const slope = sin(i * 43) * 0.8
    const across = v - i / 20 + slope * along + 0.016 * sin(8 * u + 3 * i)
    const scale = 0.022 + 0.01 * cos(i * 4)
    const strength = bell(along / (0.28 + 0.09 * sin(i * 2)))
    folds += strength * (bell(across / scale) - 0.58 * bell(across / scale - 1.38))
  }
  const roll = 0.078 * bell((u - 0.081 - 0.025 * sin(v * 8)) / 0.06)
  const drop = 0.31 * xFold + (0.302 + 0.08 * sin(15 * u)) * zFold - 0.17 * xFold * zFold
  const crest = 0.653 + roll + ripple + 0.034 * folds - 0.052 * bell(u / 0.033)
  const overhang = Math.max(x + 1.15, abs(z + 0.235) - 0.89)
  const edge = THREE.MathUtils.smoothstep(overhang, -0.045, 0.028)
  const y = THREE.MathUtils.lerp(Math.max(0.576, crest - 0.45 * drop), crest - drop, edge)
  const tint = (0.82 + 0.27 * folds + ripple * 3) * (1 - drop)
  return [x, y, z, Math.max(0.18, tint)]
}

export function buildBed(scene) {
  const bed = new THREE.Group()
  scene.add(bed)
  function add(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    bed.add(mesh)
    return mesh
  }
  function box(w, h, d, material, x, y, z, radius = 0.005) {
    return add(new RoundedBoxGeometry(w, h, d, 1, radius), material, x, y, z)
  }
  const finish = (color, extra) => new THREE.MeshStandardMaterial({ color, ...extra })
  const walnut = finish(0x533b32)
  const shadow = finish(0x201918)
  const brass = finish(0xdfad69, { metalness: 0.6, roughness: 0.35 })
  const linen = texture(128, (x, y) => {
    const shade = 207 + 24 * Math.random() + (x % 2) * 12 + (y % 2) * 12
    return [shade, shade, shade, 255]
  })
  linen.wrapS = linen.wrapT = THREE.RepeatWrapping
  linen.repeat.set(7, 8)
  const weave = { map: linen, roughness: 1 }

  // Bed frame, recessed plinth, upholstered headboard and sheet.
  const mid = -0.235
  box(2.05, 0.22, 1.58, shadow, -2.32, 0.11, mid)
  box(2.31, 0.19, 1.83, walnut, -2.27, 0.23, mid, 0.025)
  box(0.106, 0.93, 1.83, walnut, -3.43, 0.555, mid, 0.024)
  box(0.057, 0.56, 1.76, finish(0x5e5c5b, weave), -3.36, 0.7, mid, 0.027)
  box(2.18, 0.24, 1.78, finish(0x556477, weave), -2.24, 0.44, mid, 0.067)

  const pillowShell = mergeGeometries([
    fabric(34, 44, (u, v) => pillow(u, v, 1)),
    fabric(18, 24, (u, v) => pillow(1 - u, v, -1)),
  ])
  const cotton = finish(0xafb8c0, { ...weave, vertexColors: true })
  add(pillowShell, cotton, -3.09, 0.653, -0.656).rotation.set(-0.056, 0.064, -0.19)
  add(pillowShell, cotton, -3.01, 0.647, 0.173).rotation.set(0.098, -0.11, -0.18)
  const tuckedEdge = fabric(10, 128, (u, v) => {
    const [x, y, z, tint] = duvet(0, v)
    const inward = 1 - u
    const bottom = Math.min(y - 0.034, 0.55)
    return [x + 0.115 * inward ** 2, y + (bottom - y) * inward, z - (v - 0.5) * inward * 0.178, tint * u]
  })
  add(
    mergeGeometries([fabric(92, 128, duvet), tuckedEdge]),
    finish(0x94a5b5, {
      ...weave,
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
    0,
    0,
    0,
  )
  const edging = [(v) => duvet(0, v), (u) => duvet(u, 1), (v) => duvet(1, 1 - v), (u) => duvet(1 - u, 0)]
  const border = edging.flatMap((sample) =>
    Array.from({ length: 90 }, (_, i) => {
      const [x, y, z] = sample(i / 90)
      return new THREE.Vector3(x, y, z)
    }),
  )
  const seam = new THREE.CatmullRomCurve3(border, true)
  add(new THREE.TubeGeometry(seam, border.length, 0.005, 5, true), finish(0x71859a), 0, 0, 0)

  // Soft contact shadows on the floor.
  const soft = texture(128, (x, y) => {
    const fade = (value) => THREE.MathUtils.smoothstep(Math.min(value, 127 - value), 0, 18)
    return [0, 0, 0, 238 * fade(x) * fade(y)]
  })
  const contact = new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })
  add(new THREE.PlaneGeometry(2.92, 2.42), contact, -2.275, 0.004, mid).rotation.x = -PI / 2
  add(new THREE.PlaneGeometry(0.9, 0.9), contact, -3.065, 0.004, -1.65).rotation.x = -PI / 2
  const cushionShadow = contact.clone()
  cushionShadow.opacity = 0.56
  add(new THREE.PlaneGeometry(0.672, 1.73), cushionShadow, -3.01, 0.561, mid).rotation.x = -PI / 2

  // Drawer cabinet and a pair of books.
  const cabinet = -1.65
  box(0.53, 0.51, 0.59, shadow, -3.08, 0.255, cabinet)
  box(0.593, 0.041, 0.657, walnut, -3.07, 0.53, cabinet)
  for (const y of [0.171, 0.394]) {
    box(0.531, 0.214, 0.594, walnut, -3.051, y, cabinet)
    box(0.032, 0.017, 0.124, brass, -2.776, y + 0.018, cabinet)
  }
  for (let i = 0; i < 2; i++) {
    const h = 0.569 + i * 0.035
    const cover = finish(i ? 0x243e49 : 0x793f32)
    box(0.169, 0.035, 0.232, cover, -2.92, h, -1.507).rotation.y = 0.12 - i * 0.28
    box(0.166, 0.027, 0.224, finish(0xb6a991), -2.917, h, -1.507).rotation.y = 0.12 - i * 0.28
  }

  // Fluted, translucent shade with a bright band near the bulb.
  const lampX = -3.146
  const lampZ = -1.743
  const lampY = 0.943
  function cylinder(radius, height, material, y) {
    return add(new THREE.CylinderGeometry(radius, radius, height, 32), material, lampX, y, lampZ)
  }
  cylinder(0.112, 0.026, shadow, 0.565)
  cylinder(0.098, 0.008, brass, 0.582)
  cylinder(0.012, 0.35, brass, 0.76)
  const shade = fabric(144, 16, (u, v) => {
    const angle = u * 2 * PI
    const pleat = cos(angle * 72)
    const radius = 0.135 + v * 0.078 + 0.003 * pleat
    const glow = 0.77 + 0.6 * bell((v - 0.65) * 2.4) + pleat * 0.08
    return [cos(angle) * radius, (0.5 - v) * 0.245, sin(angle) * radius, glow]
  })
  add(
    shade,
    new THREE.MeshBasicMaterial({
      color: 0xffbe74,
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
    lampX,
    lampY,
    lampZ,
  )
  const rim = new THREE.MeshBasicMaterial({ color: 0xbf7139 })
  for (const [radius, offset] of [
    [0.137, 0.122],
    [0.215, -0.122],
  ]) {
    const trim = new THREE.TorusGeometry(radius, 0.003, 6, 64)
    add(trim, rim, lampX, lampY + offset, lampZ).rotation.x = PI / 2
  }
  cylinder(0.048, 0.095, new THREE.MeshBasicMaterial({ color: 0xffefd2 }), lampY)
  const light = new THREE.PointLight(0xffa354, 1.3, 3.8)
  light.position.set(lampX, lampY, lampZ)
  bed.add(light)
  const bloom = texture(128, (x, y) => {
    const r = Math.hypot(x - 63.5, y - 63.5) / 63.5
    return [255, 255, 255, 240 * bell(3.5 * r) + 15 * bell(2 * r)]
  })
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: bloom,
      color: 0xff913f,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.52,
    }),
  )
  halo.position.copy(light.position)
  halo.scale.set(1.72, 1.72, 1)
  bed.add(halo)
}
