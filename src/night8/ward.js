import * as T from 'three'

export const area = {
  eye: 1.56,
  spawn: [0, 6.95],
  pitch: -0.095,
  bounds: [-3.07, 3.07, -7.5, 7.5],
  obstacles: [
    [-3.6, -1.86, 1.58, 5.9],
    [1.69, 3.6, 0.23, 3.74],
    [-3.6, -2.4, -4.5, -1.54],
    [2.5, 3.55, -6.6, -2.15],
  ],
  corners: [
    [-1.35, 6.58],
    [-1.4, 1.07],
    [-1.85, -1.02],
    [-1.82, -5.1],
    [1.15, 4.33],
    [1.15, -0.17],
    [2.01, -1.6],
    [2, -7.05],
  ],
  spots: {
    desk: { name: '值班台', at: [-2.13, 1.11, 3.04], stand: [-0.84, 3.04] },
    trolley: { name: '转运床', at: [2.12, 1.01, 1.74], stand: [0.82, 1.7] },
    deck: { name: '录音机', at: [-2.73, 1.14, -2.97], stand: [-1.15, -3.02] },
    films: { name: '阅片灯', at: [3.31, 1.62, -3.93], stand: [1.76, -3.94] },
    doors: { name: '认领室', at: [0, 1.5, -7.84], stand: [0, -6.27] },
  },
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function worn(base) {
  const map = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 ? '#010b1712' : '#cbddea12'
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 8)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(6, 1)
  return new T.MeshStandardMaterial({ map })
}

function floor() {
  const map = texture(1024, 2048, (c, w, h) => {
    c.fillStyle = '#213842'
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 102.4) {
      for (let y = 0; y < h; y += 102.4) {
        c.fillStyle = 'rgba(145,182,183,' + (0.04 + Math.random() * 0.06) + ')'
        c.fillRect(x, y, 101, 101)
      }
    }
    c.fillStyle = '#91302d'
    for (const x of [423, 595]) c.fillRect(x, 0, 6, h)
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#853434'
      const y = i * 300 + 124
      c.beginPath()
      c.moveTo(490, y + 11)
      c.lineTo(512, y - 10)
      c.lineTo(534, y + 11)
      c.lineTo(534, y + 23)
      c.lineTo(512, y + 2)
      c.lineTo(490, y + 23)
      c.fill()
    }
    for (let i = 0; i < 75000; i++) {
      c.fillStyle = i % 2 ? '#010b171d' : '#bde0ef13'
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 14, 1)
    }
    // Contact occlusion baked into the terrazzo.
    for (const [x, y, rx, ry] of [
      [137, 1547, 203, 422],
      [898, 1278, 200, 375],
      [45, 635, 139, 280],
      [984, 445, 145, 430],
    ]) {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const shadow = c.createRadialGradient(0, 0, 0.36, 0, 0, 1)
      shadow.addColorStop(0, '#00060bea')
      shadow.addColorStop(1, '#00040900')
      c.fillStyle = shadow
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  return new T.ShaderMaterial({
    uniforms: { grain: { value: map }, flicker: { value: 1 } },
    vertexShader: `
 varying vec3 pos;
 varying vec2 st;
 void main(){
   st=uv; vec4 p=modelMatrix*vec4(position,1.);
   pos=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform sampler2D grain;
 uniform float flicker;
 varying vec3 pos;
 varying vec2 st;
 void main(){
   vec3 c=texture2D(grain,st).rgb;
   vec2 ray=(pos.xz-cameraPosition.xz)/max(cameraPosition.y,.1);
   vec2 light=pos.xz+ray*3.22;
   light+=vec2(c.r,c.b)*1.3;
   float streak=0.;
   float pool=0.;
   for(int i=0;i<4;i++){
     vec2 mid=vec2(0.,float(i)*4.-6.);
     vec2 delta=light-mid;
     float shine=(i==1)?flicker:1.;
     vec2 edge=max(abs(delta)-vec2(.7,.15),vec2(0.));
     streak+=shine*exp(-dot(edge,edge)*2.8);
     pool+=shine*exp(-dot(pos.xz-mid,pos.xz-mid)*.17);
   }
   float glint=(.075+c.b*1.6)*min(length(ray)*.65,1.);
   float exitGlow=exp(-.38*pow(abs(light.y+8.),1.5)-1.55*light.x*light.x);
   c=c*(.23+pool*.86)+vec3(.49,.95,1.)*streak*glint+vec3(.19,.002,.003)*exitGlow;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
  })
}

function xray() {
  const film = texture(1024, 512, (c, w, h) => {
    c.fillStyle = '#a3dbec'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(175 + 337 * i, 240)
      c.fillStyle = '#0a2633'
      c.fillRect(-155, -222, 310, 442)
      const gradient = c.createRadialGradient(0, -35, 0, 0, -35, 190)
      gradient.addColorStop(0, '#9bc7d2aa')
      gradient.addColorStop(1, '#8bbfdf00')
      c.fillStyle = gradient
      c.fillRect(-155, -222, 310, 442)
      c.strokeStyle = '#c2ebf774'
      c.filter = 'blur(3px)'
      for (const sign of [-1, 1]) {
        c.save()
        c.scale(sign, 1)
        c.beginPath()
        c.moveTo(8, -168)
        c.quadraticCurveTo(128, -188, 113, 82)
        c.quadraticCurveTo(41, 159, 30, 6)
        c.fillStyle = '#071927cc'
        c.fill()
        c.lineWidth = 8
        for (let j = 0; j < 10; j++) {
          c.beginPath()
          c.moveTo(12, -162 + 21 * j)
          c.bezierCurveTo(50, -191 + 22 * j, 148, -133 + 24 * j, 44, -85 + 21 * j)
          c.stroke()
        }
        c.restore()
      }
      c.fillStyle = '#bbe4f488'
      for (let j = 0; j < 24; j++) c.fillRect(-14, -210 + 16 * j, 28, 13)
      c.restore()
      c.fillStyle = '#c9f5ff'
      c.font = '18px monospace'
      c.fillText(['A  201', 'B  217', 'C  219'][i], 43 + i * 337, 48)
      c.fillStyle = '#062533'
      c.fillText('0719 / 02:17', 46 + i * 337, 493)
    }
  })
  return new T.MeshBasicMaterial({ map: film })
}

export function build(scene) {
  const unit = new T.BoxGeometry(),
    plane = new T.PlaneGeometry()
  const materials = new Map()
  function mesh(geo, mat, x, y, z) {
    if (typeof mat === 'number') {
      if (!materials.has(mat)) materials.set(mat, new T.MeshStandardMaterial({ color: mat }))
      mat = materials.get(mat)
    }
    const obj = new T.Mesh(geo, mat)
    obj.position.set(x, y, z)
    scene.add(obj)
    return obj
  }
  function box(mat, x, y, z, w, h, d) {
    const p = mesh(unit, mat, x, y, z)
    p.scale.set(w, h, d)
    return p
  }
  function sign(text, x, y, z, w, h, angle = 0, ink = '#ddfaff', paper = '#153647') {
    const map = texture(768, Math.round((768 * h) / w), (c, cw, ch) => {
      c.fillStyle = paper
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = ink
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold ' + Math.min(0.67 * ch, cw / (text.length + 1)) + 'px sans-serif'
      c.fillText(text, cw / 2, ch * 0.51)
    })
    const p = mesh(plane, new T.MeshBasicMaterial({ map }), x, y, z)
    p.scale.set(w, h, 1)
    p.rotation.y = angle
  }
  function lamp(color, intensity, x, y, z, range) {
    const bulb = new T.PointLight(color, intensity, range)
    bulb.position.set(x, y, z)
    scene.add(bulb)
    return bulb
  }
  const lit = (color) => new T.MeshBasicMaterial({ color })
  const metal = 0x566d77,
    wall = worn('#ccd8ce'),
    paint = worn('#276063')
  const dark = 0x122331,
    iron = 0x344b54,
    white = 0xd6d7ce,
    strip = lit(0xb9edff),
    red = lit(0xff3626)
  scene.background = new T.Color(0x03111c)
  scene.fog = new T.FogExp2(0x081826, 0.056)
  scene.add(new T.HemisphereLight(0xaddfff, 0x7097a8, 0.35))
  const terrazzo = floor()
  const ground = mesh(plane, terrazzo, 0, 0, 0)
  ground.scale.set(7, 16, 1)
  ground.rotation.x = -Math.PI / 2
  box(0x657c82, 0, 3.35, 0, 7, 0.1, 16)
  for (let z = -8; z <= 8; z += 1) box(iron, 0, 3.29, z, 7, 0.014, 0.017)
  for (let x = -3.5; x <= 3.5; x += 1) box(iron, x, 3.29, 0, 0.014, 0.014, 16)
  let flutter, unstable
  for (let z = -6; z < 8; z += 4) {
    box(iron, 0, 3.245, z, 1.89, 0.075, 0.54)
    const light = lit(0xcaffff)
    for (const row of [-0.145, 0, 0.145]) box(light, 0, 3.194, z + row, 1.78, 0.036, 0.098)
    const source = lamp(0x98ecff, 6.3, 0, 2.9, z, 6.5)
    if (z === -2) {
      flutter = source
      unstable = light
    }
  }
  for (const side of [-1, 1]) {
    box(wall, side * 3.56, 2.21, 0, 0.14, 2.31, 16)
    box(paint, side * 3.56, 0.62, 0, 0.14, 1.24, 16)
    box(iron, side * 3.46, 0.1, 0, 0.08, 0.19, 16)
    box(iron, side * 3.46, 1.24, 0, 0.08, 0.06, 16)
    box(0x839797, side * 3.39, 0.91, 0, 0.12, 0.088, 16)
    box(wall, 0, 2.23, side * 8.06, 7, 2.16, 0.14)
    box(paint, 0, 0.62, side * 8.06, 7, 1.24, 0.14)
    for (const z of [-6.2, -0.75, 6.7]) {
      box(iron, side * 3.45, 1.16, z, 0.1, 2.32, 1.4)
      box(0x356670, side * 3.398, 1.11, z, 0.06, 2.22, 1.24)
      box(dark, side * 3.36, 1.66, z, 0.025, 0.49, 0.44)
      box(metal, side * 3.3, 1.07, z + 0.37, 0.09, 0.048, 0.198)
    }
  }
  // Recognition room with obscured window and two sliding doors.
  box(dark, 0, 1.21, -7.92, 2.69, 2.42, 0.13)
  box(lit(0xffad83), 0, 1.1, -7.84, 2.31, 2.17, 0.02)
  const leaves = []
  for (const side of [-1, 1]) {
    const leaf = new T.Group()
    scene.add(leaf)
    for (const item of [
      box(0x467176, side * 0.603, 1.14, -7.78, 1.188, 2.26, 0.084),
      box(metal, side * 0.603, 0.23, -7.723, 1.14, 0.38, 0.036),
      box(dark, side * 0.603, 1.61, -7.72, 0.52, 0.69, 0.042),
      box(lit(0x65959c), side * 0.603, 1.61, -7.692, 0.47, 0.63, 0.026),
      box(metal, side * 0.11, 1.08, -7.65, 0.04, 0.42, 0.068),
    ])
      leaf.add(item)
    leaves.push(leaf)
  }
  sign('认 领 室    08', 0, 2.62, -7.9, 1.92, 0.35, 0, '#ffb3ac', '#711522')
  sign('←  急诊   /   地下连廊', 0, 2.55, 7.9, 2.36, 0.34, Math.PI)
  box(red, 0, 2.95, -7.89, 0.71, 0.085, 0.12)
  lamp(0xff392d, 1.03, 0, 2.8, -7.55, 3.85)
  const dawn = lamp(0xff9a5b, 0, 0, 1.53, -7.25, 5.6)
  box(dark, -2.59, 0.51, 3.77, 1.48, 1.02, 4.19)
  box(0x507583, -1.858, 0.54, 3.77, 0.062, 0.82, 4.02)
  box(white, -2.6, 1.05, 3.77, 1.58, 0.1, 4.28)
  box(strip, -1.807, 0.84, 3.77, 0.025, 0.024, 4.08)
  sign('值 班 登 记    /   01', -1.809, 0.54, 3.77, 1.26, 0.251, Math.PI / 2)
  sign('夜 城 市 立 医 院', -3.45, 2.23, 3.77, 2.48, 0.37, Math.PI / 2)
  box(dark, -2.61, 1.49, 4.22, 0.104, 0.593, 0.89)
  box(metal, -2.62, 1.222, 4.22, 0.12, 0.27, 0.094)
  sign('请 确 认 家 属 身 份', -2.55, 1.49, 4.22, 0.83, 0.51, Math.PI / 2, '#abd9d1', '#072426')
  box(0x274e95, -2.22, 1.126, 3.08, 0.49, 0.046, 0.34)
  box(white, -2.21, 1.154, 3.08, 0.44, 0.014, 0.31)
  for (let i = 0; i < 11; i++) box(iron, -2.365 + i * 0.03, 1.164, 3.08, 0.004, 0.003, 0.23)
  box(0x9f2d3a, -2.1, 1.17, 3.07, 0.014, 0.017, 0.22).rotation.y = -0.49
  for (let i = 0; i < 9; i++)
    box([0x808c9d, 0x8d4543, 0x285b66][i % 3], -2.78, 1.32, 1.99 + i * 0.066, 0.36, 0.439, 0.062)
  lamp(0x89ddff, 1.6, -2.31, 1.89, 3.13, 3.2)
  // Transferring trolley and pleated curtain.
  const curtain = new T.PlaneGeometry(3.55, 2.87, 110, 12)
  const attr = curtain.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i)
    attr.setZ(i, 0.086 * Math.sin(x * 23 + 0.22 * Math.sin(y * 2)) + 0.072 * Math.cos(x * 5))
  }
  curtain.computeVertexNormals()
  const screen = mesh(
    curtain,
    new T.MeshStandardMaterial({ color: 0x44848b, side: T.DoubleSide }),
    3.16,
    1.69,
    1.97,
  )
  screen.rotation.y = -Math.PI / 2
  box(metal, 3.16, 3.16, 1.97, 0.063, 0.076, 3.76)
  for (const x of [1.937, 2.839])
    for (const z of [0.77, 2.83]) {
      box(metal, x, 0.473, z, 0.068, 0.748, 0.068)
      mesh(new T.CylinderGeometry(0.105, 0.105, 0.07, 16), dark, x, 0.114, z).rotation.z = Math.PI / 2
    }
  box(metal, 2.38, 0.773, 1.8, 1.24, 0.184, 2.57)
  box(white, 2.38, 0.926, 1.8, 1.125, 0.152, 2.53)
  const pillow = mesh(new T.SphereGeometry(1, 20, 12), white, 2.38, 1.025, 0.94)
  pillow.scale.set(0.475, 0.105, 0.255)
  for (const z of [2.94, 0.68]) {
    box(metal, 2.38, 1.184, z, 1.165, 0.048, 0.048)
    for (const x of [1.81, 2.95]) box(metal, x, 0.99, z, 0.04, 0.49, 0.04)
  }
  for (const z of [1.62, 1.81]) {
    mesh(new T.TorusGeometry(0.081, 0.017, 9, 28), 0x2e83c3, 2.12, 1.026, z).rotation.x = Math.PI / 2
  }
  box(metal, 2.89, 1.6, 3.01, 0.029, 1.95, 0.029)
  box(metal, 2.84, 2.57, 3.01, 0.32, 0.027, 0.027)
  box(0xbbd7ca, 2.709, 2.38, 3.01, 0.15, 0.315, 0.065)
  box(white, 2.709, 2.02, 3.01, 0.013, 0.457, 0.013)
  // Magnetic tape recorder and rotating reels.
  box(0x6f8d8c, -2.984, 0.495, -3, 1, 0.98, 2.79)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const z = -3.86 + j * 0.855,
        y = 0.2 + i * 0.29
      box(iron, -2.458, y, z, 0.049, 0.269, 0.826)
      box(metal, -2.414, y + 0.044, z, 0.081, 0.033, 0.21)
    }
  box(white, -2.964, 1, -3, 1.07, 0.1, 2.89)
  box(dark, -2.81, 1.175, -3, 0.49, 0.24, 0.78)
  const reels = []
  for (const z of [-3.16, -2.84]) {
    mesh(new T.CylinderGeometry(0.128, 0.128, 0.025, 24), metal, -2.81, 1.294, z)
    reels.push(box(white, -2.81, 1.309, z, 0.18, 0.009, 0.024))
  }
  box(red, -2.557, 1.19, -3.22, 0.022, 0.038, 0.095)
  sign('门诊留声   /   倒带 ◀◀', -3.481, 1.77, -3, 1.87, 0.253, Math.PI / 2)
  box(iron, 3.41, 1.78, -3.92, 0.18, 1.41, 2.77)
  box(xray(), 3.31, 1.78, -3.92, 0.04, 1.28, 2.62)
  lamp(0x78e4ff, 1.4, 2.99, 1.98, -3.95, 3.5)
  for (let i = 0; i < 5; i++) {
    const z = -5.68 + i * 0.807
    box(0x247689, 2.981, 0.46, z, 0.73, 0.121, 0.745)
    box(0x247689, 3.297, 0.795, z, 0.077, 0.655, 0.745).rotation.z = -0.115
    box(metal, 3.08, 0.25, z, 0.063, 0.417, 0.067)
  }
  return {
    open: false,
    playing: false,
    animate(t) {
      const f = Math.sin(t * 1.6) > 0.89 && Math.sin(t * 47) > 0.13 ? 0.14 : 1
      flutter.intensity = f * 6.3
      unstable.color.setRGB(0.59 * f, f, f)
      terrazzo.uniforms.flicker.value = f
      if (this.playing) for (const reel of reels) reel.rotation.y = t * 4
      dawn.intensity = this.open ? 4 : 0.18
      leaves.forEach((leaf, i) => {
        leaf.position.x = T.MathUtils.lerp(leaf.position.x, (i * 2 - 1) * (this.open ? 0.49 : 0), 0.061)
      })
    },
  }
}
