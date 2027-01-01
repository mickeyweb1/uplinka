import { useEffect, useMemo, useRef, useState } from 'react'

function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...props }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal${visible ? ' reveal--in' : ''} ${className}`.trim()}
      style={{ '--reveal-delay': `${delay}ms` }}
      {...props}
    >
      {children}
    </Tag>
  )
}

/* =========================
   MEDIA HELPERS
   (kept in this file so no extra JSX files are needed)
========================= */

// Drifting "network" of nodes that connect to each other and react to the pointer.
function NetworkCanvas({ density = 1 }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d')
    const host = canvas.closest('section') || canvas.parentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let width = 0
    let height = 0
    let nodes = []
    let frame = 0
    let visible = true
    const pointer = { x: -9999, y: -9999 }

    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.round(Math.min(64, (width * height) / 17000) * density)
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1.4 + Math.random() * 1.8,
        gold: Math.random() < 0.15,
      }))
    }

    function draw() {
      ctx.clearRect(0, 0, width, height)

      for (const n of nodes) {
        if (!reduceMotion) {
          n.x += n.vx
          n.y += n.vy
          if (n.x < 0 || n.x > width) n.vx *= -1
          if (n.y < 0 || n.y > height) n.vy *= -1

          const dx = pointer.x - n.x
          const dy = pointer.y - n.y
          const dist = Math.hypot(dx, dy)
          if (dist < 160 && dist > 0) {
            n.x += (dx / dist) * 0.35
            n.y += (dy / dist) * 0.35
          }
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 130) {
            ctx.strokeStyle = `rgba(255,255,255,${(1 - d / 130) * 0.28})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }

        const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y)
        if (pd < 180) {
          ctx.strokeStyle = `rgba(232,178,108,${(1 - pd / 180) * 0.7})`
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.stroke()
        }
      }

      for (const n of nodes) {
        ctx.fillStyle = n.gold ? 'rgba(232,178,108,.95)' : 'rgba(255,255,255,.75)'
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function loop() {
      if (visible) draw()
      frame = requestAnimationFrame(loop)
    }

    function onMove(event) {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }

    function onLeave() {
      pointer.x = -9999
      pointer.y = -9999
    }

    resize()
    draw()
    if (!reduceMotion) frame = requestAnimationFrame(loop)

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    visibilityObserver.observe(canvas)

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
    }
  }, [density])

  return <canvas ref={canvasRef} className="media-backdrop__network" />
}

// Skip video for reduced-motion users and slow / data-saver connections.
function canPlayVideo() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  const connection = navigator.connection
  if (connection && (connection.saveData || /2g|3g/.test(connection.effectiveType || ''))) return false
  return true
}

/**
 * Background layer for a section. Put it as the first child of a
 * position:relative section. Every file is optional: if a video or image is
 * missing it silently falls back to the green gradient + animated network.
 */
export function MediaBackdrop({ video, poster, image, network = true, lazy = false, tone = 'default' }) {
  const still = image || poster
  const [stillFailed, setStillFailed] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const [videoReady, setVideoReady] = useState(false)
  const videoRef = useRef(null)
  const playVideo = useMemo(() => Boolean(video) && canPlayVideo(), [video])

  // Only play while on screen
  useEffect(() => {
    const el = videoRef.current
    if (!el) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {})
      else el.pause()
    }, { threshold: 0.1 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [playVideo, videoFailed])

  return (
    <div className="media-backdrop" aria-hidden="true">
      {still && !stillFailed && (
        <img
          className="media-backdrop__img"
          src={still}
          alt=""
          loading={lazy ? 'lazy' : 'eager'}
          decoding="async"
          onError={() => setStillFailed(true)}
        />
      )}

      {playVideo && !videoFailed && (
        <video
          ref={videoRef}
          className={`media-backdrop__video${videoReady ? ' is-ready' : ''}`}
          src={video}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload={lazy ? 'none' : 'metadata'}
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
        />
      )}

      <div className={`media-backdrop__overlay media-backdrop__overlay--${tone}`} />
      {network && <NetworkCanvas />}
    </div>
  )
}

// Photo with a designed fallback, so the layout still looks good before real photos are added.
export function MediaImage({ src, alt = '', icon: Icon, label, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(!src)

  return (
    <div className={`media-frame ${className}`.trim()}>
      {failed ? (
        <div className="media-frame__fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : 'true'}>
          {Icon && <Icon size={42} />}
          {label && <span>{label}</span>}
        </div>
      ) : (
        <img src={src} alt={alt} loading={loading} decoding="async" onError={() => setFailed(true)} />
      )}
    </div>
  )
}

/* =========================
   PLAYFUL LAYER
   Small cat that follows the mouse / touch, leaves paw prints,
   plus click sparkles and a soft glow on cards.
========================= */

const CAT_W = 72
const CAT_H = 54
const CAT_LINES = ['meow!', 'mrrp?', 'purrr...', 'found an opportunity?', 'ooh, a business!', 'I run this site now', 'nap time soon']

function spawn(className, x, y, vars = {}) {
  const el = document.createElement('span')
  el.className = className
  el.style.left = `${x}px`
  el.style.top = `${y}px`
  Object.entries(vars).forEach(([key, value]) => el.style.setProperty(key, value))
  el.addEventListener('animationend', () => el.remove(), { once: true })
  document.body.appendChild(el)
  return el
}

export function CatCompanion() {
  const rootRef = useRef(null)
  const bubbleRef = useRef(null)
  const [enabled, setEnabled] = useState(() => {
    try {
      return window.localStorage.getItem('uplinka_cat') !== 'off'
    } catch {
      return true
    }
  })

  function toggle() {
    setEnabled((current) => {
      const next = !current
      try {
        window.localStorage.setItem('uplinka_cat', next ? 'on' : 'off')
      } catch {
        /* storage blocked: ignore */
      }
      return next
    })
  }

  /* Soft glow that follows the pointer inside cards (mouse only) */
  useEffect(() => {
    const selector = '.type-card, .info-card, .journey-card, .audience-card, .info-process-card, .moment'

    function onMove(event) {
      if (event.pointerType !== 'mouse') return
      const card = event.target.closest?.(selector)
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
      card.style.setProperty('--my', `${event.clientY - rect.top}px`)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  /* Click / tap sparkles */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const colours = ['#D69A55', '#F3D3A4', '#FFFFFF', '#3FA77C']

    function onDown(event) {
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.6
        const distance = 26 + Math.random() * 30
        const el = spawn('spark', event.clientX, event.clientY, {
          '--dx': `${Math.cos(angle) * distance}px`,
          '--dy': `${Math.sin(angle) * distance}px`,
        })
        el.style.background = colours[i % colours.length]
      }
    }

    window.addEventListener('pointerdown', onDown, { passive: true })
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])

  /* The cat itself */
  useEffect(() => {
    if (!enabled) return undefined
    const root = rootRef.current
    const bubble = bubbleRef.current
    if (!root || !bubble) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let x = 24
    let y = window.innerHeight - CAT_H - 24
    let tx = x + CAT_W / 2
    let ty = y + CAT_H / 2
    let face = 1
    let state = 'sit'
    let lastMove = performance.now()
    let lastTime = lastMove
    let frame = 0
    let bubbleTimer = 0
    let stepped = 0
    let pawSide = 1
    let pawCount = 0

    function apply() {
      root.style.transform = `translate3d(${x}px, ${y}px, 0)`
      root.style.setProperty('--face', face)
      if (root.dataset.state !== state) root.dataset.state = state
    }

    function say(text, duration = 1900) {
      bubble.textContent = text
      bubble.classList.add('is-on')
      clearTimeout(bubbleTimer)
      bubbleTimer = setTimeout(() => bubble.classList.remove('is-on'), duration)
    }

    function setTarget(event) {
      tx = event.clientX
      ty = event.clientY
      lastMove = performance.now()
    }

    function onDown(event) {
      setTarget(event)
      const cx = x + CAT_W / 2
      const cy = y + CAT_H / 2
      if (Math.hypot(event.clientX - cx, event.clientY - cy) < 120) {
        say(CAT_LINES[Math.floor(Math.random() * CAT_LINES.length)])
        root.classList.remove('is-jump')
        void root.offsetWidth // restart the jump animation
        root.classList.add('is-jump')
      }
    }

    function loop(now) {
      const dt = Math.min(48, now - lastTime) / 16.67
      lastTime = now

      const cx = x + CAT_W / 2
      const cy = y + CAT_H / 2
      const dx = tx - cx
      const dy = ty - cy
      const dist = Math.hypot(dx, dy)
      const stopAt = 78

      if (dist > stopAt) {
        const speed = Math.min(6, 1.3 + (dist - stopAt) * 0.04) * dt
        const vx = (dx / dist) * speed
        const vy = (dy / dist) * speed
        x += vx
        y += vy
        if (Math.abs(dx) > 6) face = dx > 0 ? 1 : -1
        state = 'walk'

        stepped += speed
        if (stepped > 46 && pawCount < 24) {
          stepped = 0
          pawSide *= -1
          pawCount += 1
          const angle = (Math.atan2(vy, vx) * 180) / Math.PI + 90
          const el = spawn('paw', cx - 5 + -vy * pawSide * 4, cy + 14 + vx * pawSide * 4, {
            '--rot': `${angle}deg`,
          })
          el.addEventListener('animationend', () => { pawCount -= 1 }, { once: true })
        }
      } else if (state === 'walk') {
        state = 'sit'
      }

      if (state === 'sleep' && now - lastMove < 800) state = 'sit'
      if (state === 'sit' && now - lastMove > 7000) state = 'sleep'

      x = Math.max(0, Math.min(window.innerWidth - CAT_W, x))
      y = Math.max(0, Math.min(window.innerHeight - CAT_H, y))

      apply()
      frame = requestAnimationFrame(loop)
    }

    apply()
    window.addEventListener('pointerdown', onDown, { passive: true })

    if (reduceMotion) {
      // Calm version: the cat stays in the corner and only reacts to clicks near it.
      return () => {
        window.removeEventListener('pointerdown', onDown)
        clearTimeout(bubbleTimer)
      }
    }

    window.addEventListener('pointermove', setTarget, { passive: true })
    frame = requestAnimationFrame(loop)
    const hello = setTimeout(() => say('hi! follow me, or I follow you'), 1200)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(bubbleTimer)
      clearTimeout(hello)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', setTarget)
    }
  }, [enabled])

  return (
    <>
      {enabled && (
        <div ref={rootRef} className="cat" data-state="sit" aria-hidden="true">
          <div ref={bubbleRef} className="cat__bubble" />
          <span className="cat__zzz"><i>z</i><i>z</i><i>z</i></span>

          <div className="cat__flip">
            <svg className="cat__svg" viewBox="0 0 80 60" width={CAT_W} height={CAT_H}>
              <g className="cat__tail">
                <path d="M16 34 C3 34 1 16 12 11" fill="none" stroke="#E2A45A" strokeWidth="6" strokeLinecap="round" />
                <circle cx="12" cy="11" r="3.2" fill="#F6E7D0" />
              </g>

              <g className="cat__legs">
                <rect className="cat__leg cat__leg--b1" x="20" y="40" width="7" height="15" rx="3.5" fill="#C98639" />
                <rect className="cat__leg cat__leg--f1" x="47" y="40" width="7" height="15" rx="3.5" fill="#C98639" />
                <rect className="cat__leg cat__leg--b2" x="28" y="40" width="7" height="15" rx="3.5" fill="#E2A45A" />
                <rect className="cat__leg cat__leg--f2" x="55" y="40" width="7" height="15" rx="3.5" fill="#E2A45A" />
              </g>

              <g className="cat__body">
                <ellipse cx="38" cy="36" rx="24" ry="13" fill="#E2A45A" />
                <path d="M26 25 q3 6 0 12 M34 24 q3 6 0 13 M42 24 q3 6 0 13" stroke="#C98639" strokeWidth="3" fill="none" strokeLinecap="round" />
                <ellipse cx="40" cy="43" rx="15" ry="5" fill="#F6E7D0" opacity=".85" />
              </g>

              <g className="cat__head">
                <polygon points="48,20 49,5 59,15" fill="#E2A45A" />
                <polygon points="59,15 69,5 70,20" fill="#E2A45A" />
                <polygon points="51,17 51.5,9 56,14" fill="#F2B8A0" />
                <polygon points="62,14 67,9 67.5,17" fill="#F2B8A0" />
                <circle cx="59" cy="27" r="13" fill="#E2A45A" />
                <path d="M55 15 v4 M59 14 v5 M63 15 v4" stroke="#C98639" strokeWidth="2" strokeLinecap="round" />

                <g className="cat__eyes">
                  <circle cx="54.5" cy="26" r="2.7" fill="#10543C" />
                  <circle cx="64" cy="26" r="2.7" fill="#10543C" />
                  <circle cx="55.3" cy="25.1" r="0.9" fill="#fff" />
                  <circle cx="64.8" cy="25.1" r="0.9" fill="#fff" />
                </g>
                <g className="cat__eyes-closed" fill="none" stroke="#10543C" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M52 27 q2.5 2.6 5 0" />
                  <path d="M61.5 27 q2.5 2.6 5 0" />
                </g>

                <path d="M57.8 30.5 h2.5 l-1.25 1.6 z" fill="#E58F8F" />
                <path d="M59.05 32 q-2 2.4 -4 1.2 M59.05 32 q2 2.4 4 1.2" fill="none" stroke="#7A4A1F" strokeWidth="1" strokeLinecap="round" />
                <path d="M66 30 l9 -2 M66 32.5 l9 1.5 M52 30 l-9 -2 M52 32.5 l-9 1.5" stroke="rgba(60,40,20,.45)" strokeWidth=".9" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`cat-toggle${enabled ? '' : ' is-off'}`}
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={enabled ? 'Hide the cat' : 'Bring back the cat'}
        title={enabled ? 'Hide the cat' : 'Bring back the cat'}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
          <ellipse cx="12" cy="16" rx="5.5" ry="4.5" />
          <circle cx="5.5" cy="10" r="2.3" />
          <circle cx="10" cy="6" r="2.3" />
          <circle cx="14.5" cy="6" r="2.3" />
          <circle cx="19" cy="10" r="2.3" />
        </svg>
      </button>
    </>
  )
}

export default Reveal
