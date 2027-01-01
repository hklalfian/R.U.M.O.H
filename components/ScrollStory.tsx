"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { buildStoryData, type StoryData } from "@/lib/story";

const INK = "#1d1b17";
const PAPER = "#f7f1e3";
const SURFACE = "#fffcf5";
const GREEN = "#1d4a38";
const BRASS_DARK = "#7a5a12";
const RED = "#b02a1e";
const SANS = "'Plus Jakarta Sans Variable', system-ui, -apple-system, sans-serif";

type ClipKey = "ext" | "door" | "corridor" | "room" | "aerial";

interface Beat {
  key: ClipKey;
  src: string;
  poster: string;
  from: number;
  to: number;
}

/* Scroll progress windows for each generated clip. Each clip scrubs 0 to 1 across its window. */
const BEATS: Beat[] = [
  { key: "ext", src: "/story/ext-01.mp4", poster: "/story/ext-01.jpg", from: 0, to: 0.09 },
  { key: "door", src: "/story/door.mp4", poster: "/story/door.jpg", from: 0.09, to: 0.18 },
  { key: "corridor", src: "/story/corridor.mp4", poster: "/story/corridor.jpg", from: 0.18, to: 0.29 },
  { key: "room", src: "/story/room.mp4", poster: "/story/room.jpg", from: 0.29, to: 0.4 },
  { key: "aerial", src: "/story/aerial.mp4", poster: "/story/aerial.jpg", from: 0.4, to: 0.52 },
];

const MAP_IN = 0.46;
const MAP_FULL = 0.56;
const DATA_IN = 0.77;
const CLOSE_IN = 0.94;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function seg(v: number, a: number, b: number): number {
  return clamp01((v - a) / (b - a));
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function archPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number): void {
  const l = cx - w / 2;
  const r = cx + w / 2;
  const top = cy - h / 2;
  const bottom = cy + h / 2;
  const shoulder = cy - h * 0.1;
  ctx.beginPath();
  ctx.moveTo(l, bottom);
  ctx.lineTo(l, shoulder);
  ctx.quadraticCurveTo(l, top, cx, top);
  ctx.quadraticCurveTo(r, top, r, shoulder);
  ctx.lineTo(r, bottom);
  ctx.closePath();
}

function drawMap(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number, data: StoryData): void {
  ctx.fillStyle = PAPER;
  ctx.fillRect(-w, -h, w * 3, h * 3);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.2, w * 0.5, h * 0.5, w * 0.8);
  vig.addColorStop(0, "rgba(255,252,245,0.55)");
  vig.addColorStop(1, "rgba(222,212,191,0.5)");
  ctx.fillStyle = vig;
  ctx.fillRect(-w, -h, w * 3, h * 3);

  const s = Math.min(w / 13, h / 8.4);
  const u = ease(seg(sp, 0.42, 0.78));
  const center = {
    x: lerp(data.campus.reuleut.x, data.campus.bukitindah.x, u),
    y: lerp(data.campus.reuleut.y, data.campus.bukitindah.y, u),
  };
  const screenX = (wx: number) => w / 2 + (wx - center.x) * s;
  const screenY = (wy: number) => h / 2 - (wy - center.y) * s;

  // Strait of Malacca: north-east of the campus line, drawn in world coordinates so it pans with the map.
  ctx.save();
  ctx.beginPath();
  const coast: [number, number][] = [
    [-10, 8.8],
    [-4, 6.2],
    [0, 4.6],
    [4, 2.6],
    [8, 0.6],
    [14, -2.2],
  ];
  ctx.moveTo(screenX(coast[0][0]), screenY(coast[0][1]));
  for (let i = 1; i < coast.length; i += 1) {
    const [px, py] = coast[i - 1];
    const [cx, cy] = coast[i];
    ctx.quadraticCurveTo(screenX((px + cx) / 2), screenY((py + cy) / 2 + 0.35), screenX(cx), screenY(cy));
  }
  ctx.lineTo(screenX(14), screenY(14));
  ctx.lineTo(screenX(-10), screenY(14));
  ctx.closePath();
  ctx.fillStyle = "#d5e4de";
  ctx.fill();
  ctx.strokeStyle = "rgba(29,74,56,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  for (const [key, label, count] of [
    ["reuleut", "Kampus Unimal Reuleut", data.reuleutCount],
    ["bukitindah", "Kampus Unimal Bukit Indah", data.bukitindahCount],
  ] as const) {
    const c = data.campus[key];
    const cx = screenX(c.x);
    const cy = screenY(c.y);
    const open = ease(seg(sp, 0.46 + (key === "bukitindah" ? 0.03 : 0), 0.53 + (key === "bukitindah" ? 0.03 : 0)));
    if (open <= 0) continue;
    const r = data.radiusKm * s * open;
    ctx.globalAlpha = open;
    ctx.strokeStyle = "rgba(122,90,18,0.55)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SURFACE;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `700 ${w < 620 ? 13 : 15}px ${SANS}`;
    ctx.fillText(label, cx, cy + 16);
    ctx.fillStyle = BRASS_DARK;
    ctx.font = `600 ${w < 620 ? 11 : 12}px ${SANS}`;
    ctx.fillText(`${count} listing`, cx, cy + 34);
    ctx.globalAlpha = 1;
  }

  data.points.forEach((pt) => {
    const order = (pt.x + 5) / 11.5;
    const k = ease(seg(sp, 0.47 + order * 0.045, 0.5 + order * 0.045));
    if (k <= 0) return;
    const px = screenX(pt.x);
    const py = screenY(pt.y);
    if (px < -20 || px > w + 20 || py < -20 || py > h + 20) return;
    ctx.globalAlpha = k;
    ctx.fillStyle = pt.side === "reuleut" ? GREEN : pt.side === "bukitindah" ? BRASS_DARK : "#8f8167";
    ctx.beginPath();
    ctx.arc(px, py, 4.4 * (0.6 + 0.4 * k), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SURFACE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  const dim = seg(sp, 0.72, 0.78);
  if (dim > 0) {
    ctx.fillStyle = `rgba(247,241,227,${0.86 * dim})`;
    ctx.fillRect(-w, -h, w * 3, h * 3);
  }
}

function drawCurtain(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number): void {
  const close = ease(seg(sp, CLOSE_IN, 0.997));
  if (close <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w, -h, w * 3, h * 3);
  if (close < 0.995) {
    const holeW = w * (1 - close);
    const holeH = h * (1 - close);
    const cx = w / 2;
    const cy = h * 0.5;
    const l = cx - holeW / 2;
    const r = cx + holeW / 2;
    const top = cy - holeH / 2;
    const bottom = cy + holeH / 2;
    ctx.moveTo(l, bottom);
    ctx.lineTo(l, cy - holeH * 0.1);
    ctx.quadraticCurveTo(l, top, cx, top);
    ctx.quadraticCurveTo(r, top, r, cy - holeH * 0.1);
    ctx.lineTo(r, bottom);
    ctx.closePath();
  }
  ctx.fillStyle = PAPER;
  ctx.fill("evenodd");
  ctx.restore();
}

/* The video world sits under HTML text; the canvas only draws the map beat and the closing curtain. */
function drawStory(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number, data: StoryData): void {
  if (sp < MAP_IN) return;
  drawMap(ctx, w, h, sp, data);
  if (sp < MAP_FULL) {
    const open = ease(seg(sp, MAP_IN, MAP_FULL));
    // Paper outside an arch that grows to fill the screen, so the map opens through a pinto aceh.
    // archPath starts its own path, so the screen rect is added after it for the evenodd clip.
    ctx.save();
    archPath(ctx, w / 2, h * 0.5, w * (0.25 + open * 1.7), h * (0.3 + open * 1.8));
    ctx.rect(-w, -h, w * 3, h * 3);
    ctx.clip("evenodd");
    ctx.fillStyle = PAPER;
    ctx.fillRect(-w, -h, w * 3, h * 3);
    ctx.restore();
    return;
  }
  drawCurtain(ctx, w, h, sp);
}

export function ScrollStory() {
  const { state } = useStore();
  const data = useMemo(() => buildStoryData(state.properties), [state.properties]);
  const dataRef = useRef(data);
  dataRef.current = data;

  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRefs = useRef<Record<ClipKey, HTMLVideoElement | null>>({ ext: null, door: null, corridor: null, room: null, aerial: null });
  const heroRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const heroScrimRef = useRef<HTMLDivElement>(null);
  const beatScrimRef = useRef<HTMLDivElement>(null);
  const interiorRef = useRef<HTMLDivElement>(null);
  const corridorRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const dataHeadRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const featRef = useRef<HTMLUListElement>(null);

  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const videos = BEATS.map((beat) => ({ beat, el: videoRefs.current[beat.key] }));

    let raf = 0;
    let sp = -1;
    let sx = 0;
    let sy = 0;
    let last = performance.now();
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.round(stage.clientWidth * dpr));
      const bh = Math.max(1, Math.round(stage.clientHeight * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    };
    resize();
    window.addEventListener("resize", resize);
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const pointer = { x: 0, y: 0 };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const showAway = (el: HTMLElement | null, away: boolean) => {
      if (el) el.style.visibility = away ? "hidden" : "visible";
    };

    const syncVideos = (p: number) => {
      for (const { beat, el } of videos) {
        if (!el) continue;
        const active = p >= beat.from && p < beat.to;
        el.style.visibility = active ? "visible" : "hidden";
        if (!active) continue;
        if (el.readyState < 1) continue;
        const span = el.duration - 0.08;
        if (!(span > 0)) continue;
        const target = clamp01((p - beat.from) / (beat.to - beat.from)) * span;
        if (Math.abs(el.currentTime - target) > 0.04) el.currentTime = target;
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        last = now;
        return;
      }
      const dt = Math.min(64, now - last);
      last = now;

      const rect = track.getBoundingClientRect();
      const span = Math.max(1, track.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / span);
      if (reduced) {
        sp = p;
        if (countRef.current) countRef.current.textContent = String(dataRef.current.units);
        return;
      }
      if (sp < 0) sp = p;
      sp += (p - sp) * (1 - Math.exp(-dt / 130));
      if (Math.abs(p - sp) < 0.0003) sp = p;

      sx += (pointer.x - sx) * 0.06;
      sy += (pointer.y - sy) * 0.06;

      syncVideos(sp);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      if (sp >= MAP_IN) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.translate(sx * 8 * dpr, sy * 6 * dpr);
        drawStory(ctx, stage.clientWidth, stage.clientHeight, sp, dataRef.current);
        ctx.restore();
      }

      if (heroRef.current) {
        const h = ease(seg(sp, 0.02, 0.09));
        heroRef.current.style.transform = `translate3d(${-sx * 12}px, ${-h * 80 - sy * 6}px, 0) scale(${1 + h * 0.05})`;
        heroRef.current.style.opacity = String(1 - h);
        heroRef.current.style.filter = h > 0.01 ? `blur(${h * 12}px)` : "none";
        showAway(heroRef.current, h >= 1);
      }
      if (hintRef.current) {
        const o = 1 - seg(sp, 0.015, 0.05);
        hintRef.current.style.opacity = String(o);
        showAway(hintRef.current, o <= 0.001);
      }
      if (heroScrimRef.current) {
        const o = 1 - ease(seg(sp, 0.03, 0.1));
        heroScrimRef.current.style.opacity = String(o);
        showAway(heroScrimRef.current, o <= 0.001);
      }
      if (beatScrimRef.current) {
        const o = seg(sp, 0.08, 0.12) * (1 - seg(sp, 0.4, 0.46));
        beatScrimRef.current.style.opacity = String(o);
        showAway(beatScrimRef.current, o <= 0.001);
      }
      if (interiorRef.current) {
        const inK = ease(seg(sp, 0.1, 0.15));
        const outK = ease(seg(sp, 0.15, 0.19));
        const o = inK * (1 - outK);
        interiorRef.current.style.opacity = String(o);
        interiorRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(interiorRef.current, o <= 0.001);
      }
      if (corridorRef.current) {
        const inK = ease(seg(sp, 0.19, 0.23));
        const outK = ease(seg(sp, 0.26, 0.3));
        const o = inK * (1 - outK);
        corridorRef.current.style.opacity = String(o);
        corridorRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(corridorRef.current, o <= 0.001);
      }
      if (roomRef.current) {
        const inK = ease(seg(sp, 0.3, 0.34));
        const outK = ease(seg(sp, 0.37, 0.41));
        const o = inK * (1 - outK);
        roomRef.current.style.opacity = String(o);
        roomRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(roomRef.current, o <= 0.001);
      }
      if (mapRef.current) {
        const inK = ease(seg(sp, 0.55, 0.6));
        const outK = ease(seg(sp, 0.72, 0.76));
        const o = inK * (1 - outK);
        mapRef.current.style.opacity = String(o);
        mapRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(mapRef.current, o <= 0.001);
      }
      if (dataHeadRef.current) {
        const inK = ease(seg(sp, DATA_IN, 0.82));
        const outK = ease(seg(sp, 0.9, 0.935));
        const o = inK * (1 - outK);
        dataHeadRef.current.style.opacity = String(o);
        dataHeadRef.current.style.transform = `translate3d(0, ${(1 - inK) * 30 - outK * 20}px, 0)`;
        showAway(dataHeadRef.current, o <= 0.001);
      }
      if (cardRef.current) {
        const cIn = ease(seg(sp, 0.79, 0.88));
        const cOut = ease(seg(sp, 0.9, 0.935));
        const o = cIn * (1 - cOut);
        cardRef.current.style.opacity = String(o);
        cardRef.current.style.transform = `translate3d(${sx * -14}px, ${(1 - cIn) * 60 - cOut * 20 + sy * -10}px, 0) rotateY(${sx * 8}deg) rotateX(${-sy * 8}deg)`;
        showAway(cardRef.current, o <= 0.001);
      }
      if (countRef.current) {
        countRef.current.textContent = String(Math.round(dataRef.current.units * seg(sp, 0.8, 0.92)));
      }
      if (featRef.current) {
        const rows = featRef.current.children;
        const outK = ease(seg(sp, 0.9, 0.935));
        featRef.current.style.opacity = String(1 - outK);
        for (let i = 0; i < rows.length; i += 1) {
          const el = rows[i] as HTMLElement;
          const k = ease(seg(sp, 0.81 + i * 0.013, 0.87 + i * 0.013));
          el.style.opacity = String(k);
          el.style.transform = `translateX(${(1 - k) * 40}px)`;
        }
        showAway(featRef.current, sp < 0.8 || outK >= 1);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible = entry.isIntersecting;
      },
      { rootMargin: "30% 0px 30% 0px" },
    );
    io.observe(track);

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      io.disconnect();
    };
  }, [reduced]);

  const features = [
    ["01", "Peta unit per lantai dan nomor kamar"],
    ["02", "Status dihitung dari catatan pemilik"],
    ["03", "Tanggal kosong berikutnya untuk tiap kamar"],
    ["04", "Nama pemilik terlihat, nama penghuni tidak"],
    ["05", "Data publik ditandai belum dikonfirmasi"],
  ];

  return (
    <section ref={trackRef} className="st-track" aria-labelledby="st-judul">
      <div ref={stageRef} className="st-stage">
        {BEATS.map((beat) => (
          <video
            key={beat.key}
            ref={(el) => {
              videoRefs.current[beat.key] = el;
            }}
            className="st-video"
            src={beat.src}
            poster={beat.poster}
            muted
            playsInline
            preload="auto"
            tabIndex={-1}
            aria-hidden="true"
          />
        ))}

        <canvas ref={canvasRef} className="st-canvas" aria-hidden="true" />

        <div ref={heroScrimRef} className="st-scrim st-scrim-hero" aria-hidden="true" />
        <div ref={beatScrimRef} className="st-scrim st-scrim-beat" aria-hidden="true" />

        <div ref={heroRef} className="st-layer st-hero">
          <h1 id="st-judul" className="st-h1">
            Kamar mana yang kosong, kelihatan sampai nomor kamar
          </h1>
          <p className="st-sub">Peta unit kos, rumah sewa, dan penginapan di sekitar Kampus Unimal.</p>
          <p className="st-credit">Visual: ilustrasi AI</p>
          <div className="st-hero-actions">
            <Link href="/cari" className="btn btn-primary no-underline">
              Cari kamar
            </Link>
            <Link href="#jelajah" className="btn btn-outline no-underline">
              Lihat ringkasan data
            </Link>
          </div>
        </div>

        <div ref={hintRef} className="st-hint" aria-hidden="true">
          <span className="st-hint-ring">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
          <span>Gulir</span>
        </div>

        <div ref={interiorRef} className="st-layer st-interior">
          <h2 className="st-h2">Masuk ke pinto aceh</h2>
          <p className="st-label">Ilustrasi AI, bukan foto rumah sebenarnya.</p>
        </div>

        <div ref={corridorRef} className="st-layer st-interior">
          <h2 className="st-h2">Satu lorong, banyak pintu</h2>
          <p className="st-label">Tiap pintu punya nomor kamar dan statusnya sendiri. Ilustrasi AI, bukan foto listing.</p>
        </div>

        <div ref={roomRef} className="st-layer st-interior">
          <h2 className="st-h2">Tiap kamar punya nomor. Tiap nomor punya status</h2>
          <p className="st-label">Kosong, terisi, dipesan, atau belum dicek. Ilustrasi AI, bukan foto kamar sebenarnya.</p>
        </div>

        <div ref={mapRef} className="st-layer st-map">
          <h2 className="st-h2">Dua kampus, dua kantong hunian</h2>
          <p className="st-label">
            Reuleut {data.reuleutCount} listing · Bukit Indah {data.bukitindahCount} listing · {data.unlocated} listing belum ada koordinat. Peta skematik dari
            koordinat publik, bukan skala jalan.
          </p>
        </div>

        <div ref={dataHeadRef} className="st-layer st-data-head">
          <h2 className="st-h2">Yang tampil, dan yang tidak</h2>
        </div>

        <div ref={cardRef} className="st-layer st-card">
          <p className="st-card-title">Unit tercatat</p>
          <p className="st-card-note">Neon, data publik 31 Des 2026</p>
          <p className="st-card-num">
            <span ref={countRef}>{reduced ? data.units : 0}</span>
            <span className="st-card-unit">unit</span>
          </p>
          <dl className="st-card-grid">
            <div>
              <dt>Listing</dt>
              <dd>{data.total}</dd>
            </div>
            <div>
              <dt>Gampong</dt>
              <dd>{data.gampong}</dd>
            </div>
            <div>
              <dt>Kos</dt>
              <dd>{data.kos}</dd>
            </div>
            <div>
              <dt>Berharga</dt>
              <dd>{data.priced}</dd>
            </div>
          </dl>
        </div>

        <ul ref={featRef} className="st-layer st-feats">
          {features.map(([n, label]) => (
            <li key={n}>
              <span>{n}</span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
