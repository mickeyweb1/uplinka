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

export default Reveal
