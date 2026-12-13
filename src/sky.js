import * as THREE from 'three'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Procedural sky for the hero: drifting fbm clouds lit from the upper left.
// The cursor works like a breath on a window: it clears the clouds where it
// passes, and the gap closes again behind it (the trail lives in a small
// ping-pong texture that slowly fades).
const common = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = r * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}`

const skyFrag = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uReveal, uScroll;
uniform sampler2D uTrail;
varying vec2 vUv;
${common}
float density(vec2 p, float t){
  // two layers drifting at different speeds give depth
  float a = fbm(p * 1.6 + vec2(t * 0.018, t * 0.004));
  float b = fbm(p * 3.1 + vec2(t * 0.035, -t * 0.006) + a * 0.9);
  return a * 0.65 + b * 0.45;
}
void main(){
  vec2 uv = vUv;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  p.y -= uScroll * 0.35;

  float trail = texture2D(uTrail, uv).r;
  // the breath also pushes the cloud matter sideways a little
  p += vec2(trail * 0.06, trail * 0.03);

  float t = uTime;
  float d = density(p, t);
  // more cloud toward the bottom (a sea of clouds), clearer sky at the top
  float cover = mix(0.62, 0.36, smoothstep(0.0, 0.95, uv.y));
  float c = smoothstep(cover, cover + 0.22, d);
  c *= 1.0 - trail * 0.85;

  // light: sample toward the sun, the difference gives a soft self-shadow
  float dl = density(p + vec2(-0.035, 0.045), t);
  float shade = clamp((d - dl) * 3.2, 0.0, 1.0);

  vec3 skyTop = vec3(0.36, 0.63, 0.88);
  vec3 skyLow = vec3(0.70, 0.84, 0.95);
  vec3 sky = mix(skyLow, skyTop, smoothstep(0.0, 1.0, uv.y));
  // faint warm glow where the morning sun sits
  sky += vec3(0.16, 0.10, 0.02) * exp(-length((uv - vec2(0.18, 0.92)) * vec2(asp, 1.0)) * 2.2);

  vec3 lit = vec3(1.0, 0.985, 0.96);
  vec3 shadow = vec3(0.66, 0.74, 0.86);
  vec3 cloud = mix(lit, shadow, shade * 0.9);
  // undersides pick up the blue of the sky
  cloud = mix(cloud, skyLow, (1.0 - smoothstep(0.0, 0.6, c)) * 0.35);

  vec3 col = mix(sky, cloud, c);
  col += (hash(uv * uRes + fract(t)) - 0.5) * 0.018;
  // reveal from the loader: the clouds thicken in from white
  col = mix(vec3(0.66, 0.82, 0.94), col, uReveal);
  gl_FragColor = vec4(col, 1.0);
}`

// trail: previous frame faded + a soft dab at the cursor, stretched by its speed
const trailFrag = /* glsl */ `
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uMouse, uVel, uRes;
uniform float uStrength;
varying vec2 vUv;
void main(){
  float asp = uRes.x / uRes.y;
  float prev = texture2D(uPrev, vUv).r * 0.975;
  vec2 d = (vUv - uMouse) * vec2(asp, 1.0);
  float r = 0.07 + length(uVel) * 0.6;
  float dab = exp(-dot(d, d) / (r * r)) * uStrength;
  gl_FragColor = vec4(min(1.0, prev + dab * 0.22), 0.0, 0.0, 1.0);
}`

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }'

export function initSky() {
  const canvas = document.getElementById('skyCanvas')
  const hero = document.getElementById('hero')
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' })
  } catch {
    hero.classList.add('no-gl')
    return { uniforms: { uReveal: { value: 1 } }, render() {} }
  }
  // clouds are soft: render under native resolution, the browser upscales for free
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * 0.6)

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new THREE.PlaneGeometry(2, 2)

  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }
  let rtA = new THREE.WebGLRenderTarget(256, 256, rtOpts)
  let rtB = new THREE.WebGLRenderTarget(256, 256, rtOpts)

  const trailU = {
    uPrev: { value: rtA.texture }, uMouse: { value: new THREE.Vector2(-1, -1) }, uVel: { value: new THREE.Vector2() },
    uRes: { value: new THREE.Vector2(1, 1) }, uStrength: { value: 0 },
  }
  const trailScene = new THREE.Scene()
  trailScene.add(new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: trailU, vertexShader: vert, fragmentShader: trailFrag })))

  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uReveal: { value: 0 }, uScroll: { value: 0 },
    uTrail: { value: rtB.texture },
  }
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: skyFrag })))

  const resize = () => {
    const w = hero.clientWidth, h = hero.clientHeight
    renderer.setSize(w, h, false)
    uniforms.uRes.value.set(w, h)
    trailU.uRes.value.set(w, h)
  }
  resize(); addEventListener('resize', resize)

  const mouse = new THREE.Vector2(-1, -1), last = new THREE.Vector2(-1, -1)
  let moving = 0
  const blow = (e) => {
    const r = hero.getBoundingClientRect()
    mouse.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height)
    moving = 1
  }
  hero.addEventListener('pointermove', blow)
  // touch: a tap (or the start of a swipe) also clears the clouds under the finger
  hero.addEventListener('pointerdown', (e) => { last.set(-1, -1); blow(e) })
  hero.addEventListener('touchmove', (e) => blow(e.touches[0]), { passive: true })

  let visible = true
  ScrollTrigger.create({
    trigger: hero, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => (visible = s.isActive),
    onUpdate: (s) => (uniforms.uScroll.value = s.progress),
  })

  return {
    uniforms,
    render(time) {
      if (!visible) return
      // trail pass
      if (last.x < 0) last.copy(mouse)
      trailU.uVel.value.subVectors(mouse, last)
      trailU.uMouse.value.copy(mouse)
      trailU.uStrength.value = moving
      last.copy(mouse)
      moving *= 0.9
      trailU.uPrev.value = rtA.texture
      renderer.setRenderTarget(rtB)
      renderer.render(trailScene, cam)
      renderer.setRenderTarget(null)
      uniforms.uTrail.value = rtB.texture
      ;[rtA, rtB] = [rtB, rtA]
      // sky pass
      uniforms.uTime.value = time
      renderer.render(scene, cam)
    },
  }
}
