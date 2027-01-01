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
   A small cat in a hoodie that follows the pointer / touch, teleports through
   portals, meows and talks when clicked, plus click sparkles and card glow.
========================= */

const CAT_W = 72
const CAT_H = 54
const CAT_LINES = [
  'Meow! Welcome to Uplinka!',
  'Psst. Have you checked the marketplace?',
  'Promote, work, grow. That is the whole plan.',
  'Create an account and I will stop asking.',
  'Nice click. Do it again.',
  'I am a very busy cat in a very stylish hoodie.',
  'Jobs, tasks, promotions. So many options.',
  'Follow me, or I follow you.',
]
const CAT_MODES = ['dark', 'white', 'off']

/* ---------- tiny sound engine (no audio files needed) ---------- */

let audioCtx = null
let noiseBuffer = null

function getAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) audioCtx = new Ctx()
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
  return audioCtx
}

function playMeow(ctx) {
  const t = ctx.currentTime
  const dur = 0.62
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(380, t)
  osc.frequency.exponentialRampToValueAtTime(880, t + 0.2)
  osc.frequency.exponentialRampToValueAtTime(470, t + dur)

  const vibrato = ctx.createOscillator()
  const vibratoGain = ctx.createGain()
  vibrato.frequency.value = 22
  vibratoGain.gain.value = 14
  vibrato.connect(vibratoGain)
  vibratoGain.connect(osc.frequency)

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 3.5
  filter.frequency.setValueAtTime(800, t)
  filter.frequency.exponentialRampToValueAtTime(2300, t + 0.22)
  filter.frequency.exponentialRampToValueAtTime(1000, t + dur)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.45, t + 0.07)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  osc.start(t)
  vibrato.start(t)
  osc.stop(t + dur + 0.05)
  vibrato.stop(t + dur + 0.05)
}

function playWhoosh(ctx, rising = true) {
  const t = ctx.currentTime
  const dur = 0.8

  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 2.2
  filter.frequency.setValueAtTime(rising ? 250 : 2600, t)
  filter.frequency.exponentialRampToValueAtTime(rising ? 2600 : 250, t + dur)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.32, t + 0.22)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  src.start(t)
  src.stop(t + dur)

  const blip = ctx.createOscillator()
  const blipGain = ctx.createGain()
  blip.type = 'sine'
  blip.frequency.setValueAtTime(rising ? 180 : 720, t)
  blip.frequency.exponentialRampToValueAtTime(rising ? 760 : 160, t + 0.5)
  blipGain.gain.setValueAtTime(0.0001, t)
  blipGain.gain.exponentialRampToValueAtTime(0.18, t + 0.1)
  blipGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
  blip.connect(blipGain)
  blipGain.connect(ctx.destination)
  blip.start(t)
  blip.stop(t + 0.6)
}

function speak(text) {
  if (!('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.pitch = 1.9
    utterance.rate = 1.08
    utterance.volume = 0.9
    const voices = window.speechSynthesis.getVoices()
    utterance.voice =
      voices.find((v) => /^en/i.test(v.lang) && /female|samantha|zira|google uk english female/i.test(v.name)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    window.speechSynthesis.speak(utterance)
  } catch {
    /* speech unavailable: the bubble still shows the text */
  }
}

/* ---------- DOM helpers ---------- */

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

const SPARK_COLOURS = ['#D69A55', '#F3D3A4', '#FFFFFF', '#3FA77C']

function burst(x, y, count = 8, reach = 30) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6
    const distance = reach + Math.random() * reach
    const el = spawn('spark', x, y, {
      '--dx': `${Math.cos(angle) * distance}px`,
      '--dy': `${Math.sin(angle) * distance}px`,
    })
    el.style.background = SPARK_COLOURS[i % SPARK_COLOURS.length]
  }
}

function readStored(key, fallback) {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function store(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage blocked */
  }
}

export function CatCompanion() {
  const rootRef = useRef(null)
  const leanRef = useRef(null)
  const bubbleRef = useRef(null)
  const apiRef = useRef(null)

  const [mode, setMode] = useState(() => {
    const saved = readStored('uplinka_cat', 'dark')
    return CAT_MODES.includes(saved) ? saved : 'dark'
  })
  const [sound, setSound] = useState(() => readStored('uplinka_cat_sound', 'on') !== 'off')

  const soundRef = useRef(sound)
  const wantedRef = useRef(mode !== 'off')

  useEffect(() => {
    soundRef.current = sound
    if (!sound && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [sound])

  function cycleMode() {
    setMode((current) => {
      const next = CAT_MODES[(CAT_MODES.indexOf(current) + 1) % CAT_MODES.length]
      store('uplinka_cat', next)
      return next
    })
  }

  function toggleSound() {
    setSound((current) => {
      store('uplinka_cat_sound', current ? 'off' : 'on')
      return !current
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
    const onDown = (event) => burst(event.clientX, event.clientY, 7, 26)
    window.addEventListener('pointerdown', onDown, { passive: true })
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])

  /* The cat */
  useEffect(() => {
    const root = rootRef.current
    const lean = leanRef.current
    const bubble = bubbleRef.current
    if (!root || !lean || !bubble) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers = new Set()
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
      return id
    }

    let wanted = wantedRef.current
    let phase = 'away' // away | busy | here
    let x = 24
    let y = window.innerHeight - CAT_H - 24
    let tx = x + CAT_W / 2
    let ty = y + CAT_H / 2
    let px = null
    let py = null
    let face = 1
    let state = 'sit'
    let lastMove = performance.now()
    let lastTime = lastMove
    let awayAt = 0
    let sleepSince = 0
    let nextAct = lastMove + 5000
    let lastTeleport = 0
    let lastTalk = 0
    let stepped = 0
    let dustSteps = 0
    let pawSide = 1
    let pawCount = 0
    let lineIndex = Math.floor(Math.random() * CAT_LINES.length)
    let frame = 0
    let bubbleTimer = 0
    let talkTimer = 0
    let greeted = false

    const sfx = (fn, ...args) => {
      if (!soundRef.current) return
      if (!navigator.userActivation?.hasBeenActive) return // browsers block audio before any interaction
      const ctx = getAudio()
      if (!ctx) return
      const run = () => {
        try {
          fn(ctx, ...args)
        } catch {
          /* audio unavailable */
        }
      }
      if (ctx.state === 'running') run()
      else ctx.resume().then(run).catch(() => {})
    }

    function clamp() {
      x = Math.max(0, Math.min(window.innerWidth - CAT_W, x))
      y = Math.max(40, Math.min(window.innerHeight - CAT_H, y)) // headroom: the cat stands tall
    }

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

    function portalAt(cx, cy, rising) {
      spawn('portal', cx, cy)
      burst(cx, cy, 10, 34)
      sfx(playWhoosh, rising)
    }

    function vanish(done) {
      phase = 'busy'
      const cx = x + CAT_W / 2
      const cy = y + CAT_H / 2
      portalAt(cx, cy, false)
      later(() => root.classList.add('is-vanish'), 300)
      later(() => {
        root.classList.remove('is-vanish')
        root.classList.add('is-away')
        phase = 'away'
        awayAt = performance.now()
        state = 'sit'
        done?.()
      }, 1150)
    }

    function arrive(cx, cy) {
      phase = 'busy'
      x = cx - CAT_W / 2
      y = cy - CAT_H / 2
      clamp()
      state = 'sit'
      root.classList.add('is-away')
      apply()
      portalAt(x + CAT_W / 2, y + CAT_H / 2, true)
      later(() => {
        root.classList.remove('is-away')
        root.classList.add('is-emerge')
      }, 380)
      later(() => {
        root.classList.remove('is-emerge')
        phase = 'here'
        lastMove = performance.now()
        tx = px ?? x + CAT_W / 2
        ty = py ?? y + CAT_H / 2
        if (!wanted) {
          vanish()
          return
        }
        if (!greeted) {
          greeted = true
          say('Hi! Click me, I talk.', 2600)
        } else {
          say("I'm back!", 1400)
        }
      }, 1250)
    }

    function callBack() {
      const side = px !== null && px > window.innerWidth / 2 ? -1 : 1
      if (px === null) arrive(60, window.innerHeight - 60)
      else arrive(px + side * 95, py)
    }

    function teleport(cx, cy) {
      vanish(() => arrive(cx, cy))
    }

    function talk() {
      const now = performance.now()
      if (now - lastTalk < 1200 || phase !== 'here') return
      lastTalk = now

      const line = CAT_LINES[lineIndex % CAT_LINES.length]
      lineIndex += 1
      const duration = 1000 + line.length * 75

      say(line, duration + 400)
      root.setAttribute('data-talk', '1')
      clearTimeout(talkTimer)
      talkTimer = setTimeout(() => root.removeAttribute('data-talk'), duration)

      lean.classList.remove('is-hop')
      void lean.offsetWidth // restart animation
      lean.classList.add('is-hop')
      burst(x + CAT_W / 2, y + CAT_H / 2, 12, 34)

      sfx(playMeow)
      if (soundRef.current) later(() => speak(line), 520)
    }

    function onCatClick(event) {
      event.stopPropagation()
      talk()
    }

    function setWanted(next) {
      if (next === wanted) return
      wanted = next
      if (reduceMotion) {
        root.classList.toggle('is-away', !next)
        return
      }
      if (!next && phase === 'here') {
        say('Bye!', 1200)
        later(() => vanish(), 450)
      } else if (next && phase === 'away') {
        callBack()
      }
    }

    function onMove(event) {
      px = event.clientX
      py = event.clientY
      tx = px
      ty = py
      lastMove = performance.now()
      if (phase === 'away' && wanted && lastMove - awayAt > 1200) callBack()
    }

    function onDown(event) {
      getAudio() // unlock audio inside a real user gesture
      if (event.target.closest?.('.cat')) return
      px = event.clientX
      py = event.clientY
      tx = px
      ty = py
      lastMove = performance.now()
      if (phase === 'away' && wanted && lastMove - awayAt > 1200) callBack()
    }

    function loop(now) {
      const dt = Math.min(48, now - lastTime) / 16.67
      lastTime = now

      if (phase === 'here') {
        const cx = x + CAT_W / 2
        const cy = y + CAT_H / 2
        const dx = tx - cx
        const dy = ty - cy
        const dist = Math.hypot(dx, dy)
        const stopAt = 78
        let teleported = false

        // eyes follow the pointer
        if (dist > 1) {
          root.style.setProperty('--ex', ((dx / dist) * 1.3 * face).toFixed(2))
          root.style.setProperty('--ey', ((dy / dist) * 1.1).toFixed(2))
        }

        if (dist > stopAt) {
          if (dist > 650 && now - lastTeleport > 5000 && now - lastMove < 1500) {
            lastTeleport = now
            teleported = true
            const side = tx > window.innerWidth / 2 ? -1 : 1
            teleport(tx + side * 95, ty)
          } else {
            const speed = Math.min(6.5, 1.3 + (dist - stopAt) * 0.045) * dt
            const vx = (dx / dist) * speed
            const vy = (dy / dist) * speed
            x += vx
            y += vy
            if (Math.abs(dx) > 6) face = dx > 0 ? 1 : -1
            state = 'walk'
            root.style.setProperty('--gait', speed / dt > 3.6 ? '.19s' : '.3s')
            nextAct = now + 4000

            stepped += speed
            dustSteps += speed
            if (stepped > 46 && pawCount < 24) {
              stepped = 0
              pawSide *= -1
              pawCount += 1
              const angle = (Math.atan2(vy, vx) * 180) / Math.PI + 90
              const paw = spawn('paw', cx - 5 + -vy * pawSide * 4, cy + 14 + vx * pawSide * 4, {
                '--rot': `${angle}deg`,
              })
              paw.addEventListener('animationend', () => { pawCount -= 1 }, { once: true })
            }
            if (speed / dt > 3.4 && dustSteps > 30) {
              dustSteps = 0
              spawn('dust', cx - face * 20, cy + 20)
            }
          }
        } else if (state === 'walk') {
          state = 'sit'
          nextAct = now + 3000
        }

        if (!teleported) {
          if (state === 'sleep' && now - lastMove < 800) state = 'sit'
          if (state === 'sit' && now - lastMove > 7000) state = 'sleep'

          // playful idle moves
          if (state === 'sit' && now > nextAct) {
            nextAct = now + 4500 + Math.random() * 5000
            const act = ['is-flip', 'is-hop', 'is-stretch'][Math.floor(Math.random() * 3)]
            lean.classList.add(act)
            if (act === 'is-flip') burst(cx, cy, 8, 28)
            later(() => lean.classList.remove(act), 1000)
          }

          // bored: falls asleep, then leaves through a portal
          if (state === 'sleep') {
            if (!sleepSince) sleepSince = now
            if (now - sleepSince > 9000 && wanted) {
              sleepSince = 0
              phase = 'busy'
              state = 'sit'
              say('Too quiet here. Bye!', 1500)
              later(() => vanish(), 700)
            }
          } else {
            sleepSince = 0
          }

          clamp()
          apply()
        }
      }

      frame = requestAnimationFrame(loop)
    }

    root.addEventListener('click', onCatClick)
    window.addEventListener('pointerdown', onDown, { passive: true })
    apiRef.current = { setWanted }

    if (reduceMotion) {
      // Calm version: the cat sits in the corner and only reacts to clicks.
      phase = 'here'
      if (wanted) root.classList.remove('is-away')
      apply()
      return () => {
        root.removeEventListener('click', onCatClick)
        window.removeEventListener('pointerdown', onDown)
        timers.forEach(clearTimeout)
        clearTimeout(bubbleTimer)
        clearTimeout(talkTimer)
        apiRef.current = null
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    frame = requestAnimationFrame(loop)
    if (wanted) later(() => arrive(x + CAT_W / 2, y + CAT_H / 2), 700)

    return () => {
      cancelAnimationFrame(frame)
      timers.forEach(clearTimeout)
      clearTimeout(bubbleTimer)
      clearTimeout(talkTimer)
      root.removeEventListener('click', onCatClick)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
      apiRef.current = null
    }
  }, [])

  useEffect(() => {
    apiRef.current?.setWanted(mode !== 'off')
  }, [mode])

  const modeLabel =
    mode === 'dark' ? 'Switch to the white cat' : mode === 'white' ? 'Send the cat away' : 'Call the cat back'

  return (
    <>
      <div
        ref={rootRef}
        className="cat is-away"
        data-skin={mode === 'white' ? 'white' : 'dark'}
        role="img"
        aria-label="A cat in a green hoodie. Click it to hear it talk."
      >
        <div ref={bubbleRef} className="cat__bubble" aria-hidden="true" />
        <span className="cat__zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>

        <div ref={leanRef} className="cat__lean">
          <div className="cat__pop">
            <div className="cat__flip">
              <svg className="cat__svg" viewBox="0 0 80 60" width={CAT_W} height={CAT_H} aria-hidden="true">

                <g className="cat__legs">
                  <g className="cat__leg cat__leg--b1">
                    <rect className="c-fur-dark" x="20" y="40" width="7" height="13" rx="3.5" />
                    <rect className="c-shoe" x="18.5" y="51" width="10" height="5" rx="2.5" />
                    <rect className="c-gold" x="19.5" y="54" width="8" height="1.2" rx=".6" />
                  </g>
                  <g className="cat__leg cat__leg--b2">
                    <rect className="c-fur" x="28" y="40" width="7" height="13" rx="3.5" />
                    <rect className="c-shoe" x="26.5" y="51" width="10" height="5" rx="2.5" />
                    <rect className="c-gold" x="27.5" y="54" width="8" height="1.2" rx=".6" />
                  </g>
                </g>

                <g className="cat__torso">
                <g className="cat__tail">
                  <path className="c-rim-stroke" d="M16 34 C3 34 1 16 12 11" strokeWidth="8.4" fill="none" strokeLinecap="round" />
                  <path className="c-fur-stroke" d="M16 34 C3 34 1 16 12 11" strokeWidth="6" fill="none" strokeLinecap="round" />
                  <circle className="c-light" cx="12" cy="11" r="3.3" />
                </g>

                  <g className="cat__legs">
                  <g className="cat__leg cat__leg--f1">
                    <rect className="c-fur-dark" x="47" y="40" width="7" height="13" rx="3.5" />
                    <rect className="c-hood-dark" x="46.4" y="45.5" width="8.2" height="4.2" rx="1.6" />
                    <rect className="c-shoe" x="45.5" y="51" width="10" height="5" rx="2.5" />
                    <rect className="c-gold" x="46.5" y="54" width="8" height="1.2" rx=".6" />
                  </g>
                  <g className="cat__leg cat__leg--f2">
                    <rect className="c-fur" x="55" y="40" width="7" height="13" rx="3.5" />
                    <rect className="c-hood" x="54.4" y="45.5" width="8.2" height="4.2" rx="1.6" />
                    <rect className="c-shoe" x="53.5" y="51" width="10" height="5" rx="2.5" />
                    <rect className="c-gold" x="54.5" y="54" width="8" height="1.2" rx=".6" />
                  </g>
                  </g>

                  <g className="cat__body">
                  <ellipse className="c-fur c-rim" cx="38" cy="36" rx="24" ry="13" />
                  <ellipse className="c-hood c-rim" cx="39" cy="37" rx="21" ry="12.5" />
                  <path className="c-hood-dark-stroke" d="M19.5 41 q19.5 11 39 0" fill="none" strokeWidth="3" strokeLinecap="round" />
                  <path className="c-hood-dark-stroke" d="M30 40 q9 4.2 18 0" fill="none" strokeWidth="1.2" strokeLinecap="round" />
                  <text className="c-gold cat__emblem" x="34" y="36.5" fontSize="9.5" fontWeight="800" textAnchor="middle">U</text>
                </g>

                <ellipse className="c-hood c-rim" cx="52" cy="31" rx="7.5" ry="11" />
                <g className="cat__strings">
                  <path className="c-gold-stroke" d="M55 36 q-1.6 5 .5 10 M50 37 q-1.6 5 0 9" fill="none" strokeWidth="1.2" strokeLinecap="round" />
                  <circle className="c-gold" cx="55.5" cy="46.4" r="1.4" />
                  <circle className="c-gold" cx="50" cy="46.2" r="1.4" />
                </g>

                <g className="cat__arm cat__arm--far">
                    <rect className="c-hood-dark c-rim" x="-3.8" y="-2" width="7.6" height="9" rx="3.4" />
                    <rect className="c-fur-dark" x="-2.9" y="5.5" width="5.8" height="7.5" rx="2.9" />
                  </g>
                  <g className="cat__arm cat__arm--near">
                    <rect className="c-hood c-rim" x="-3.8" y="-2" width="7.6" height="9" rx="3.4" />
                    <rect className="c-fur" x="-2.9" y="5.5" width="5.8" height="7.5" rx="2.9" />
                  </g>

                  <g className="cat__head">
                  <polygon className="c-fur c-rim" points="48,20 49,5 59,15" />
                  <g className="cat__ear">
                    <polygon className="c-fur c-rim" points="59,15 69,5 70,20" />
                  </g>
                  <polygon className="c-ear" points="51,17 51.5,9 56,14" />
                  <polygon className="c-ear" points="62,14 67,9 67.5,17" />
                  <circle className="c-fur c-rim" cx="59" cy="27" r="13" />
                  <path className="c-fur-dark-stroke" d="M55 15 v4 M59 14 v5 M63 15 v4" strokeWidth="2" strokeLinecap="round" />

                  <g className="cat__eyes">
                    <ellipse className="c-eye" cx="54.5" cy="26" rx="2.9" ry="3.2" />
                    <ellipse className="c-eye" cx="64" cy="26" rx="2.9" ry="3.2" />
                    <g className="cat__pupils">
                      <ellipse className="c-pupil" cx="54.5" cy="26" rx=".95" ry="2.5" />
                      <ellipse className="c-pupil" cx="64" cy="26" rx=".95" ry="2.5" />
                      <circle cx="55.4" cy="24.8" r=".8" fill="#fff" />
                      <circle cx="64.9" cy="24.8" r=".8" fill="#fff" />
                    </g>
                  </g>
                  <g className="cat__eyes-closed c-pupil-stroke" fill="none" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M52 27 q2.5 2.6 5 0" />
                    <path d="M61.5 27 q2.5 2.6 5 0" />
                  </g>

                  <path d="M57.8 30.5 h2.5 l-1.25 1.6 z" fill="#E58F8F" />
                  <path className="cat__mouth" d="M59.05 32 q-2 2.4 -4 1.2 M59.05 32 q2 2.4 4 1.2" fill="none" stroke="#7A4A1F" strokeWidth="1" strokeLinecap="round" />
                  <g className="cat__mouth-open">
                    <ellipse cx="59.05" cy="34.2" rx="2.4" ry="2.8" fill="#5A1F27" />
                    <ellipse cx="59.05" cy="35.6" rx="1.4" ry=".9" fill="#E58F8F" />
                  </g>
                  <path className="c-whisker" d="M66 30 l9 -2 M66 32.5 l9 1.5 M52 30 l-9 -2 M52 32.5 l-9 1.5" strokeWidth=".9" strokeLinecap="round" />
                </g>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="cat-controls">
        <button
          type="button"
          className="cat-toggle cat-toggle--sound"
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? 'Mute the cat' : 'Unmute the cat'}
          title={sound ? 'Mute the cat' : 'Unmute the cat'}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
            <path d="M3 9v6h4l5 4V5L7 9H3z" />
            {sound ? (
              <path d="M16 8.5a5 5 0 010 7M18.6 5.8a9 9 0 010 12.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        </button>

        <button
          type="button"
          className="cat-toggle"
          data-mode={mode}
          onClick={cycleMode}
          aria-label={modeLabel}
          title={modeLabel}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
            <ellipse cx="12" cy="16" rx="5.5" ry="4.5" />
            <circle cx="5.5" cy="10" r="2.3" />
            <circle cx="10" cy="6" r="2.3" />
            <circle cx="14.5" cy="6" r="2.3" />
            <circle cx="19" cy="10" r="2.3" />
          </svg>
        </button>
      </div>
    </>
  )
}

export default Reveal
