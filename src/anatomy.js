import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The Nimbus mattress, built from CSS 3D slabs. Scrolling first lifts the
// layers apart, then walks through them one by one: the active layer rises a
// little further and its label comes forward, the others step back.
export function initAnatomy() {
  const stack = document.getElementById('stack')
  const slabs = [...stack.querySelectorAll('.slab')]
  const labels = [...document.querySelectorAll('#layerLabels li')]
  const prog = document.getElementById('anatomyProg')
  const N = slabs.length
  const heights = slabs.map((s) => parseFloat(getComputedStyle(s).getPropertyValue('--h')))
  // resting z of each slab: stacked from the bottom (last in DOM) up
  const rest = []
  let total = 0
  for (let i = N - 1; i >= 0; i--) { rest[i] = total; total += heights[i] }

  let target = 0, cur = 0, active = -1
  ScrollTrigger.create({
    trigger: '#anatomie', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => (target = s.progress),
  })

  const show = (a) => {
    labels.forEach((l, j) => {
      l.classList.toggle('on', j === a)
      gsap.to(l, { opacity: j === a ? 1 : 0.28, x: j === a ? 0 : 14, duration: 0.6, ease: 'expo.out', overwrite: true })
    })
    slabs.forEach((s, j) => s.classList.toggle('dim', a >= 0 && j !== a))
  }
  gsap.set(labels, { opacity: 0, x: 30 })

  return {
    render() {
      cur += (target - cur) * 0.09
      const open = gsap.utils.clamp(0, 1, cur / 0.28)
      const e = open * open * (3 - 2 * open)
      // which layer is being described (after the opening phase)
      const walk = gsap.utils.clamp(0, 0.9999, (cur - 0.3) / 0.66)
      const a = cur < 0.3 ? -1 : Math.floor(walk * N)
      const gap = innerWidth < 820 ? 40 : Math.min(58, innerHeight * 0.055)
      // keep the whole stack centred on its middle while it opens
      const mid = (total + (N - 1) * gap * e) / 2
      slabs.forEach((s, i) => {
        const lift = a === i ? 24 : 0
        s.style.transform = `translateZ(${rest[i] + (N - 1 - i) * gap * e + lift - mid}px)`
      })
      stack.style.transform = `rotateX(${56 + e * 6}deg) rotateZ(${-36 + cur * 14}deg)`
      if (a !== active) {
        active = a
        if (a < 0) gsap.to(labels, { opacity: e > 0.5 ? 0.28 : 0, x: 14, duration: 0.5, overwrite: true }), slabs.forEach((s) => s.classList.remove('dim'))
        else show(a)
      }
      prog.style.width = cur * 100 + '%'
    },
  }
}
