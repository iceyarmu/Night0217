import * as T from 'three'
import { buildBed } from './bed.js'
import { buildDesk } from './desk.js'

// These are the points a player can inspect, and comfortable viewing positions.
export const spots = {
  bathroom: { name: '浴室', at: [3.35, 1.32, 2.55], stand: [2.15, 2.55] },
  bed: { name: '床头相机', at: [-3.04, 0.8, -1.68], stand: [-1.78, -1.83] },
  closet: { name: '衣柜底板', at: [-1.81, 0.65, 4.58], stand: [-1.78, 3.35] },
  window: { name: '落地窗', at: [0, 1.4, -2.9], stand: [0, -1.85] },
  door: { name: '入户门', at: [1.15, 1.5, 5.37], stand: [1.15, 4.28] },
  desk: { name: '书桌', at: [3.04, 1.02, -0.64], stand: [1.63, -0.53] },
  boxes: { name: '未拆纸箱', at: [-3.04, 0.72, 2.19], stand: [-1.73, 2.08] },
}

export const obstacles = [
  [-3.6, -1.09, -1.16, 0.72],
  [-3.5, -2.71, -2.04, -1.25],
  [2, 3.6, -1.78, 0.39],
  [-3.6, -2.43, 1.42, 2.98],
  [-3.6, -0.46, 4.36, 5.6],
  [2.38, 3.6, 4.92, 5.6],
]

// Paint grain and contact shadows directly onto the building materials.
function surface(base, type) {
  const image = document.createElement('canvas')
  image.width = image.height = 768
  const ctx = image.getContext('2d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 768, 768)
  if (type === 'wall' || type === 'floor') {
    for (let i = 0; i < 4; i++) {
      const edge = ctx.createLinearGradient(0, 0, 0, i % 2 ? 90 : 146)
      edge.addColorStop(0, 'rgba(0,4,12,.69)')
      edge.addColorStop(1, 'rgba(0,5,12,0)')
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, 768, 768)
      ctx.translate(768, 0)
      ctx.rotate(Math.PI / 2)
    }
  }
  if (type === 'floor' || type === 'wood') {
    for (let i = 0; i < 6200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#0e0a0530' : '#facc991a'
      ctx.fillRect(
        768 * Math.random(),
        768 * Math.random() - 140,
        0.25 + Math.random(),
        275 * Math.random(),
      )
    }
    if (type === 'floor') {
      for (let x = 0; x < 768; x += 24) {
        for (let z = -Math.random() * 152; z < 768; z += 152) {
          ctx.fillStyle = 'rgba(18,11,14,' + Math.random() * 0.22 + ')'
          ctx.fillRect(x, z, 24, 152)
          ctx.strokeStyle = '#090c10aa'
          ctx.strokeRect(x, z, 24, 152)
        }
      }
    }
  }
  const pixels = ctx.getImageData(0, 0, 768, 768)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 29
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(image)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map, roughness: type === 'floor' ? 0.36 : 0.84 })
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.48, '#ffffff87')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

export function buildRoom(scene) {
  const unit = new T.BoxGeometry()
  const plane = new T.PlaneGeometry()
  const paints = new Map()
  function mesh(geometry, mat, x, y, z, parent = scene) {
    if (typeof mat === 'number') {
      if (!paints.has(mat)) paints.set(mat, new T.MeshStandardMaterial({ color: mat }))
      mat = paints.get(mat)
    }
    const obj = new T.Mesh(geometry, mat)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function box(mat, x, y, z, w, h, d, parent) {
    const obj = mesh(unit, mat, x, y, z, parent)
    obj.scale.set(w, h, d)
    return obj
  }
  function panel(mat, x, y, z, w, h, ry = 0, rx = 0) {
    const p = mesh(plane, mat, x, y, z)
    p.scale.set(w, h, 1)
    p.rotation.set(rx, ry, 0, 'YXZ')
    return p
  }
  function light(color, intensity, range, x, y, z) {
    const lamp = new T.PointLight(color, intensity, range)
    lamp.position.set(x, y, z)
    scene.add(lamp)
    return lamp
  }
  const halo = glowTexture()
  function shadow(x, z, w, d, opacity = 0.92) {
    const mat = new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      opacity,
      color: 0x000106,
      depthWrite: false,
    })
    panel(mat, x, 0.009, z, w, d, 0, -Math.PI / 2)
  }

  scene.background = new T.Color(0x08121c)
  scene.fog = new T.FogExp2(0x091622, 0.048)
  scene.add(new T.HemisphereLight(0x98bdef, 0x8289be, 0.36))
  const moon = light(0x74c5ff, 5, 8, 0.1, 2, -2.45)
  light(0xf29863, 2, 4.8, 1.17, 2.46, 4.22)
  light(0x86c3dd, 1.2, 5.8, -1.44, 1.96, 2.55)
  const wall = surface('#6d7475', 'wall')
  const walnut = surface('#5b4030', 'wood')
  const pine = surface('#94715b', 'wood')
  const chrome = new T.MeshStandardMaterial({ color: 0xbdc2bf, metalness: 0.38, roughness: 0.34 })
  const iron = 0x17212a
  const glow = (color) => new T.MeshBasicMaterial({ color })
  const amber = glow(0xffc491)
  panel(surface('#967963', 'floor'), 0, 0, 1.25, 7, 8.5, 0, -Math.PI / 2)
  panel(wall, 0, 2.85, 1.25, 7, 8.5, 0, Math.PI / 2)
  panel(wall, 0, 1.425, 5.5, 7, 2.85, Math.PI)
  for (const side of [-1, 1]) {
    panel(wall, side * 3.5, 1.425, 1.25, 8.5, 2.85, (-side * Math.PI) / 2)
    box(iron, side * 3.48, 0.065, 1.25, 0.04, 0.13, 8.5)
    box(wall, side * 3.05, 1.43, -3.07, 0.94, 2.86, 0.14)
    box(walnut, side * 3.43, 2.8, 1.25, 0.14, 0.14, 8.5)
  }
  box(iron, 0, 0.065, 5.48, 7, 0.13, 0.04)
  box(wall, 0, 2.715, -3.09, 7, 0.28, 0.18)
  box(iron, 0, 0.095, -3, 5.44, 0.19, 0.24)
  box(iron, 0, 2.59, -3, 5.44, 0.11, 0.24)
  box(iron, 0, 0.21, -2.96, 5.41, 0.05, 0.34)
  for (const x of [-2.56, -0.94, 0.94, 2.56]) {
    box(iron, x, 1.34, -2.99, 0.078, 2.53, 0.15)
    box(0x455867, x + 0.025, 1.34, -2.91, 0.012, 2.53, 0.012)
  }

  // A distant panorama seen through a separate layer of moving rain on glass.
  const city = new T.TextureLoader().load('city.webp')
  city.colorSpace = T.SRGBColorSpace
  city.wrapS = city.wrapT = T.MirroredRepeatWrapping
  const clock = { value: 0 }
  const glass = new T.ShaderMaterial({
    uniforms: { image: { value: city }, clock },
    vertexShader: `
      varying vec2 st;
      varying vec3 pos;
      void main(){
        st=uv;
        vec4 p=modelMatrix*vec4(position,1.);
        pos=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D image;
      uniform float clock;
      varying vec2 st;
      varying vec3 pos;
      float noise(vec2 p){
        return fract(sin(dot(p,vec2(17.1,76.23)))*4414.7);
      }
      vec3 wet(vec2 p, float speed) {
        vec2 id=floor(p);
        float r=noise(id);
        vec2 q=fract(p)-.5;
        q.x+=.37*sin(92.*r);
        q.y+=.31*cos(41.*r);
        q.y*=.72;
        float radius=.033+.092*r*r;
        float drop=1.-smoothstep(radius*.57,radius,length(q));
        float tail=(1.-smoothstep(.001,.029,abs(q.x)))*smoothstep(0.,.13,q.y)*speed;
        return vec3(q*drop,drop*(.27-q.y*4.)+tail*.065);
      }
      void main(){
        vec2 p=st*vec2(78.,37.);
        vec2 dir=normalize(pos-cameraPosition).xy;
        vec2 coord=.5+dir*vec2(.61,.78)+pos.xy*.018;
        vec3 d=wet(p,0.);
        p.y+=clock*(.78+noise(vec2(floor(p.x),1.))*3.);
        d+=wet(p*vec2(1.,.42),1.);
        vec3 col=texture2D(image,coord+d.xy*.17).rgb;
        col+=d.z*vec3(.21,.46,.59)*(.24+col.g);
        col+=vec3(.004,.011,.017)*(.65+dir.x);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  panel(glass, 0, 1.42, -3.09, 5.38, 2.61)
  const reflection = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { image: { value: city } },
    vertexShader: `varying vec2 st;
      void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
      uniform sampler2D image;
      void main(){
        vec3 c = texture2D(image,vec2(st.x,.82-st.y*.45),4.).rgb;
        float alpha = smoothstep(0.,.83,st.y)*smoothstep(0.,.25,min(st.x,1.-st.x));
        gl_FragColor=vec4(c,.43*alpha);
        #include <colorspace_fragment>
      }`,
  })
  panel(reflection, 0, 0.003, -0.2, 5.19, 5.6, 0, -Math.PI / 2)
  const folds = []
  for (const side of [-1, 1]) {
    const fabric = new T.PlaneGeometry(1, 1, 72, 20)
    const attr = fabric.attributes.position
    for (let i = 0; i < attr.count; i++) {
      const u = attr.getX(i) + 0.5,
        v = attr.getY(i) + 0.5
      const wave = u * 38 + 0.49 * Math.sin(v * 4 + u * 6)
      attr.setXYZ(
        i,
        side * ((u - 0.5) * (0.82 + 0.45 * (1 - v)) + 0.28 * Math.sin(v * 3)),
        v * 2.76 + 0.035 + 0.032 * Math.cos(wave),
        0.076 * Math.sin(wave) + 0.028 * Math.sin(u * 14) + 0.07 * (1 - v),
      )
    }
    fabric.computeVertexNormals()
    const curtain = mesh(
      fabric,
      new T.MeshStandardMaterial({ color: 0x283245, side: T.DoubleSide }),
      side * 2.36,
      0,
      -2.66,
    )
    folds.push(curtain)
  }

  buildBed(scene)
  buildDesk(scene)
  shadow(2.87, -0.72, 2.8, 3.5)
  shadow(2.17, -0.7, 1.3, 1.75)
  shadow(-1.86, 4.44, 4.8, 1.67)
  shadow(1.17, 5.54, 2.19, 0.69)
  shadow(-3.14, 2.24, 2.4, 3.25)

  // Entrance, latch, brass peephole and a sliver of corridor light.
  box(iron, 1.15, 1.18, 5.447, 1.38, 2.36, 0.115)
  box(walnut, 1.15, 1.14, 5.371, 1.11, 2.23, 0.05)
  for (const x of [0.52, 1.78]) box(walnut, x, 1.17, 5.369, 0.112, 2.34, 0.1)
  box(walnut, 1.15, 2.32, 5.368, 1.38, 0.11, 0.098)
  for (const y of [0.16, 0.78, 1.12, 2.11]) box(iron, 1.15, y, 5.342, 1.11, 0.01, 0.01)
  box(iron, 1.57, 1.03, 5.314, 0.086, 0.32, 0.065)
  box(chrome, 1.5, 1.03, 5.24, 0.19, 0.035, 0.04)
  box(chrome, 1.57, 1.04, 5.263, 0.032, 0.064, 0.08)
  const peephole = mesh(new T.CylinderGeometry(0.027, 0.027, 0.049, 24), chrome, 1.15, 1.53, 5.34)
  peephole.rotation.x = Math.PI / 2
  box(amber, 1.15, 0.019, 5.355, 1.1, 0.018, 0.025)
  const hall = panel(
    new T.MeshBasicMaterial({
      color: 0xff9057,
      transparent: true,
      map: halo,
      opacity: 0.5,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    1.15,
    0.012,
    5.38,
    1.9,
    0.94,
    0,
    -Math.PI / 2,
  )
  box(0xbfbbaa, 2.07, 1.32, 5.46, 0.16, 0.16, 0.07)
  box(iron, 2.07, 1.32, 5.42, 0.105, 0.105, 0.037)
  // Bathroom door on the east wall with cold blue-white light spilling underneath.
  const bathGlow = glow(0xc7f1ff)
  box(walnut, 3.45, 1.15, 2.55, 0.08, 2.26, 0.96)
  box(0x23333f, 3.42, 1.15, 2.55, 0.04, 2.12, 0.84)
  box(chrome, 3.38, 1.04, 2.24, 0.06, 0.035, 0.14)
  box(bathGlow, 3.42, 0.018, 2.55, 0.04, 0.02, 0.84)
  light(0x8fe6ff, 1.9, 3.6, 2.85, 1.1, 2.55)
  panel(
    new T.MeshBasicMaterial({
      color: 0x8de9ff,
      transparent: true,
      map: halo,
      opacity: 0.42,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    3.1,
    0.011,
    2.55,
    1.15,
    1.45,
    0,
    -Math.PI / 2,
  )
  box(iron, 1.17, 2.81, 4.3, 0.49, 0.095, 0.49)
  box(amber, 1.17, 2.752, 4.3, 0.413, 0.031, 0.413)
  box(walnut, 2.92, 0.49, 5.25, 1.13, 0.97, 0.5)
  box(pine, 2.91, 0.99, 5.23, 1.18, 0.06, 0.58)
  for (const x of [2.64, 3.18]) {
    box(pine, x, 0.51, 4.99, 0.53, 0.82, 0.04)
    box(iron, x, 0.77, 4.95, 0.16, 0.03, 0.05)
  }
  for (let i = 0; i < 4; i++)
    box(i % 2 ? 0x453339 : 0x6a7469, 2.71, 1.044 + i * 0.04, 5.26, 0.27, 0.04, 0.31).rotation.y =
      i * 0.13

  // The two hinged wardrobe doors open out toward the player.
  box(iron, -1.81, 1.29, 5.43, 2.64, 2.58, 0.08)
  for (const y of [0.115, 2.475, 1.94, 0.808]) box(walnut, -1.81, y, 5, 2.68, 0.084, 0.86)
  box(iron, -1.81, 0.065, 5, 2.62, 0.13, 0.79)
  for (const x of [-3.12, -0.5]) box(walnut, x, 1.29, 5, 0.087, 2.46, 0.86)
  box(chrome, -1.81, 1.83, 5.02, 2.56, 0.029, 0.029)
  for (let i = 0; i < 7; i++) {
    const x = i < 3 ? -2.92 + i * 0.158 : -0.75 - (i - 3) * 0.157
    const hook = mesh(new T.TorusGeometry(0.04, 0.005, 6, 18, 4.75), chrome, x, 1.81, 5.02)
    hook.rotation.y = Math.PI / 2
    box(chrome, x, 1.736, 5.02, 0.009, 0.075, 0.009)
    const cloth = new T.CylinderGeometry(1, 1, 1, 42, 30, true)
    const position = cloth.attributes.position
    for (let j = 0; j < position.count; j++) {
      const t = 0.5 - position.getY(j)
      const a = position.getX(j),
        b = position.getZ(j)
      const pleat = Math.sin(a * 8 + b * 7 + t * 3 + i)
      const width = 0.31 + 0.69 * Math.min(1, t * 6)
      position.setXYZ(
        j,
        (0.077 * a + 0.014 * pleat) * width,
        0.486 - t * (0.78 + (i % 3) * 0.042) + 0.012 * pleat,
        (0.247 * b + 0.016 * pleat) * width,
      )
    }
    cloth.computeVertexNormals()
    mesh(
      cloth,
      new T.MeshStandardMaterial({
        color: [0x161922, 0x4b4e5c, 0x8f908b, 0x191f2b][i % 4],
        side: T.DoubleSide,
      }),
      x,
      1.22,
      5,
    ).rotation.y = 0.31
  }
  const doors = []
  for (const side of [-1, 1]) {
    const door = new T.Group()
    scene.add(door)
    door.position.set(-1.81 + side * 1.305, 0, 4.53)
    box(walnut, -side * 0.646, 1.306, 0, 1.294, 2.324, 0.067, door)
    box(pine, -side * 0.65, 1.306, -0.035, 1.198, 2.21, 0.019, door)
    box(iron, -side * 1.21, 1.168, -0.087, 0.025, 0.38, 0.034, door)
    for (const y of [1, 1.34]) box(iron, -side * 1.21, y, -0.064, 0.026, 0.024, 0.049, door)
    doors.push(door)
  }
  const hidden = light(0x55ceff, 0, 1.75, -1.81, 1.1, 4.73)
  const screen = document.createElement('canvas')
  screen.width = 256
  screen.height = 480
  const lcd = screen.getContext('2d')
  lcd.fillStyle = '#22425a'
  lcd.fillRect(0, 0, 256, 480)
  lcd.textAlign = 'center'
  lcd.font = '56px Arial'
  lcd.fillStyle = '#eaffff'
  lcd.fillText('02:17', 128, 98)
  lcd.fillStyle = '#95d2e5'
  lcd.fillRect(10, 200, 236, 83)
  lcd.fillStyle = '#091320'
  lcd.font = '24px sans-serif'
  lcd.fillText('未知来电 · 02:18', 128, 249)
  const screenMap = new T.CanvasTexture(screen)
  screenMap.colorSpace = T.SRGBColorSpace
  box(iron, -1.81, 0.931, 4.91, 0.138, 0.25, 0.02).rotation.x = 0.32
  panel(new T.MeshBasicMaterial({ map: screenMap }), -1.81, 0.934, 4.899, 0.119, 0.209, Math.PI, -0.32)
  for (const [x, y, z, w, h] of [
    [-2.95, 0.313, 1.98, 0.84, 0.626],
    [-2.96, 0.847, 1.95, 0.67, 0.45],
    [-3.02, 0.267, 2.67, 0.62, 0.53],
  ]) {
    box(pine, x, y, z, w, h, w * 0.8)
    box(0x967550, x, y + h / 2 + 0.003, z, w, 0.01, 0.11)
    box(0x967550, x + w / 2, y + h * 0.32, z, 0.012, h * 0.37, 0.11)
    box(0xdcd5bf, x + w / 2 + 0.006, y - 0.064, z + 0.069, 0.006, 0.098, 0.17)
  }
  return {
    animate(t, open) {
      clock.value = t
      moon.intensity = 5 + Math.sin(t * 1.83) * 0.075
      folds[0].rotation.y = Math.sin(t * 0.96) * 0.047
      folds[1].rotation.y = Math.sin(t * 1.07) * 0.09
      doors[0].rotation.y = 1.28 * open
      doors[1].rotation.y = -1.28 * open
      hidden.intensity = 0.44 * open
      hall.material.opacity = 0.45 + 0.1 * Math.sin(t * 1.6)
    },
  }
}
