import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildBed } from '../bed.js'

const tau = Math.PI * 2
function paint(width, height, draw) {
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  draw(surface.getContext('2d'), width, height)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function artDeco(ctx, w, h) {
  ctx.fillStyle = '#3d0f23'
  ctx.fillRect(0, 0, w, h)
  ctx.translate(w / 2, h * 0.65)
  for (let i = 0; i < 65; i++) {
    ctx.rotate(tau / 65)
    ctx.strokeStyle = i % 2 ? '#eca65c' : '#9b5838'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, 900)
    ctx.stroke()
  }
  for (let ring = 0; ring < 8; ring++) {
    ctx.strokeStyle = '#ca8c52'
    ctx.lineWidth = ring % 2 ? 3 : 1
    ctx.beginPath()
    ctx.arc(0, 0, 130 + 35 * ring + (ring % 2) * 21, 0, tau)
    ctx.stroke()
  }
  ctx.fillStyle = '#f5c37c'
  ctx.beginPath()
  ctx.arc(0, 0, 106, 0, tau)
  ctx.fill()
  for (let j = 0; j < 8; j++) {
    ctx.fillStyle = ['#1d2630', '#6c2930', '#511322'][j % 3]
    ctx.strokeStyle = '#d69052'
    ctx.beginPath()
    ctx.moveTo(-512, 320)
    for (let x = -512; x <= 512; x++) {
      const ridge = 92 * Math.cos(x * 0.006 + j) + 15 * Math.cos(x * 0.028 + j * 3)
      ctx.lineTo(x, -16 + 33 * j + ridge)
    }
    ctx.lineTo(512, 320)
    ctx.stroke()
    ctx.fill()
  }
}

function brocade(ctx, w, h) {
  ctx.fillStyle = '#65162a'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h; i++) {
    ctx.fillStyle = Math.random() < 0.52 ? '#12040a35' : '#ffdd9a20'
    ctx.fillRect(i % w, Math.floor(i / w), 1, 1)
  }
  for (let row = 0; row <= 2; row++) {
    for (let col = 0; col <= 1; col++) {
      const x = col * 256 + (row % 2) * 128
      const y = row * 128
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tau / 8)
      for (const side of [2, 6, 24, 32, 83, 90]) {
        ctx.lineWidth = side === 83 ? 3 : 1
        ctx.strokeStyle = side < 6 ? '#e8b977' : '#a2674c'
        ctx.strokeRect(-side, -side, side * 2, side * 2)
      }
      ctx.restore()
    }
  }
}

export function build(scene) {
  const basic = (color) => new T.MeshBasicMaterial({ color })
  const matte = (color, extra) => new T.MeshLambertMaterial({ color, ...extra })
  const mahogany = matte(0x401824)
  const ebony = matte(0x281b1e)
  const brass = matte(0xc59055, { emissive: 0x301805 })
  const pearl = basic(0xffc279)
  const warm = basic(0xffdda6)
  const blue = matte(0x275167)
  const cloud = matte(0xffe9d8)
  const ink = matte(0x15121b)
  const red = basic(0xfe2938)
  const velvet = matte(0x872334)
  const wall = matte(0x7b3843)
  const cube = new T.BoxGeometry()
  function place(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(material, x, y, z, w, h, d, round = 0, parent = scene) {
    const geometry = round ? new RoundedBoxGeometry(w, h, d, 2, round) : cube
    const mesh = place(parent, geometry, material, x, y, z)
    if (!round) mesh.scale.set(w, h, d)
    return mesh
  }
  function cylinder(material, x, y, z, r, h, parent = scene) {
    return place(parent, new T.CylinderGeometry(r, r, h, 44), material, x, y, z)
  }
  function ring(material, x, y, z, r, tube, parent = scene) {
    const mesh = place(parent, new T.TorusGeometry(r, tube, 8, 64), material, x, y, z)
    mesh.rotation.x = tau / 4
    return mesh
  }
  function point(x, y, z, color, intensity, distance) {
    const light = new T.PointLight(color, intensity, distance)
    scene.add(light)
    light.position.set(x, y, z)
    return light
  }
  const halo = paint(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.36, '#ffffff40')
    glow.addColorStop(1, '#ffffff00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 128, 128)
  })
  const flare = new T.SpriteMaterial({
    map: halo,
    color: 0xff8535,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.55,
  })
  function pendant(x, y, z) {
    cylinder(brass, x, (3.1 + y) * 0.5, z, 0.009, 3.1 - y)
    cylinder(brass, x, y + 0.12, z, 0.057, 0.12)
    place(scene, new T.SphereGeometry(0.116, 24, 16), warm, x, y, z)
    ring(pearl, x, y, z, 0.118, 0.006)
    const glow = new T.Sprite(flare)
    glow.position.set(x, y, z)
    glow.scale.setScalar(1.55)
    scene.add(glow)
  }
  const shade = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    opacity: 0.87,
    color: 0x000000,
    depthWrite: false,
  })
  function shadow(x, z, w, d) {
    place(scene, new T.PlaneGeometry(w, d), shade, x, 0.003, z).rotation.x = -tau / 4
  }

  scene.background = new T.Color(0x140b14)
  scene.add(new T.HemisphereLight(0xffe7e2, 0xa494b9, 0.62))
  point(0, 2.5, 0.3, 0xffc581, 2.3, 5.6)
  point(-2.72, 1.8, 1.34, 0xff8845, 1.67, 3.4)
  point(2.8, 2.06, 0.66, 0xffb574, 1.62, 3.35)
  point(1.87, 1.67, -2.17, 0xff9956, 1.22, 3.18)
  const doorLight = point(0, 2.25, 2.89, 0xff754f, 1.36, 3.2)
  const moon = point(-0.63, 1.61, -3.16, 0x5bafff, 5.1, 6.48)

  // Carpet, lacquered dado, gold inlays and the hotel ceiling canopy.
  const rug = paint(256, 256, brocade)
  rug.wrapS = rug.wrapT = T.RepeatWrapping
  rug.repeat.set(7, 7)
  place(scene, new T.PlaneGeometry(7.1, 7.1), matte(0xffffff, { map: rug }), 0, 0, 0).rotation.x =
    -tau / 4
  box(mahogany, 0, 3.18, 0, 7, 0.16, 7)
  for (const side of [-1, 1]) {
    box(wall, side * 3.56, 1.56, 0, 0.12, 3.12, 7.12)
    box(mahogany, side * 3.48, 0.43, 0, 0.04, 0.86, 7)
    for (const y of [0.1, 0.84, 2.78, 2.9]) {
      box(brass, side * 3.448, y, 0, 0.04, 0.016, 7)
      box(brass, 0, y, 3.48, 7, 0.016, 0.03)
    }
    for (const z of [-3.22, -2.42, -1.76, 1.28, 2.16, 3.2]) {
      box(brass, side * 3.474, 1.81, z, 0.025, 1.95, 0.014)
    }
    box(mahogany, side * 3.38, 2.99, 0, 0.25, 0.21, 7)
    box(pearl, side * 3.348, 2.882, 0, 0.036, 0.009, 7)
    box(mahogany, 0, 2.99, 3.38 * side, 7, 0.21, 0.25)
    box(pearl, 0, 2.882, 3.348 * side, 7, 0.009, 0.036)
  }
  for (const r of [1.29, 1.25, 0.96, 0.46]) ring(brass, 0, 3.075, 0, r, 0.017)
  for (const [radius, y] of [
    [0.63, 2.63],
    [0.39, 2.45],
  ]) {
    ring(brass, 0, y, 0, radius, 0.032)
    ring(warm, 0, y - 0.024, 0, radius, 0.021)
    for (let i = 0; i < 3; i++) {
      cylinder(
        brass,
        radius * Math.sin((tau * i) / 3),
        (y + 3.1) / 2,
        radius * Math.cos((tau * i) / 3),
        0.006,
        3.1 - y,
      )
    }
  }

  const vista = new T.Group()
  scene.add(vista)
  const city = new T.TextureLoader().load('city.webp')
  city.colorSpace = T.SRGBColorSpace
  city.wrapS = city.wrapT = T.MirroredRepeatWrapping
  const time = { value: 0 }
  const glass = new T.ShaderMaterial({
    uniforms: { city: { value: city }, time },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform sampler2D city;
      uniform float time;
      void main() {
        vec2 ray = normalize(world - cameraPosition).xy;
        vec2 p = world.xy * vec2(37., 4.);
        float seed = fract(sin(floor(p.x) * 71.97) * 2719.);
        p.y += seed * 10. + time * (.4 + 1.2 * seed);
        vec2 blur = fract(p) - .5;
        float streak = (1.-smoothstep(.0,.055,abs(blur.x))) * (1.-smoothstep(.0,.5,abs(blur.y)));
        vec3 c = texture2D(city,vec2(.5,.55)+ray*vec2(.57,.74)+world.xy*.014).rgb;
        gl_FragColor = vec4(c*vec3(1.14,1.18,1.53)+vec3(.012,.031,.06)*streak,1.);
        #include <colorspace_fragment>
      }`,
  })
  place(vista, new T.PlaneGeometry(7, 3.12), glass, 0, 1.55, -3.5)
  for (const x of [-2.5, -0.86, 0.86, 2.5]) box(ink, x, 1.53, -3.46, 0.07, 3.08, 0.08, 0, vista)
  box(ebony, 0, 0.14, -3.44, 7, 0.28, 0.12, 0, vista)
  box(ink, 0, 2.47, -3.46, 7, 0.045, 0.08, 0, vista)
  const blankWall = box(wall, 0, 1.56, -3.52, 7, 3.12, 0.05)
  for (const sign of [-1, 1]) {
    const cloth = new T.PlaneGeometry(1, 1, 144, 20)
    const pos = cloth.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5,
        v = pos.getY(i) + 0.5
      const phase = 45 * u + 0.67 * Math.sin(v * 4 + u * 6)
      const width = 1.15 - 0.57 * Math.sin(v * 3.1)
      pos.setXYZ(i, sign * (3.5 - u * width), v * 2.94 + 0.046, -3.29 + 0.101 * Math.sin(phase))
    }
    cloth.computeVertexNormals()
    place(vista, cloth, matte(0x5f122a, { side: T.DoubleSide }), 0, 0, 0)
    box(brass, sign * 3.22, 1.38, -3.18, 0.59, 0.066, 0.024, 0.01, vista)
  }

  // The monogram appears on the window pillow once its owner is identified.
  buildBed(scene)
  const mural = paint(1024, 640, artDeco)
  box(brass, -3.44, 1.84, -0.24, 0.06, 1.51, 2.41)
  place(
    scene,
    new T.PlaneGeometry(2.34, 1.45),
    matte(0xffffff, { map: mural }),
    -3.4,
    1.84,
    -0.24,
  ).rotation.y = tau / 4
  pendant(-3.03, 1.65, 1.24)
  box(ebony, -3.08, 0.28, 1.18, 0.62, 0.56, 0.67, 0.02)
  box(brass, -3.08, 0.56, 1.18, 0.64, 0.02, 0.68)
  const initials = paint(128, 128, (ctx) => {
    ctx.font = '88px SimSun,serif'
    ctx.fillStyle = '#682337'
    ctx.fillText('沈', 20, 94)
  })
  const emblem = place(
    scene,
    new T.PlaneGeometry(0.17, 0.17),
    new T.MeshBasicMaterial({ map: initials, transparent: true }),
    -3.09,
    0.765,
    -0.66,
  )
  emblem.rotation.set(-tau / 4, 0, tau / 4)

  // A pair of velvet tub chairs, lacquered tray and two different coffees.
  shadow(1.91, -2.1, 3.2, 2.02)
  for (const x of [1.19, 2.7]) {
    cylinder(ebony, x, 0.22, -2.17, 0.18, 0.44)
    cylinder(brass, x, 0.06, -2.17, 0.28, 0.06)
    cylinder(velvet, x, 0.46, -2.17, 0.36, 0.15)
    const direction = Math.sign(x - 1.9)
    box(velvet, x + 0.26 * direction, 0.72, -2.17, 0.19, 0.72, 0.72, 0.095)
    box(velvet, x, 0.6, -2.45, 0.58, 0.32, 0.125, 0.06)
  }
  cylinder(brass, 1.94, 0.34, -2.17, 0.064, 0.68)
  cylinder(brass, 1.94, 0.696, -2.17, 0.52, 0.068)
  cylinder(ebony, 1.94, 0.736, -2.17, 0.527, 0.04)
  box(brass, 1.94, 0.771, -2.17, 0.64, 0.028, 0.45, 0.014)
  box(cloud, 1.94, 0.788, -2.17, 0.53, 0.004, 0.36)
  function coffee(x, color) {
    const cup = new T.Group()
    scene.add(cup)
    cup.position.set(x, 0.79, -2.17)
    cylinder(cloud, 0, 0.009, 0, 0.105, 0.018, cup)
    cylinder(blue, 0, 0.078, 0, 0.065, 0.12, cup)
    cylinder(matte(color), 0, 0.14, 0, 0.06, 0.004, cup)
    ring(brass, 0, 0.14, 0, 0.064, 0.003, cup)
    ring(blue, 0.071, 0.082, 0, 0.032, 0.008, cup).rotation.x = 0
    return cup
  }
  coffee(1.79, 0x331108)
  const latte = coffee(2.08, 0xd79057)
  pendant(1.94, 1.87, -2.17)
  pendant(2.17, 2.09, -2.32)

  // Travel trunk, leather straps, ticket and key.
  shadow(-0.52, -3.09, 1.3, 0.84)
  box(ebony, -0.52, 0.265, -3.08, 0.75, 0.51, 0.43, 0.054)
  box(mahogany, -0.52, 0.46, -3.08, 0.758, 0.156, 0.446, 0.026)
  for (const x of [-0.76, -0.28]) {
    box(brass, x, 0.275, -3.08, 0.044, 0.54, 0.457, 0.01)
    box(pearl, x, 0.385, -2.845, 0.061, 0.087, 0.02)
  }
  box(ink, -0.52, 0.344, -2.831, 0.186, 0.034, 0.05, 0.012)
  box(cloud, -0.53, 0.542, -3.03, 0.236, 0.005, 0.147).rotation.y = -0.23
  box(velvet, -0.49, 0.554, -3.05, 0.059, 0.018, 0.047, 0.004)
  box(brass, -0.54, 0.551, -3.05, 0.07, 0.008, 0.019)

  // Wall-mounted television, telephone and a blinking message indicator.
  const tv = new T.Group()
  scene.add(tv)
  box(ink, 3.408, 1.77, 0.6, 0.09, 1.05, 1.84, 0.026, tv)
  const display = paint(768, 432, (ctx) => {
    ctx.fillStyle = '#130913'
    ctx.fillRect(0, 0, 768, 432)
    ctx.strokeStyle = '#b49163'
    ctx.strokeRect(22, 22, 724, 388)
    ctx.strokeRect(30, 30, 708, 372)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f7d8a3'
    ctx.font = '44px STSong,serif'
    ctx.fillText('星 河 酒 店', 384, 152)
    ctx.font = '82px Georgia'
    ctx.fillText('0719', 384, 259)
    ctx.font = '24px STSong,serif'
    ctx.fillText('沈 川  ·  林 澈    结 婚 七 周 年', 384, 329)
  })
  place(
    tv,
    new T.PlaneGeometry(1.78, 0.99),
    new T.MeshBasicMaterial({ map: display }),
    3.36,
    1.77,
    0.6,
  ).rotation.y = -tau / 4
  box(ebony, 3.2, 0.38, 0.6, 0.58, 0.76, 2.69, 0.032)
  box(brass, 3.2, 0.78, 0.6, 0.62, 0.025, 2.74)
  box(mahogany, 3.2, 0.805, 0.6, 0.65, 0.033, 2.76)
  box(ink, 3.124, 0.862, 0.6, 0.27, 0.08, 0.35, 0.01)
  box(ebony, 3.124, 0.923, 0.727, 0.26, 0.06, 0.065, 0.03)
  for (let i = 0; i < 12; i++) {
    box(cloud, 3.178 - Math.floor(i / 3) * 0.046, 0.907, 0.601 - (i % 3) * 0.05, 0.03, 0.01, 0.037)
  }
  const signal = box(red, 3.24, 0.91, 0.55, 0.014, 0.01, 0.1)
  box(red, 3.35, 1.29, 1.42, 0.008, 0.011, 0.017)
  shadow(3.11, 0.6, 1.8, 4)
  for (const z of [-0.48, 1.68]) pendant(3.16, 1.74, z)

  // The final failure erases the door, leaving the sensor embedded in wood.
  const door = new T.Group()
  scene.add(door)
  box(mahogany, 0, 1.56, 3.55, 7.02, 3.12, 0.1)
  box(brass, 0, 1.23, 3.427, 1.36, 2.46, 0.07, 0, door)
  box(ebony, 0, 1.21, 3.385, 1.26, 2.42, 0.04, 0, door)
  box(mahogany, 0, 1.21, 3.354, 1.2, 2.39, 0.031, 0, door)
  box(brass, -0.46, 1.08, 3.313, 0.082, 0.39, 0.05, 0.012, door)
  box(brass, -0.36, 1.1, 3.262, 0.24, 0.038, 0.06, 0.013, door)
  box(pearl, 0, 0.012, 3.345, 1.25, 0.016, 0.05, 0, door)
  box(ink, -0.8, 1.26, 3.425, 0.153, 0.23, 0.13, 0.018)
  box(red, -0.8, 1.29, 3.35, 0.084, 0.012, 0.02)
  for (const x of [-2.08, 2.08]) {
    box(brass, x, 1.54, 3.435, 1.54, 2.33, 0.04)
    box(wall, x, 1.54, 3.404, 1.49, 2.28, 0.04)
    pendant(x, 1.82, 3.27)
  }

  let errors = 0,
    shift = 0
  return {
    reset() {
      this.change(0)
      emblem.visible = false
      shift = 0
      latte.position.x = 2.08
    },
    change(count) {
      errors = count
      tv.visible = count < 1
      vista.visible = count < 2
      blankWall.visible = count >= 2
      door.visible = count < 3
      moon.intensity = count < 2 ? 5.1 : 0
    },
    placePillow() {
      emblem.visible = true
    },
    moveCup() {
      shift = 0.108
    },
    animate(t) {
      time.value = t
      latte.position.x = T.MathUtils.lerp(latte.position.x, 2.08 + shift, 0.1)
      signal.visible = Math.sin(t * 7) > 0
      doorLight.intensity = 1.42 + errors * Math.sin(t * 22) * 0.26
    },
  }
}
