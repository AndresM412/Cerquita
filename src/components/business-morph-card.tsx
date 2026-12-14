import * as React from 'react'
import { Link } from 'react-router-dom'
import './business-morph-card.css'

/**
 * Tarjeta con dos caras para los negocios destacados de la landing.
 *
 * En reposo es una foto a sangre completa: nombre arriba a la izquierda,
 * botón flotante arriba a la derecha y la categoría al pie. Al pasar el mouse
 * (o al enfocarla con el teclado, o al tocarla en el celular) la misma tarjeta
 * se vuelve clara: la foto se encoge en un marco redondeado, el nombre baja y
 * crece, el botón cae abajo a la derecha, la categoría se reacomoda a su lado
 * y la descripción aparece al final.
 *
 * Las dos caras se maquetan de verdad (ocultas) y se miden: cada capa visible
 * se anima entre sus dos cajas con un mismo resorte. Nada se agranda con
 * transform, así que píxeles y letras se mantienen nítidos. Cada texto lleva
 * dos tintas con la misma geometría, clara y oscura, recortadas en el borde
 * inferior del marco, para que nunca pierda contraste a medio vuelo.
 */

export type BusinessMorphCardProps = {
  name: string
  category: string
  description: string
  image: string
  imageAlt?: string
  href: string
  ctaLabel?: string
  className?: string
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Progreso de x dentro de [a, b], suavizado en los extremos. */
function seg(x: number, a: number, b: number) {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Un paso exacto de un resorte críticamente amortiguado: sin rebote y reversible. */
function springStep(x: number, v: number, target: number, omega: number, dt: number) {
  const d = x - target
  const c = v + omega * d
  const e = Math.exp(-omega * dt)
  return [target + (d + c * dt) * e, (c - omega * (d + c * dt)) * e] as const
}
/** Curva adelantada: llega a su fin antes que p (potencia 2 o 3). */
const lead = (p: number, k: number) => 1 - Math.pow(1 - clamp01(p), k)
/** Recortes para un texto (y, alto) partido en el borde del marco: [tinta clara, tinta oscura]. */
function inkCut(y: number, h: number, frameBottom: number) {
  const cut = Math.min(Math.max(frameBottom - y, 0), h)
  return [h - cut, cut] as const
}

type Box = { x: number; y: number; w: number; h: number }
type Geo = {
  frame: [Box, Box]
  title: [Box, Box]
  btn: [Box, Box]
  stat: [Box, Box]
  synopsis: Box
}

// Debe coincidir con el border-radius de .bmc-card.
const R_OUT = 24
const INSET = 7
const R_IN = R_OUT - INSET
const OMEGA = 6
// Los nombres de negocio son más largos que un título de libro, así que la
// letra crece poco para que quepan en la columna de 4 tarjetas.
const TITLE_REST = 20
const TITLE_OPEN = 23

type Live = {
  frame: HTMLDivElement | null
  scrim: HTMLDivElement | null
  title: HTMLDivElement | null
  btn: HTMLAnchorElement | null
  btnShadow: HTMLDivElement | null
  glass: HTMLSpanElement | null
  solid: HTMLSpanElement | null
  labelL: HTMLSpanElement | null
  labelD: HTMLSpanElement | null
  syn: HTMLParagraphElement | null
  stat: HTMLDivElement | null
}

export function BusinessMorphCard({
  name,
  category,
  description,
  image,
  imageAlt = '',
  href,
  ctaLabel = 'Ver perfil',
  className,
}: BusinessMorphCardProps) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const ghostA = React.useRef<HTMLDivElement>(null)
  const ghostB = React.useRef<HTMLDivElement>(null)
  const live = React.useRef<Live>({
    frame: null, scrim: null, title: null, btn: null, btnShadow: null,
    glass: null, solid: null, labelL: null, labelD: null, syn: null, stat: null,
  })
  const geo = React.useRef<Geo | null>(null)
  const anim = React.useRef({ m: 0, mv: 0, raf: 0, last: 0, reduced: false })
  const target = React.useRef(0)

  const [hovered, setHovered] = React.useState(false)
  const [focusOpen, setFocusOpen] = React.useState(false)
  const [tapped, setTapped] = React.useState(false)
  const isOpen = hovered || focusOpen || tapped

  // ---- dibuja un cuadro con los valores actuales del resorte ---------------
  const draw = React.useCallback(() => {
    const g = geo.current
    const L = live.current
    const card = cardRef.current
    if (!g || !card) return
    // El resorte se suaviza, para que ambos extremos aterricen sin cola larga.
    // El marco se adelanta un poco, el texto más y el botón todavía más, para
    // que todo salga del borde del marco antes de que lleguen la descripción
    // y los controles.
    const m = seg(anim.current.m, 0, 1)
    const mf = lead(m, 1.5)
    const mt = lead(m, 2.4)
    const mb = lead(m, 3)
    const at = (p: [Box, Box], k: number): Box => ({
      x: lerp(p[0].x, p[1].x, k), y: lerp(p[0].y, p[1].y, k),
      w: lerp(p[0].w, p[1].w, k), h: lerp(p[0].h, p[1].h, k),
    })
    const place = (el: HTMLElement, b: Box) => {
      el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`
    }
    const ink = (el: HTMLElement, b: Box, frameBottom: number) => {
      const c = inkCut(b.y, b.h, frameBottom)
      const light = el.children[0] as HTMLElement
      const dark = el.children[1] as HTMLElement
      if (light) light.style.clipPath = `inset(0 -40px ${c[0]}px -40px)`
      if (dark) dark.style.clipPath = `inset(${c[1]}px -40px 0 -40px)`
    }

    const f = at(g.frame, mf)
    const frameBottom = f.y + f.h
    if (L.frame) {
      place(L.frame, f)
      L.frame.style.width = `${f.w}px`
      L.frame.style.height = `${f.h}px`
      L.frame.style.borderRadius = `${lerp(R_OUT + 1, R_IN, mf)}px`
    }
    if (L.scrim) L.scrim.style.opacity = String(1 - seg(m, 0, 0.5))

    const t = at(g.title, mt)
    if (L.title) {
      place(L.title, t)
      L.title.style.width = `${t.w + 1}px`
      L.title.style.fontSize = `${lerp(TITLE_REST, TITLE_OPEN, mt)}px`
      ink(L.title, t, frameBottom)
    }

    const b = at(g.btn, mb)
    const cut = inkCut(b.y, b.h, frameBottom)
    if (L.btn) {
      place(L.btn, b)
      L.btn.style.width = `${b.w}px`
      L.btn.style.height = `${b.h}px`
    }
    if (L.btnShadow) {
      place(L.btnShadow, b)
      L.btnShadow.style.width = `${b.w}px`
      L.btnShadow.style.height = `${b.h}px`
      L.btnShadow.style.opacity = String(cut[1] / Math.max(b.h, 1))
    }
    const top = `inset(0 0 ${cut[0]}px 0)`
    const bottom = `inset(${cut[1]}px 0 0 0)`
    if (L.glass) L.glass.style.clipPath = top
    if (L.labelL) L.labelL.style.clipPath = top
    if (L.solid) L.solid.style.clipPath = bottom
    if (L.labelD) L.labelD.style.clipPath = bottom

    // Una sola estadística (la categoría), así que se mueve con el resorte
    // completo y no necesita fundirse como las que solo viven en la cara oscura.
    if (L.stat) {
      const r = at(g.stat, m)
      place(L.stat, r)
      ink(L.stat, r, frameBottom)
    }

    const syn = seg(m, 0.84, 1)
    if (L.syn) {
      L.syn.style.transform = `translate3d(${g.synopsis.x}px,${g.synopsis.y + (1 - syn) * 8}px,0)`
      L.syn.style.width = `${g.synopsis.w}px`
      L.syn.style.opacity = String(syn)
    }
  }, [])

  // ---- mide las dos caras ocultas ------------------------------------------
  const measure = React.useCallback(() => {
    const card = cardRef.current
    const A = ghostA.current
    const B = ghostB.current
    if (!card || !A || !B) return
    const cr = card.getBoundingClientRect()
    const r = (el: Element | null): Box => {
      if (!el) return { x: 0, y: 0, w: 0, h: 0 }
      const q = el.getBoundingClientRect()
      return { x: q.left - cr.left, y: q.top - cr.top, w: q.width, h: q.height }
    }
    const q = (root: HTMLElement, sel: string) => root.querySelector(sel)
    geo.current = {
      // En reposo el marco sobresale 1px para que no se vea el borde de la tarjeta.
      frame: [{ x: -1, y: -1, w: cr.width + 2, h: cr.height + 2 }, r(q(B, '.bmc-gframe'))],
      title: [r(q(A, '.bmc-t')), r(q(B, '.bmc-t'))],
      btn: [r(q(A, '.bmc-gbtn')), r(q(B, '.bmc-gbtn'))],
      stat: [r(q(A, '.bmc-gs')), r(q(B, '.bmc-gs'))],
      synopsis: r(q(B, '.bmc-syn')),
    }
    draw()
  }, [draw])

  // ---- bucle del resorte ----------------------------------------------------
  const kick = React.useCallback(() => {
    const st = anim.current
    if (st.raf) return
    st.last = 0
    const step = (now: number) => {
      const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 1 / 60
      st.last = now
      if (st.reduced) {
        st.m = target.current
        st.mv = 0
      } else {
        const mm = springStep(st.m, st.mv, target.current, OMEGA, dt)
        st.m = mm[0]
        st.mv = mm[1]
      }
      const settled = Math.abs(st.m - target.current) < 5e-4 && Math.abs(st.mv) < 5e-3
      if (settled) {
        st.m = target.current
        st.mv = 0
      }
      draw()
      st.raf = settled ? 0 : requestAnimationFrame(step)
    }
    st.raf = requestAnimationFrame(step)
  }, [draw])

  React.useEffect(() => {
    target.current = isOpen ? 1 : 0
    kick()
  }, [isOpen, kick])

  React.useLayoutEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMq = () => { anim.current.reduced = mq.matches }
    onMq()
    mq.addEventListener('change', onMq)
    measure()
    // Vuelve a medir si cambian el tamaño de la tarjeta o las cajas ocultas
    // (un resize o la llegada de la tipografía).
    const ro = new ResizeObserver(() => measure())
    if (cardRef.current) ro.observe(cardRef.current)
    for (const ghost of [ghostA.current, ghostB.current]) {
      if (!ghost) continue
      ghost.querySelectorAll('.bmc-t,.bmc-gbtn,.bmc-gs,.bmc-syn,.bmc-gframe').forEach((el) => ro.observe(el))
    }
    let alive = true
    const onFonts = () => { if (alive) measure() }
    if (document.fonts?.ready) document.fonts.ready.then(onFonts)
    document.fonts?.addEventListener('loadingdone', onFonts)
    const st = anim.current
    return () => {
      alive = false
      ro.disconnect()
      document.fonts?.removeEventListener('loadingdone', onFonts)
      mq.removeEventListener('change', onMq)
      if (st.raf) cancelAnimationFrame(st.raf)
      st.raf = 0
    }
  }, [measure])

  // Un toque fuera cierra una tarjeta abierta con toque.
  React.useEffect(() => {
    if (!tapped) return
    const onDown = (e: PointerEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) setTapped(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [tapped])

  const L = live.current

  return (
    <div
      ref={cardRef}
      className={className ? `bmc-card ${className}` : 'bmc-card'}
      tabIndex={0}
      role="group"
      aria-roledescription="tarjeta de negocio"
      aria-label={`${name}, ${category}`}
      data-open={isOpen ? 'true' : 'false'}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(true) }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHovered(false) }}
      onPointerUp={(e) => {
        if (e.pointerType === 'mouse') return
        if ((e.target as Element).closest('a,button')) return
        setTapped((v) => !v)
      }}
      onFocus={(e) => {
        let visible = false
        try { visible = (e.target as Element).matches(':focus-visible') } catch { visible = true }
        if (visible) setFocusOpen(true)
      }}
      onBlur={(e) => {
        if (!cardRef.current || !cardRef.current.contains(e.relatedTarget as Node)) setFocusOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { setFocusOpen(false); setTapped(false) }
      }}
    >
      {/* Caras ocultas: maquetadas de verdad, nunca visibles, solo para medir. */}
      <div ref={ghostA} className="bmc-ghost bmc-ghost-a" aria-hidden="true">
        <span className="bmc-t" style={{ fontSize: TITLE_REST }}>{name}</span>
        <div className="bmc-foot">
          <div className="bmc-gstats">
            <div className="bmc-gstat"><span className="bmc-gs">{statBlock(category)}</span></div>
          </div>
          <span className="bmc-gbtn">{ctaLabel}</span>
        </div>
      </div>
      <div ref={ghostB} className="bmc-ghost bmc-ghost-b" aria-hidden="true">
        <div className="bmc-gframe" />
        <div className="bmc-body">
          <span className="bmc-t" style={{ fontSize: TITLE_OPEN }}>{name}</span>
          <p className="bmc-syn">{description}</p>
          <div className="bmc-foot">
            <div className="bmc-gstats">
              <div className="bmc-gstat"><span className="bmc-gs">{statBlock(category)}</span></div>
            </div>
            <span className="bmc-gbtn">{ctaLabel}</span>
          </div>
        </div>
      </div>

      {/* Capas visibles. */}
      <div className="bmc-frame" ref={(el) => { L.frame = el }}>
        <img
          className="bmc-photo"
          src={image}
          alt={imageAlt}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <div className="bmc-scrim" ref={(el) => { L.scrim = el }} />
      </div>

      <div className="bmc-live bmc-ink" ref={(el) => { L.title = el }} style={{ zIndex: 2 }}>
        <span className="bmc-inkl"><span className="bmc-t" style={{ fontSize: 'inherit' }}>{name}</span></span>
        <span className="bmc-inkd" aria-hidden="true"><span className="bmc-t" style={{ fontSize: 'inherit' }}>{name}</span></span>
      </div>
      <p className="bmc-live bmc-syn" ref={(el) => { L.syn = el }} style={{ margin: 0, opacity: 0, zIndex: 1 }}>{description}</p>
      <div className="bmc-live bmc-ink" ref={(el) => { L.stat = el }} style={{ zIndex: 2 }}>
        <span className="bmc-inkl">{statBlock(category)}</span>
        <span className="bmc-inkd" aria-hidden="true">{statBlock(category)}</span>
      </div>
      <div className="bmc-btnshadow" ref={(el) => { L.btnShadow = el }} aria-hidden="true" />
      <Link
        className="bmc-btn"
        ref={(el) => { L.btn = el }}
        to={href}
        aria-label={`${ctaLabel}: ${name}`}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <span className="bmc-glass" ref={(el) => { L.glass = el }} />
        <span className="bmc-solid" ref={(el) => { L.solid = el }} />
        <span className="bmc-bl bmc-bl-l" ref={(el) => { L.labelL = el }}>{ctaLabel}</span>
        <span className="bmc-bl bmc-bl-d" ref={(el) => { L.labelD = el }} aria-hidden="true">{ctaLabel}</span>
      </Link>
    </div>
  )
}

function statBlock(category: string) {
  return (
    <>
      <span className="bmc-sv">{category}</span>
      <span className="bmc-sl">Categoría</span>
    </>
  )
}
