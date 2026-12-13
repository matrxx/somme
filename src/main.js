import './style.css'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/instrument-sans'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { initSky } from './sky.js'
import { initAnatomy } from './anatomy.js'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
const $ = (s, c = document) => c.querySelector(s)
const $$ = (s, c = document) => [...c.querySelectorAll(s)]
const hasHover = matchMedia('(hover:hover) and (pointer:fine)').matches
const small = matchMedia('(max-width:820px)').matches
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- smooth scroll ---------- */
const lenis = new Lenis({ lerp: 0.085 })
lenis.stop()
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((t) => lenis.raf(t * 1000))
gsap.ticker.lagSmoothing(0)
const ease4 = (t) => 1 - Math.pow(1 - t, 4)
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href')
    if (id.length < 2) return
    e.preventDefault()
    lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.8, easing: ease4 })
  })
)

/* ---------- WebGL sky + mattress ---------- */
const sky = initSky()
const anatomy = initAnatomy()
gsap.ticker.add((t) => { sky.render(t); anatomy.render() })

/* ---------- cursor + magnetic ---------- */
const cur = $('#cursor'), curLabel = $('#cursorLabel')
if (hasHover) {
  const cx = gsap.quickTo(cur, 'x', { duration: 0.45, ease: 'power3' })
  const cy = gsap.quickTo(cur, 'y', { duration: 0.45, ease: 'power3' })
  addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY) })
  $$('[data-cursor]').forEach((el) => {
    el.addEventListener('mouseenter', () => { curLabel.textContent = el.dataset.cursor; cur.classList.add('is-big') })
    el.addEventListener('mouseleave', () => cur.classList.remove('is-big'))
  })
  $$('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1,0.45)' })
    const y = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1,0.45)' })
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.3)
    })
    el.addEventListener('mouseenter', () => cur.classList.add('is-link'))
    el.addEventListener('mouseleave', () => { x(0); y(0); cur.classList.remove('is-link') })
  })
  $$('.chips button').forEach((el) => {
    el.addEventListener('mouseenter', () => cur.classList.add('is-link'))
    el.addEventListener('mouseleave', () => cur.classList.remove('is-link'))
  })
}

/* ---------- clock : scroll runs the day from 07:00 to 23:00 ---------- */
ScrollTrigger.create({
  trigger: document.body, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const m = Math.round((7 * 60 + s.progress * 16 * 60) / 5) * 5
    $('#clockVal').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    // the sun in the top bar cools into a moon as the day runs out
    $('#clockSun').style.background = gsap.utils.interpolate('#ffd88a', '#d9def7', gsap.utils.clamp(0, 1, (s.progress - 0.6) / 0.4))
  },
})

/* ---------- big words : sized so they span the full width ---------- */
const fitWord = (el, maxH) => {
  const fit = () => {
    const ls = el.querySelectorAll('span')
    if (!ls.length) return
    el.style.fontSize = '100px'
    const w = ls[ls.length - 1].offsetLeft + ls[ls.length - 1].offsetWidth - ls[0].offsetLeft
    el.style.fontSize = Math.min((100 * el.clientWidth) / w, innerHeight * maxH) + 'px'
  }
  document.fonts.ready.then(fit)
  addEventListener('resize', fit)
}

/* ---------- loader : a night in fast-forward, then the clouds part ---------- */
const letters = $$('.hero__title .line > span')
const pillows = $$('.pillow')
gsap.set(letters, { yPercent: 110 })
gsap.set('.reveal-fade', { opacity: 0, y: 24 })
gsap.set('.topbar', { yPercent: -100 })
gsap.set('.dock', { yPercent: 160 })
gsap.set(pillows, { y: () => -innerHeight * 0.9, rotate: () => gsap.utils.random(-40, 40), opacity: 0 })
gsap.set('.drift', { opacity: 0 })
{
  const night = { m: 0 }
  const H = $('#loaderH'), M = $('#loaderM')
  gsap.timeline()
    .from('.loader__mid', { opacity: 0, y: 20, duration: 0.6, ease: 'power2.out' })
    .from('.loader__cloud', { opacity: 0, scale: 0.9, duration: 1, ease: 'power2.out', stagger: 0.1 }, 0)
    .to(night, {
      m: 480, duration: calm ? 0.4 : 2.1, ease: 'power2.inOut',
      onUpdate: () => { H.textContent = Math.floor(night.m / 60); M.textContent = String(Math.floor(night.m % 60)).padStart(2, '0') },
    }, 0.2)
    .addLabel('wake')
    .to('.loader__mid', { opacity: 0, y: -30, duration: 0.5, ease: 'power2.in' }, 'wake')
    // the clouds are blown aside, the sky behind them is the hero
    .to('.loader__cloud--l', { xPercent: -90, yPercent: -10, scale: 1.5, duration: 1.6, ease: 'power3.inOut' }, 'wake')
    .to('.loader__cloud--r', { xPercent: 90, yPercent: -20, scale: 1.6, duration: 1.6, ease: 'power3.inOut' }, 'wake')
    .to('.loader__cloud--b', { yPercent: 120, scale: 1.8, duration: 1.6, ease: 'power3.inOut' }, 'wake')
    .to('#loader', { backgroundColor: 'rgba(169,210,240,0)', duration: 1.2, ease: 'power2.inOut' }, 'wake+=0.2')
    .to(sky.uniforms.uReveal, { value: 1, duration: 2, ease: 'power2.out' }, 'wake')
    .to('.drift', { opacity: 1, duration: 1.6, ease: 'power2.out', stagger: 0.15 }, 'wake+=0.5')
    .to(letters, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.07 }, 'wake+=0.6')
    // pillows drop in and land softly, each with a small squash
    .to(pillows, { y: 0, rotate: 0, opacity: 1, duration: 1.5, ease: 'back.out(1.1)', stagger: 0.14 }, 'wake+=0.8')
    .to('.reveal-fade', { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, 'wake+=1.2')
    .to('.topbar', { yPercent: 0, duration: 1.1, ease: 'expo.out' }, '<')
    .to('.dock', { yPercent: 0, duration: 1.2, ease: 'expo.out' }, '<+=0.2')
    .add(() => { lenis.start(); $('#loader').remove(); navAuto() })
}

/* ---------- top bar : tucks away while reading down, returns on the way up.
   The dock stays: it is the navigation. ---------- */
function navAuto() {
  let hidden = false, lastY = scrollY
  const set = (h) => { if (h === hidden) return; hidden = h; gsap.to('.topbar', { yPercent: h ? -110 : 0, duration: 0.6, ease: 'power3.out' }) }
  const check = () => {
    const y = scrollY, dy = y - lastY
    $('.topbar').classList.toggle('is-over', y > innerHeight * 0.8)
    if (Math.abs(dy) > 6) { set(dy > 0 && y > innerHeight * 0.6); lastY = y }
  }
  lenis.on('scroll', check)
  addEventListener('scroll', check, { passive: true })
}

/* ---------- liquid glass : the highlight follows the pointer or the finger ---------- */
$$('.glass').forEach((el) => {
  const move = (e) => {
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%')
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%')
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerdown', (e) => { move(e); gsap.fromTo(el, { scale: 0.96 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1,0.4)' }) })
  el.addEventListener('pointerleave', () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my') })
})

/* ---------- hero : parallax, squishy pillows, scroll exit ---------- */
{
  const layers = $$('.hero [data-depth]')
  if (hasHover) {
    const qs = layers.map((el) => ({ x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }), d: +el.dataset.depth }))
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5
      qs.forEach((q) => { q.x(-nx * 70 * q.d); q.y(-ny * 50 * q.d) })
    })
  }
  // press a pillow: it squashes and puffs back up
  pillows.forEach((p) => {
    p.dataset.cursor = 'Presser'
    const press = () => {
      if (p._busy) return
      p._busy = true
      gsap.timeline({ onComplete: () => (p._busy = false) })
        .to(p, { scaleX: 1.14, scaleY: 0.82, duration: 0.18, ease: 'power2.out' })
        .to(p, { scaleX: 1, scaleY: 1, duration: 1.1, ease: 'elastic.out(1,0.35)' })
    }
    p.addEventListener('pointerdown', press)
  })
  gsap.to('.hero__inner', { yPercent: 18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '25% top', end: 'bottom top', scrub: true } })
  // pillows float up and away faster than the page, the clouds lag behind
  layers.forEach((el) => {
    const d = +el.dataset.depth
    const isPillow = el.classList.contains('pillow')
    gsap.to(el, { yPercent: -(isPillow ? 90 : 30) * d, rotate: isPillow ? `+=${gsap.utils.random(-30, 30)}` : 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  })
}

/* ---------- cloud bands : each layer crosses the seam at its own pace ---------- */
$$('.cloudline').forEach((band) => {
  $$('.cloudline__c', band).forEach((c, i) => {
    const s = +c.dataset.speed, d = +c.dataset.drift
    gsap.fromTo(c, { yPercent: 40 * s, x: -d }, {
      yPercent: -40 * s, x: d, ease: 'none',
      scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true },
    })
    // a slow breath on top of the parallax, so the band is never quite still
    gsap.to(c, { scale: 1.04, duration: 5 + i * 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 60%' })
  })
})

/* ---------- marquee, reacts to scroll speed ---------- */
{
  const track = $('#stripTrack')
  track.innerHTML += track.innerHTML + track.innerHTML
  const third = () => track.scrollWidth / 3
  let x = 0
  gsap.ticker.add(() => {
    x -= 0.6 + Math.abs(lenis.velocity) * 0.25
    if (-x >= third()) x += third()
    gsap.set(track, { x })
  })
}

/* ---------- manifesto ---------- */
{
  const el = $('#manifestoText')
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w} </span>`).join('')
  gsap.to($$('.w', el), { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: 0.6 } })
  $$('[data-count]').forEach((n) => {
    const end = +n.dataset.count, o = { v: 0 }
    ScrollTrigger.create({ trigger: n, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => (n.textContent = Math.round(o.v)) }) })
  })
}

/* ---------- headings : lines rise into place ---------- */
$$('.anatomy__head h2, .collection__intro h2, .matter__head h2, .pick__head h2').forEach((h) =>
  gsap.from($$('.line > span', h), { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: h, start: 'top 82%' } })
)

/* ---------- collection : cushion cards drifting like clouds ----------
   Desktop: the section is pinned and vertical scroll slides the track
   sideways; cards bob at their own pace, sway with the scroll speed, lean
   toward the cursor and squash when pressed. Phones: a native swipe row. */
{
  const sec = $('.collection'), track = $('#colTrack'), cards = $$('.card', track), intro = $('.collection__intro')
  const count = $('#colCount'), bar = $('#colProg')
  const N = cards.length
  const setActive = (p) => {
    count.textContent = String(Math.min(N, 1 + Math.round(p * (N - 1)))).padStart(2, '0')
    bar.style.width = 100 / N + p * (100 - 100 / N) + '%'
  }
  const wide = matchMedia('(min-width:821px)')
  let dist = 0, target = 0, cur = 0
  const layout = () => {
    if (!wide.matches) { sec.style.height = ''; gsap.set([track, intro], { x: 0, opacity: 1 }); return }
    dist = Math.max(0, track.scrollWidth - innerWidth)
    sec.style.height = innerHeight + dist + 'px'
  }
  layout()
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true,
    onRefresh: layout, onUpdate: (s) => (target = s.progress),
  })
  gsap.set(cards, { transformPerspective: 1000 })
  // each card drifts on its own slow loop, like a cloud
  cards.forEach((c, i) => gsap.to(c, { y: (i % 2 ? 1 : -1) * 14, duration: 3.2 + (i % 3) * 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: -i }))
  const sway = cards.map((c) => gsap.quickTo(c, 'rotation', { duration: 0.8, ease: 'power3' }))
  gsap.ticker.add(() => {
    if (!wide.matches) return
    cur += (target - cur) * 0.1
    gsap.set(track, { x: -cur * dist })
    // the intro steps back as the first cushions drift over it
    const covered = gsap.utils.clamp(0, 1, (cur * dist) / (intro.offsetWidth * 0.8))
    gsap.set(intro, { x: -cur * dist * 0.25, opacity: 1 - covered })
    setActive(cur)
    const v = gsap.utils.clamp(-5, 5, lenis.velocity * 0.12)
    sway.forEach((q, i) => q(v * (i % 2 ? 0.8 : 1.2)))
  })
  // phones: the counter follows the swipe
  track.addEventListener('scroll', () => {
    if (wide.matches) return
    setActive(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth))
  }, { passive: true })
  setActive(0)
  addEventListener('resize', layout)
  wide.addEventListener('change', () => { layout(); ScrollTrigger.refresh() })

  cards.forEach((c) => {
    const img = $('.card__img', c)
    if (hasHover) {
      const rx = gsap.quickTo(c, 'rotationX', { duration: 0.8, ease: 'power3' })
      const ry = gsap.quickTo(c, 'rotationY', { duration: 0.8, ease: 'power3' })
      const ix = gsap.quickTo(img, 'x', { duration: 0.8, ease: 'power3' })
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect()
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5
        ry(nx * 10); rx(-ny * 8); ix(nx * 12)
      })
      c.addEventListener('mouseleave', () => { rx(0); ry(0); ix(0) })
    }
    // press: the cushion squashes and puffs back up
    c.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.card__add')) return
      gsap.timeline()
        .to(c, { scaleX: 1.04, scaleY: 0.95, duration: 0.15, ease: 'power2.out' })
        .to(c, { scaleX: 1, scaleY: 1, duration: 0.9, ease: 'elastic.out(1,0.35)' })
    })
    const add = $('.card__add', c)
    add.addEventListener('click', () => {
      const on = add.classList.toggle('on')
      add.textContent = on ? 'Ajouté' : 'Ajouter'
      gsap.fromTo(c, { scale: on ? 1.04 : 0.98 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1,0.4)' })
    })
  })
  gsap.from(cards, { autoAlpha: 0, yPercent: 20, duration: 1.2, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: sec, start: 'top 70%' } })
}

/* ---------- materials : they drift down like down feathers ---------- */
{
  const mats = $$('.mat__img img')
  gsap.set(mats, { autoAlpha: 0 })
  const fall = () => {
    mats.forEach((m, i) => {
      gsap.timeline({ delay: i * 0.18 })
        .fromTo(m, { autoAlpha: 0, y: -260 }, { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power2.out' }, 0)
        // the sway: side to side, tilting into each swing, fading out as it lands
        .fromTo(m, { x: -60, rotation: -18 }, { x: 0, rotation: 0, duration: 2.2, ease: 'elastic.out(0.6,0.25)' }, 0)
    })
  }
  ScrollTrigger.create({ trigger: '.matter__grid', start: 'top 75%', once: true, onEnter: fall })
  // blow on it: it lifts, turns, and sways back down
  mats.forEach((m) => m.addEventListener('click', () => {
    if (m._busy) return
    m._busy = true
    const dir = Math.random() < 0.5 ? -1 : 1
    gsap.timeline({ onComplete: () => (m._busy = false) })
      .to(m, { y: -140, x: dir * 40, rotation: dir * 25, duration: 0.6, ease: 'power2.out' })
      .to(m, { y: 0, duration: 1.8, ease: 'sine.inOut' })
      .to(m, { keyframes: { x: [dir * 40, -dir * 30, dir * 18, 0], rotation: [dir * 25, -dir * 15, dir * 8, 0] }, duration: 1.8, ease: 'sine.inOut' }, '<')
  }))
  gsap.from('.mat h3, .mat p', { y: 30, opacity: 0, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.matter__grid', start: 'top 70%' } })
}

/* ---------- atelier : the photo opens like a pillowcase ---------- */
gsap.fromTo('.atelier__img', { clipPath: 'inset(18% 14% 18% 14% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.atelier', start: 'top 85%', end: 'top 15%', scrub: 0.6 } })
gsap.fromTo('.atelier__img img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.atelier', start: 'top bottom', end: 'bottom top', scrub: true } })
{
  const p = $('#signPath'), len = p.getTotalLength()
  gsap.set(p, { strokeDasharray: len, strokeDashoffset: len })
  gsap.to(p, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', scrollTrigger: { trigger: '.sign', start: 'top 88%' } })
}
gsap.from('.atelier__txt > *', { y: 50, opacity: 0, stagger: 0.1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.atelier__txt', start: 'top 72%' } })

/* ---------- gallery : horizontal drift, skews with scroll speed ---------- */
{
  const track = $('#galleryTrack'), section = $('.gallery')
  gsap.to(track, { x: () => -(track.scrollWidth - innerWidth + 60), ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true } })
  const skew = gsap.quickTo(track, 'skewX', { duration: 0.6, ease: 'power3' })
  gsap.ticker.add(() => skew(gsap.utils.clamp(-7, 7, -lenis.velocity * 0.22)))
}

/* ---------- pillow finder ---------- */
{
  const why = {
    dos: "Sur le dos, la nuque doit être tenue sans que la tête parte en avant : une épaisseur moyenne.",
    cote: "Sur le côté, l'épaule creuse un vide entre la tête et le matelas : il faut de la hauteur qui ne s'affaisse pas.",
    ventre: "Sur le ventre, un oreiller trop haut cambre la nuque : le plus fin possible.",
  }
  const tempNote = { chaud: ' Taie en lin, qui évacue la chaleur.', froid: ' Garnissage 95 % duvet, qui garde mieux la chaleur.', neutre: '' }
  const base = { ventre: 0, dos: 1, cote: 2 }
  const feel = { souple: -1, mi: 0, ferme: 1 }
  const firm = ['souple', 'médium', 'ferme'], height = ['11 cm', '14 cm', '17 cm']
  const val = (n) => $(`.chips[data-name=${n}] .on`).dataset.v
  const img = $('#resultImg'), name = $('#resultName'), whyEl = $('#resultWhy'), label = $('#submitLabel')
  let current = ''
  const update = (animate) => {
    const pos = val('pos'), temp = val('temp')
    const k = gsap.utils.clamp(0, 2, base[pos] + feel[val('feel')])
    const linen = temp === 'chaud'
    const price = 89 + (linen ? 30 : 0) + (temp === 'froid' ? 20 : 0)
    const title = `Cumulus ${firm[k]}${linen ? ', taie lin' : ''}`
    const src = linen ? '/media/pillow_oat.webp' : '/media/pillow_white.webp'
    if (title === current) return
    current = title
    const apply = () => {
      name.textContent = title
      whyEl.textContent = `${why[pos]}${tempNote[temp]} Hauteur ${height[k]}.`
      label.textContent = `L'essayer cent nuits · ${price} €`
      if (img.getAttribute('src') !== src) img.src = src
    }
    if (!animate) return apply()
    gsap.timeline()
      .to([name, whyEl], { y: -12, opacity: 0, duration: 0.25, ease: 'power2.in' })
      .to(img, { scaleX: 1.12, scaleY: 0.84, duration: 0.2, ease: 'power2.in' }, 0)
      .add(apply)
      .to([name, whyEl], { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05 })
      .to(img, { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1,0.35)' }, '<')
  }
  $$('.chips').forEach((c) => c.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return
    $$('button', c).forEach((x) => x.classList.toggle('on', x === b))
    update(true)
  }))
  update(false)
  $('#pickForm').addEventListener('submit', (e) => {
    e.preventDefault()
    const out = $('#formOk')
    out.textContent = `C'est noté : votre ${current} part de l'atelier sous 48 h. (Démonstration, rien n'est envoyé.)`
    gsap.from(out, { y: 20, opacity: 0, duration: 0.8, ease: 'expo.out' })
    // a burst of down from the button
    const r = $('.submit').getBoundingClientRect()
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('i')
      s.className = 'down'
      Object.assign(s.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' })
      document.body.appendChild(s)
      const dx = gsap.utils.random(-280, 280)
      gsap.timeline({ onComplete: () => s.remove() })
        .to(s, { x: dx * 0.6, y: gsap.utils.random(-260, -80), rotation: gsap.utils.random(-180, 180), duration: 0.7, ease: 'power3.out' })
        .to(s, { x: dx, y: '+=160', rotation: '+=120', opacity: 0, duration: gsap.utils.random(1.6, 2.6), ease: 'sine.in' })
    }
  })
  gsap.from('.form > *', { y: 40, opacity: 0, stagger: 0.07, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.form', start: 'top 80%' } })
}

/* ---------- footer : night falls, the name rises ---------- */
{
  const word = $('#footerWord')
  word.innerHTML = 'Somme'.split('').map((c) => `<span>${c}</span>`).join('')
  fitWord(word, 0.6)
  const ls = $$('span', word)
  gsap.set(ls, { yPercent: 70 })
  gsap.to(ls, { yPercent: 0, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: '#footerSpacer', start: 'top 85%', end: 'bottom bottom', scrub: true } })
  gsap.from('.footer__cols > *', { y: 40, opacity: 0, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '#footerSpacer', start: 'top 70%', end: 'top 10%', scrub: true } })
  // a sky of stars, scattered once
  $('.stars').innerHTML = Array.from({ length: small ? 50 : 110 }, () =>
    `<i style="left:${gsap.utils.random(0, 100)}%;top:${gsap.utils.random(0, 70)}%;--s:${gsap.utils.random(1, 2.6)}px;--t:${gsap.utils.random(2, 6)}s;--dl:-${gsap.utils.random(0, 6)}s"></i>`).join('')
}

/* ---------- the day goes by ----------
   Each section declares the light of its hour. As the next section rises
   through the viewport the whole page blends toward it: morning sky, linen
   white, noon, golden hour, dusk, then night in the footer. */
{
  const tones = [
    ['.hero', '#a9d2f0'], ['.strip', '#f5f1e8'], ['.manifesto', '#f5f1e8'], ['.anatomy', '#d7e8f5'],
    ['.collection', '#b4d6f0'], ['.matter', '#f5f1e8'], ['.atelier', '#f2dfc4'], ['.gallery', '#f1b89c'], ['.pick', '#272b52'],
  ].map(([s, bg]) => {
    const n = parseInt(bg.slice(1), 16), lum = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255
    return { el: $(s), bg, fg: lum > 0.5 ? '#17233a' : '#f5f1e8' }
  })
  const root = document.documentElement // the top bar and the dock read the tones too
  let lastBg = ''
  const paint = () => {
    const vh = innerHeight
    let i = 0
    for (let k = 1; k < tones.length; k++) if (tones[k].el.getBoundingClientRect().top < vh * 0.85) i = k
    const a = tones[Math.max(0, i - 1)], b = tones[i]
    const p = i === 0 ? 1 : gsap.utils.clamp(0, 1, (vh * 0.85 - b.el.getBoundingClientRect().top) / (vh * 0.5))
    const q = gsap.utils.clamp(0, 1, (p - 0.4) / 0.2)
    const bg = gsap.utils.interpolate(a.bg, b.bg, p), fg = gsap.utils.interpolate(a.fg, b.fg, q)
    if (bg === lastBg) return
    lastBg = bg
    root.style.setProperty('--bg', bg)
    root.style.setProperty('--fg', fg)
  }
  paint()
  lenis.on('scroll', paint)
  addEventListener('scroll', paint, { passive: true })
  addEventListener('resize', paint)
}

addEventListener('load', () => ScrollTrigger.refresh())
