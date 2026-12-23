<script setup lang="ts">
/**
 * Drifting bioluminescent motes on a canvas. Decorative only: hidden from
 * assistive tech, paused offscreen or in a background tab, and rendered as a
 * single static frame when the visitor prefers reduced motion.
 */
const props = withDefaults(defineProps<{
  /** Particles per 10,000 css px². */
  density?: number
  /** 0 to 1, overall brightness. */
  intensity?: number
  /** Whether motes react to the pointer (hover, swipe and tap). */
  interactive?: boolean
  /** Force the glowing night palette regardless of colour mode. */
  night?: boolean
}>(), {
  density: 1.1,
  intensity: 1,
  interactive: true,
  night: false
})

type Mote = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  speed: number
  hue: 0 | 1
}

const canvas = ref<HTMLCanvasElement | null>(null)

let ctx: CanvasRenderingContext2D | null = null
let motes: Mote[] = []
let width = 0
let height = 0
let dpr = 1
let raf = 0
let visible = true
let reduced = false
const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, lastMove: 0 }
const REACH = 150
let idleTimer: ReturnType<typeof setTimeout> | undefined

let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let motionQuery: MediaQueryList | null = null

function seed() {
  const count = Math.min(220, Math.round((width * height) / 10000 * props.density))
  motes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.12,
    vy: -0.04 - Math.random() * 0.14,
    r: 1.2 + Math.random() ** 2 * 5.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.4 + Math.random() * 0.9,
    hue: Math.random() < 0.78 ? 0 : 1
  }))
}

function resize() {
  const el = canvas.value
  if (!el || !ctx) return
  const rect = el.getBoundingClientRect()
  width = rect.width
  height = rect.height
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  seed()
  draw(0)
}

function draw(time: number) {
  if (!ctx) return
  const dark = props.night || document.documentElement.classList.contains('dark')
  // Dark mode glows (additive); light mode uses deeper, quieter inks.
  const teal = dark ? '0, 240, 238' : '0, 112, 110'
  const violet = dark ? '130, 66, 255' : '79, 25, 187'
  const gain = (dark ? 1 : 0.55) * props.intensity

  ctx.clearRect(0, 0, width, height)
  ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'

  for (const m of motes) {
    if (!reduced) {
      if (props.interactive && pointer.active) {
        const dx = m.x - pointer.x
        const dy = m.y - pointer.y
        const d = Math.hypot(dx, dy)
        if (d < REACH && d > 0.5) {
          const f = (1 - d / REACH) ** 2
          // Ease away from the pointer, and get dragged along with its motion.
          m.vx += (dx / d) * f * 0.35 + pointer.vx * f * 0.05
          m.vy += (dy / d) * f * 0.35 + pointer.vy * f * 0.05
        }
      }
      m.vx *= 0.96
      m.vy = m.vy * 0.96 + (-0.06 - m.r * 0.004) * 0.015
      m.x += m.vx + Math.sin(time * 0.0004 * m.speed + m.phase) * 0.12
      m.y += m.vy
      if (m.y < -m.r * 6) {
        m.y = height + m.r * 6
        m.x = Math.random() * width
      }
      if (m.x < -m.r * 6) m.x = width + m.r * 6
      if (m.x > width + m.r * 6) m.x = -m.r * 6
    }

    const pulse = reduced ? 0.7 : 0.55 + 0.45 * Math.sin(time * 0.0011 * m.speed + m.phase)
    let near = 0
    if (props.interactive && pointer.active && !reduced) {
      const d = Math.hypot(m.x - pointer.x, m.y - pointer.y)
      if (d < REACH * 1.3) near = (1 - d / (REACH * 1.3)) ** 2
    }
    const alpha = (0.14 + m.r * 0.06) * pulse * gain * (1 + near * 2.2)
    const rgb = m.hue === 0 ? teal : violet
    const glow = m.r * 5 * (1 + near * 0.6)

    const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, glow)
    g.addColorStop(0, `rgba(${rgb}, ${Math.min(alpha, 0.55)})`)
    g.addColorStop(0.25, `rgba(${rgb}, ${Math.min(alpha * 0.4, 0.25)})`)
    g.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(m.x, m.y, glow, 0, Math.PI * 2)
    ctx.fill()
  }
}

function frame(time: number) {
  raf = 0
  if (!visible || document.hidden || reduced) return
  draw(time)
  raf = requestAnimationFrame(frame)
}

function start() {
  if (raf || reduced || !visible || document.hidden) return
  raf = requestAnimationFrame(frame)
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function track(clientX: number, clientY: number) {
  const el = canvas.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const x = clientX - rect.left
  const y = clientY - rect.top
  const now = performance.now()
  const dt = Math.max(now - pointer.lastMove, 8)
  const fresh = pointer.active && now - pointer.lastMove < 200
  const clamp = (v: number) => Math.max(-30, Math.min(30, v))
  pointer.vx = fresh ? clamp((x - pointer.x) / dt * 16) : 0
  pointer.vy = fresh ? clamp((y - pointer.y) / dt * 16) : 0
  pointer.x = x
  pointer.y = y
  pointer.lastMove = now
  pointer.active = x >= -REACH && y >= -REACH && x <= rect.width + REACH && y <= rect.height + REACH

  // Touch gives no "leave" event, so let the effect fade once the finger stops.
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    pointer.active = false
  }, 900)
}

function onPointerMove(event: PointerEvent) {
  track(event.clientX, event.clientY)
}

function onTouchMove(event: TouchEvent) {
  const t = event.touches[0]
  if (t) track(t.clientX, t.clientY)
}

function onPointerDown(event: PointerEvent) {
  track(event.clientX, event.clientY)
  // A tap sends a soft ripple outward.
  for (const m of motes) {
    const dx = m.x - pointer.x
    const dy = m.y - pointer.y
    const d = Math.hypot(dx, dy)
    if (d < REACH * 1.6 && d > 0.5) {
      const f = (1 - d / (REACH * 1.6)) ** 2
      m.vx += (dx / d) * f * 3
      m.vy += (dy / d) * f * 3
    }
  }
}

function onPointerLeave() {
  pointer.active = false
}

function onVisibility() {
  if (document.hidden) stop()
  else start()
}

function teardown() {
  stop()
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('touchmove', onTouchMove)
  window.removeEventListener('pointerdown', onPointerDown)
  document.documentElement.removeEventListener('pointerleave', onPointerLeave)
  clearTimeout(idleTimer)
  document.removeEventListener('visibilitychange', onVisibility)
}

function init(el: HTMLCanvasElement) {
  teardown()
  ctx = el.getContext('2d')
  if (!ctx) return

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(el)

  intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true
    if (visible) start()
    else stop()
  })
  intersectionObserver.observe(el)

  if (props.interactive) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
  }
  document.addEventListener('visibilitychange', onVisibility)

  resize()
  start()
}

// A watcher (not onMounted) so we re-init if the element is ever swapped out.
watch(canvas, (el) => {
  if (el) init(el)
}, { immediate: true, flush: 'post' })

function onMotionChange(event: MediaQueryListEvent) {
  reduced = event.matches
  if (reduced) {
    stop()
    draw(0)
  } else {
    start()
  }
}

onBeforeUnmount(teardown)
</script>

<template>
  <canvas
    ref="canvas"
    class="pointer-events-none absolute inset-0 size-full"
    aria-hidden="true"
  />
</template>
