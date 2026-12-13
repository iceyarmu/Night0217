import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Reuse periodic wave heights for the reflected ceiling and the caustics on the tiles.
function waves() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) * 2 * Math.PI) / size
    const y = (Math.floor(i / size) * 2 * Math.PI) / size
    const u = x + 0.08 * Math.cos(y * 3 + x) + 0.06 * Math.cos(y * 5 - 3 * x)
    const v = y + 0.09 * Math.sin(4 * x - 2 * y) + 0.05 * Math.sin(y * 3 + x * 5)
    const a = Math.sin(u * 7 + v * 3) + Math.sin(v * 9 - 3 * u) + Math.sin(u * 11 + v * 5)
    const b = Math.cos(v * 8 + u * 6) + Math.cos(v * 4 + u * 11) + Math.sin(9 * v - 3 * u)
    pixels[i * 4] = 127 + a * 42
    pixels[i * 4 + 1] = 127 + b * 42
    pixels[i * 4 + 2] = 255 * Math.exp(-3.3 * Math.abs(a - b))
    pixels[i * 4 + 3] = 255
  }
  const tex = new T.DataTexture(pixels, size, size)
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

export function water(scene) {
  const normal = waves()
  const shader = {
    uniforms: { ...Reflector.ReflectorShader.uniforms, t: { value: 0 }, waves: { value: null } },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 reflection;
      varying vec3 world;
      void main(){
        reflection=textureMatrix*vec4(position,1.);
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D waves;
      uniform sampler2D tDiffuse;
      uniform float t;
      varying vec4 reflection;
      varying vec3 world;
      void main(){
        vec3 a=texture2D(waves,world.xz*vec2(.2,.34)+t*vec2(.018,-.014)).xyz;
        vec3 b=texture2D(waves,world.zx*vec2(.56,.35)+t*vec2(.03,-.019)).xyz;
        vec2 slope=(a.xy+b.xy-1.);
        vec3 view=normalize(cameraPosition-world);
        float glancing=pow(1.-abs(view.y),3.);
        vec2 uv=reflection.xy/reflection.w+slope*vec2(.028,.064);
        vec3 sky=texture2D(tDiffuse,uv).rgb;
        vec3 tint=vec3(.002,.07,.116);
        vec3 water=mix(tint,sky*1.6,.36+.57*glancing);
        water+=vec3(.004,.088,.12)*a.z*b.z;
        gl_FragColor=vec4(water,.44+.54*glancing);
        #include <colorspace_fragment>
      }`,
  }
  const surface = new Reflector(new T.PlaneGeometry(12, 22), {
    shader,
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
  })
  surface.material.uniforms.waves.value = normal
  surface.material.transparent = true
  surface.material.depthWrite = false
  surface.material.side = T.DoubleSide
  surface.position.y = -0.15
  scene.add(surface)
  const patterns = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { waves: { value: normal }, t: surface.material.uniforms.t },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float t;
      uniform sampler2D waves;
      varying vec2 st;
      void main(){
        vec2 p=st*vec2(2.,3.5);
        vec3 a=texture2D(waves,p+t*.009).xyz;
        vec3 b=texture2D(waves,p*1.24+a.xy*.05-t*.009).xyz;
        float depth=gl_FragCoord.z/gl_FragCoord.w;
        gl_FragColor=vec4(.08,.86,1.,.45*(a.z*b.z+.13*a.z)*exp(-.12*depth));
        #include <colorspace_fragment>
      }`,
  })
  const bottom = new T.Mesh(new T.PlaneGeometry(12, 22), patterns)
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = -2.985
  scene.add(bottom)
  return (time, under) => {
    surface.rotation.x = ((under ? 1 : -1) * Math.PI) / 2
    surface.material.uniforms.t.value = time
  }
}
