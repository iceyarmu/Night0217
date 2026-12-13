import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function alarmFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 192
  const g = canvas.getContext('2d')
  g.fillStyle = '#190c11'
  g.fillRect(0, 0, 512, 192)
  g.shadowColor = '#ff1c0e'
  g.shadowBlur = 18
  g.fillStyle = '#ff5b4c'
  const bars = [
    [0, 0, 71, 11],
    [0, 0, 11, 68],
    [60, 0, 11, 68],
    [0, 65, 71, 11],
    [0, 73, 11, 68],
    [60, 73, 11, 68],
    [0, 130, 71, 11],
  ]
  g.transform(1, 0, -0.08, 1, 9, 25)
  for (const [left, active] of [
    [40, '012456'],
    [143, '02346'],
    [282, '25'],
    [384, '025'],
  ]) {
    for (const segment of active) {
      const [x, y, width, height] = bars[segment]
      g.fillRect(x + left, y, width, height)
    }
  }
  g.fillRect(245, 39, 14, 14)
  g.fillRect(245, 91, 14, 14)
  return new THREE.CanvasTexture(canvas)
}

export function buildDesk(scene) {
  const black = 0x202533
  const leather = 0x434756
  const wood = 0x946752
  const silver = 0xb2aeac
  const ivory = 0xe2d6bb
  const solids = []

  // Combine the fixed furniture and its small accessories into one draw call.
  function part(geometry, tint, x, y, z) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry
    const color = new THREE.Color(tint)
    const vertices = shape.attributes.position.count
    const colors = new Float32Array(vertices * 3)
    for (let i = 0; i < vertices; i++) color.toArray(colors, i * 3)
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    solids.push(shape.translate(x, y, z))
  }
  function box(x, y, z, depth, height, width, color, radius = 0, tilt = 0) {
    const geometry = radius
      ? new RoundedBoxGeometry(depth, height, width, 1, radius)
      : new THREE.BoxGeometry(depth, height, width)
    part(geometry.rotateX(tilt), color, x, y, z)
  }
  const loader = new THREE.TextureLoader()
  function picture(map, color, x, y, z, width, height) {
    map.colorSpace = THREE.SRGBColorSpace
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map, color }),
    )
    face.rotation.y = -Math.PI / 2
    face.position.set(x, y, z)
    scene.add(face)
  }

  // Writing surface at 76 cm, steel frame and chair.
  box(3.065, 0.735, -0.7, 0.823, 0.05, 1.99, wood, 0.009)
  for (const z of [-1.575, 0.175]) {
    for (const x of [2.755, 3.38]) box(x, 0.355, z, 0.048, 0.71, 0.048, black)
    box(3.067, 0.026, z, 0.67, 0.049, 0.05, black)
  }
  box(3.38, 0.582, -0.7, 0.044, 0.215, 1.75, black)
  box(2.382, 0.447, -0.91, 0.496, 0.09, 0.486, leather, 0.043)
  box(2.13, 0.75, -0.91, 0.077, 0.414, 0.484, leather, 0.038)
  for (const z of [-1.087, -0.733]) {
    box(2.143, 0.418, z, 0.036, 0.835, 0.031, black)
    box(2.564, 0.21, z, 0.036, 0.42, 0.031, black)
    box(2.35, 0.401, z, 0.45, 0.034, 0.033, black)
  }

  // City lights on the monitor and the cool glow over the keys.
  box(3.254, 0.771, -0.7, 0.215, 0.022, 0.318, black, 0.006)
  box(3.314, 0.941, -0.7, 0.056, 0.334, 0.083, black)
  box(3.243, 1.115, -0.7, 0.043, 0.448, 0.764, black, 0.009)
  picture(loader.load('city.webp'), 0x9db7c7, 3.22, 1.119, -0.7, 0.742, 0.417)
  const light = new THREE.PointLight(0x7bbdff, 0.52, 2.9)
  light.position.set(2.94, 1.165, -0.7)
  scene.add(light)
  box(2.897, 0.762, -0.642, 0.408, 0.004, 0.826, black)
  box(2.883, 0.775, -0.731, 0.149, 0.021, 0.474, leather, 0.004)
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 17; col++) {
      if (row === 0 && col > 3 && col < 11) continue
      box(2.831 + row * 0.026, 0.79, -0.939 + col * 0.026, 0.022, 0.011, 0.022, black)
    }
  }
  box(2.831, 0.79, -0.757, 0.022, 0.011, 0.178, black)
  part(new THREE.SphereGeometry(1, 16, 10).scale(0.061, 0.029, 0.035), silver, 2.912, 0.772, -0.351)

  // A framed photograph near the window, a stack of books and a red alarm clock.
  box(3.241, 0.904, -1.351, 0.03, 0.288, 0.389, black, 0.008)
  box(3.223, 0.904, -1.351, 0.008, 0.265, 0.368, ivory)
  picture(loader.load('night.webp'), 0xd1d8de, 3.218, 0.904, -1.351, 0.33, 0.22)
  const covers = [0x864b47, 0x2d536a, 0x3a3541]
  covers.forEach((color, index) => {
    const y = 0.781 + index * 0.042
    const x = index === 1 ? 2.925 : 2.95
    box(x, y, -1.414, 0.228, 0.042, 0.331, color)
    box(x - 0.004, y, -1.414, 0.224, 0.032, 0.323, ivory)
  })
  box(2.915, 0.943, -1.41, 0.101, 0.114, 0.265, black, 0.013)
  picture(alarmFace(), 0xffffff, 2.863, 0.944, -1.41, 0.24, 0.09)

  // Headphones on a stand, notebook and a mug of black tea.
  box(3.235, 0.769, 0.025, 0.18, 0.018, 0.22, black, 0.008)
  box(3.282, 0.924, 0.025, 0.014, 0.308, 0.018, silver)
  box(3.23, 1.073, 0.025, 0.129, 0.018, 0.02, black)
  part(
    new THREE.TorusGeometry(0.112, 0.015, 8, 32, Math.PI).rotateY(-Math.PI / 2),
    leather,
    3.194,
    0.982,
    0.025,
  )
  for (const sign of [-1, 1]) {
    const pad = new THREE.CylinderGeometry(0.053, 0.055, 0.059, 24).rotateX(Math.PI / 2)
    part(pad.scale(1, 1.19, 1), black, 3.194, 0.938, 0.025 + sign * 0.095)
    part(new THREE.TorusGeometry(0.038, 0.003, 6, 20), silver, 3.194, 0.94, 0.025 + sign * 0.125)
  }
  box(2.858, 0.774, 0.077, 0.251, 0.028, 0.172, 0x527064, 0.005)
  box(2.871, 0.794, 0.099, 0.166, 0.011, 0.011, ivory)
  part(new THREE.CylinderGeometry(0.05, 0.043, 0.117, 24), ivory, 3.052, 0.819, -0.136)
  part(new THREE.CylinderGeometry(0.046, 0.046, 0.002, 24), 0x341b12, 3.052, 0.878, -0.136)
  part(new THREE.TorusGeometry(0.03, 0.007, 8, 24).rotateY(Math.PI / 2), ivory, 3.052, 0.82, -0.085)

  // Small cork board with overlapping notes and drawing pins.
  box(3.472, 1.64, -1.126, 0.039, 0.48, 0.752, wood, 0.009)
  box(3.451, 1.64, -1.126, 0.008, 0.436, 0.711, 0x79574c)
  const papers = [
    [-1.33, 1.725, -0.08, ivory],
    [-1.16, 1.67, 0.18, 0xced7d8],
    [-0.93, 1.721, 0.05, ivory],
    [-1.072, 1.57, -0.09, 0xd6b879],
  ]
  papers.forEach(([z, y, tilt, color], index) => {
    const x = 3.443 - index * 0.004
    box(x, y, z, 0.003, 0.193, 0.144, color, 0, tilt)
    part(new THREE.SphereGeometry(0.008, 8, 5), 0x9e3833, x - 0.005, y + 0.078, z)
    for (let i = 0; i < 5; i++) {
      const offset = 0.035 - i * 0.018
      box(
        x - 0.002,
        y + offset,
        z + offset * tilt,
        0.0005,
        0.004,
        0.1 - (i % 3) * 0.014,
        leather,
        0,
        tilt,
      )
    }
  })
  const mesh = new THREE.Mesh(
    mergeGeometries(solids),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
    }),
  )
  mesh.receiveShadow = true
  scene.add(mesh)
}
