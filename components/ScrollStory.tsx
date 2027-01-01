"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { buildStoryData, type StoryData } from "@/lib/story";

const ROOM_STATUS = [
  { number: "101", status: "available", label: "Kosong" },
  { number: "102", status: "occupied", label: "Terisi" },
  { number: "103", status: "available", label: "Kosong" },
  { number: "104", status: "known", label: "Belum dicek" },
  { number: "105", status: "reserved", label: "Dipesan" },
  { number: "106", status: "soon", label: "Segera kosong" },
  { number: "201", status: "occupied", label: "Terisi" },
  { number: "202", status: "available", label: "Kosong" },
  { number: "203", status: "occupied", label: "Terisi" },
  { number: "204", status: "available", label: "Kosong" },
  { number: "205", status: "known", label: "Belum dicek" },
  { number: "206", status: "available", label: "Kosong" },
  { number: "301", status: "available", label: "Kosong" },
  { number: "302", status: "available", label: "Kosong" },
  { number: "303", status: "reserved", label: "Dipesan" },
  { number: "304", status: "occupied", label: "Terisi" },
  { number: "305", status: "available", label: "Kosong" },
  { number: "306", status: "known", label: "Belum dicek" },
] as const;

type RoomStatus = (typeof ROOM_STATUS)[number]["status"];

const STATUS_FILL: Record<RoomStatus, { bg: string; fg: string; line: string; dashed?: boolean }> = {
  available: { bg: "#e2f0e7", fg: "#17553a", line: "#2f7d5b" },
  soon: { bg: "#e3eef6", fg: "#1b4f75", line: "#2e6b99" },
  reserved: { bg: "#f7ecd3", fg: "#6e4a00", line: "#a87b1e" },
  occupied: { bg: "#f6e1de", fg: "#86221b", line: "#b03a30" },
  known: { bg: "#fffcf5", fg: "#5b5347", line: "#8f8167", dashed: true },
};

const INK = "#1d1b17";
const PAPER = "#f7f1e3";
const SURFACE = "#fffcf5";
const GREEN = "#1d4a38";
const GREEN_DARK = "#143528";
const BRASS = "#c9a44c";
const BRASS_DARK = "#7a5a12";
const RED = "#b02a1e";
const SANS = "'Plus Jakarta Sans Variable', system-ui, -apple-system, sans-serif";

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

/* Exterior: a rumah Aceh under a pale sky. The camera pushes through its arched door. */
function drawExterior(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number): { doorX: number; doorY: number; doorW: number; doorH: number } {
  const narrow = w < 900;
  const u = narrow ? w / 640 : Math.min(w / 1280, h / 760);
  const groundY = h * 0.8;
  const floorY = h * 0.66;
  const houseX = w * (narrow ? 0.56 : 0.8);
  const doorX = houseX;
  const doorY = floorY - 62 * u;
  const doorW = 70 * u;
  const doorH = 124 * u;
  // Straight side walls reach above the stage top once zoom >= 10*doorY/doorH,
  // so the arch clip covers every corner before the exterior hands over to the interior.
  const cover =
    Math.max(
      (2 * doorX) / doorW,
      (2 * (w - doorX)) / doorW,
      (10 * doorY) / doorH,
      (2 * (h - doorY)) / doorH,
    ) + 0.4;

  const zoom = 1 + (cover - 1) * ease(seg(sp, 0.05, 0.27));

  ctx.save();
  ctx.translate(doorX, doorY);
  ctx.scale(zoom, zoom);
  ctx.translate(-doorX, -doorY);

  const sky = ctx.createLinearGradient(0, -h, 0, groundY + 120 * u);
  sky.addColorStop(0, "#dfe8e0");
  sky.addColorStop(0.55, "#eef0e6");
  sky.addColorStop(1, PAPER);
  ctx.fillStyle = sky;
  ctx.fillRect(-w * 2, -h * 2, w * 5, h * 6);

  const sunX = houseX + w * 0.16;
  const sunR = Math.max(w, h) * 0.32;
  const sun = ctx.createRadialGradient(sunX, h * 0.2, 10, sunX, h * 0.2, sunR);
  sun.addColorStop(0, "rgba(255,214,140,0.55)");
  sun.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(-w * 2, -h * 2, w * 5, h * 5);

  // Far ridge.
  ctx.fillStyle = "#cddccf";
  ctx.beginPath();
  ctx.moveTo(-w, groundY);
  ctx.lineTo(-w, h * 0.63);
  ctx.bezierCurveTo(-w * 0.2, h * 0.56, w * 0.2, h * 0.68, w * 0.55, h * 0.6);
  ctx.bezierCurveTo(w * 0.8, h * 0.55, w * 1.3, h * 0.63, w * 2, h * 0.6);
  ctx.lineTo(w * 2, groundY);
  ctx.closePath();
  ctx.fill();

  // Near ridge.
  ctx.fillStyle = "#b4cab8";
  ctx.beginPath();
  ctx.moveTo(-w, groundY);
  ctx.lineTo(-w, h * 0.7);
  ctx.bezierCurveTo(w * 0.1, h * 0.64, w * 0.3, h * 0.73, w * 0.6, h * 0.7);
  ctx.bezierCurveTo(w * 0.95, h * 0.67, w * 1.4, h * 0.74, w * 2, h * 0.71);
  ctx.lineTo(w * 2, groundY);
  ctx.closePath();
  ctx.fill();

  // Mist bands drift with scroll position only.
  for (let i = 0; i < 3; i += 1) {
    const drift = Math.sin(sp * 26 + i * 1.7) * w * 0.04;
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.beginPath();
    ctx.ellipse(w * (0.28 + i * 0.24) + drift, h * (0.6 + i * 0.05), w * 0.18, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground.
  ctx.fillStyle = "#9db9a7";
  ctx.fillRect(-w, groundY, w * 3, h);
  ctx.strokeStyle = "rgba(29,74,56,0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w, groundY + 1);
  ctx.lineTo(w * 2, groundY + 1);
  ctx.stroke();

  // Stilts.
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 3 * u);
  ctx.fillStyle = GREEN_DARK;
  for (let i = -3; i <= 3; i += 1) {
    const x = houseX + i * 52 * u;
    ctx.fillRect(x - 5 * u, floorY, 10 * u, groundY - floorY);
    ctx.strokeRect(x - 5 * u, floorY, 10 * u, groundY - floorY);
  }

  // Body.
  const bodyTop = floorY - 122 * u;
  ctx.fillStyle = GREEN;
  ctx.beginPath();
  ctx.roundRect(houseX - 186 * u, bodyTop, 372 * u, 122 * u, 4 * u);
  ctx.fill();
  ctx.stroke();

  // Floor beam.
  ctx.fillStyle = BRASS;
  ctx.fillRect(houseX - 196 * u, floorY - 6 * u, 392 * u, 8 * u);
  ctx.strokeRect(houseX - 196 * u, floorY - 6 * u, 392 * u, 8 * u);

  // Horned roof.
  ctx.fillStyle = GREEN_DARK;
  ctx.beginPath();
  ctx.moveTo(houseX - 252 * u, bodyTop + 14 * u);
  ctx.quadraticCurveTo(houseX - 236 * u, bodyTop - 72 * u, houseX - 208 * u, bodyTop - 96 * u);
  ctx.quadraticCurveTo(houseX - 150 * u, bodyTop - 46 * u, houseX, bodyTop - 58 * u);
  ctx.quadraticCurveTo(houseX + 150 * u, bodyTop - 46 * u, houseX + 208 * u, bodyTop - 96 * u);
  ctx.quadraticCurveTo(houseX + 236 * u, bodyTop - 72 * u, houseX + 252 * u, bodyTop + 14 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = Math.max(1.2, 2.5 * u);
  ctx.beginPath();
  ctx.moveTo(houseX - 208 * u, bodyTop - 96 * u);
  ctx.quadraticCurveTo(houseX - 150 * u, bodyTop - 46 * u, houseX, bodyTop - 58 * u);
  ctx.quadraticCurveTo(houseX + 150 * u, bodyTop - 46 * u, houseX + 208 * u, bodyTop - 96 * u);
  ctx.stroke();

  // Windows.
  for (const sx of [-120, 120]) {
    ctx.fillStyle = "#e7bd64";
    ctx.beginPath();
    ctx.roundRect(houseX + sx * u - 22 * u, bodyTop + 26 * u, 44 * u, 50 * u, 3 * u);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.2, 2.5 * u);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(houseX + sx * u, bodyTop + 26 * u);
    ctx.lineTo(houseX + sx * u, bodyTop + 76 * u);
    ctx.moveTo(houseX + sx * u - 22 * u, bodyTop + 51 * u);
    ctx.lineTo(houseX + sx * u + 22 * u, bodyTop + 51 * u);
    ctx.stroke();
  }

  // Door arch with warm interior light.
  archPath(ctx, doorX, doorY, doorW, doorH);
  const doorGlow = ctx.createLinearGradient(0, doorY - doorH / 2, 0, doorY + doorH / 2);
  doorGlow.addColorStop(0, "#f6e3b8");
  doorGlow.addColorStop(1, BRASS);
  ctx.fillStyle = doorGlow;
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = Math.max(2, 4 * u);
  ctx.stroke();
  ctx.strokeStyle = "rgba(29,27,23,0.35)";
  ctx.lineWidth = Math.max(1, 1.5 * u);
  ctx.beginPath();
  ctx.moveTo(doorX - 17 * u, doorY - 30 * u);
  ctx.lineTo(doorX - 17 * u, doorY + 62 * u);
  ctx.moveTo(doorX + 17 * u, doorY - 30 * u);
  ctx.lineTo(doorX + 17 * u, doorY + 62 * u);
  ctx.stroke();

  ctx.restore();
  return { doorX, doorY, doorW: doorW * zoom, doorH: doorH * zoom };
}

/* Interior: a three-floor unit map with numbered rooms. Illustrative and labelled in HTML. */
function drawInterior(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#102c20");
  bg.addColorStop(1, GREEN_DARK);
  ctx.fillStyle = bg;
  ctx.fillRect(-w, -h, w * 3, h * 3);

  // Pinto-aceh arch rows drift with scroll.
  const tile = Math.max(64, Math.min(96, w / 12));
  const shift = (sp * 220) % tile;
  ctx.strokeStyle = "rgba(201,164,76,0.13)";
  ctx.lineWidth = 1.5;
  for (let row = -1; row < Math.ceil(h / tile) + 2; row += 1) {
    for (let col = -1; col < Math.ceil(w / tile) + 2; col += 1) {
      const x = col * tile + (row % 2 ? tile / 2 : 0) + 20;
      const y = row * tile + shift - 20;
      archPath(ctx, x, y, tile * 0.66, tile * 0.8);
      ctx.stroke();
    }
  }

  const narrow = w < 620;
  const cols = narrow ? 3 : 6;
  const gap = narrow ? 8 : 10;
  const padX = narrow ? 18 : Math.max(40, w * 0.045);
  const maxCell = narrow ? 150 : 118;
  const cellW = Math.min(maxCell, (w - padX * 2 - gap * (cols - 1)) / cols);
  const cellH = narrow ? 62 : 74;
  const rows = Math.ceil(ROOM_STATUS.length / cols);
  const gridW = cols * cellW + gap * (cols - 1);
  const startX = (w - gridW) / 2;
  const rowH = cellH + gap;
  const startY = h * 0.54 - (rows * rowH - gap) / 2;

  const zoom = lerp(1.16, 1, ease(seg(sp, 0.2, 0.42)));
  ctx.save();
  ctx.translate(w / 2, h * 0.54);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h * 0.54);

  ROOM_STATUS.forEach((room, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const k = ease(seg(sp, 0.28 + index * 0.004, 0.33 + index * 0.004));
    if (k <= 0) return;
    const x = startX + col * (cellW + gap);
    const y = startY + row * rowH;
    const style = STATUS_FILL[room.status];

    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(x + cellW / 2, y + cellH / 2);
    ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    ctx.translate(-cellW / 2, -cellH / 2);

    ctx.fillStyle = style.bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, cellW, cellH, 7);
    ctx.fill();
    ctx.strokeStyle = style.line;
    ctx.lineWidth = 2;
    ctx.setLineDash(style.dashed ? [6, 4] : []);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = style.fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${cellW < 100 ? 19 : 22}px ${SANS}`;
    ctx.fillText(room.number, cellW / 2, cellH * 0.4);
    ctx.font = `500 ${cellW < 100 ? 9.5 : 11}px ${SANS}`;
    ctx.fillText(room.label, cellW / 2, cellH * 0.72);
    ctx.restore();
  });

  if (!narrow) {
    const labelX = startX + gridW + 18;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = BRASS;
    ctx.font = `600 15px ${SANS}`;
    for (let row = 0; row < rows; row += 1) {
      const floor = 3 - row;
      const k = ease(seg(sp, 0.28 + row * 0.024, 0.34 + row * 0.024));
      if (k <= 0 || floor < 1) continue;
      ctx.globalAlpha = k;
      ctx.fillText(`Lantai ${floor}`, labelX, startY + row * rowH + cellH / 2);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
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
  const u = ease(seg(sp, 0.55, 0.8));
  const center = {
    x: lerp(data.campus.reuleut.x, data.campus.bukitindah.x, u),
    y: lerp(data.campus.reuleut.y, data.campus.bukitindah.y, u),
  };
  const screenX = (wx: number) => w / 2 + (wx - center.x) * s;
  const screenY = (wy: number) => h / 2 - (wy - center.y) * s;

  // Strait of Malacca: north-east of the campus line, drawn in world coordinates so it pans with the map.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(screenX(-10), screenY(8.8));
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

  const alive = ease(seg(sp, 0.5, 0.56));
  for (const [key, label, count] of [
    ["reuleut", "Kampus Unimal Reuleut", data.reuleutCount],
    ["bukitindah", "Kampus Unimal Bukit Indah", data.bukitindahCount],
  ] as const) {
    const c = data.campus[key];
    const cx = screenX(c.x);
    const cy = screenY(c.y);
    const open = ease(seg(sp, 0.5 + (key === "bukitindah" ? 0.03 : 0), 0.57 + (key === "bukitindah" ? 0.03 : 0)));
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
    const k = ease(seg(sp, 0.505 + order * 0.045, 0.53 + order * 0.045));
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

  const dim = seg(sp, 0.74, 0.8);
  if (dim > 0) {
    ctx.fillStyle = `rgba(247,241,227,${0.86 * dim})`;
    ctx.fillRect(-w, -h, w * 3, h * 3);
  }
}

function drawStory(ctx: CanvasRenderingContext2D, w: number, h: number, sp: number, data: StoryData): void {
  if (sp < 0.28) {
    const door = drawExterior(ctx, w, h, sp);
    if (sp > 0.19) {
      ctx.save();
      archPath(ctx, door.doorX, door.doorY, door.doorW, door.doorH);
      ctx.clip();
      drawInterior(ctx, w, h, sp);
      ctx.restore();
    }
    return;
  }

  if (sp < 0.56) {
    drawInterior(ctx, w, h, sp);
    const open = ease(seg(sp, 0.5, 0.56));
    if (open > 0) {
      ctx.save();
      archPath(ctx, w / 2, h * 0.5, w * (0.25 + open * 1.7), h * (0.3 + open * 1.8));
      ctx.clip();
      drawMap(ctx, w, h, sp, data);
      ctx.restore();
    }
    return;
  }

  drawMap(ctx, w, h, sp, data);

  const close = ease(seg(sp, 0.94, 0.997));
  if (close > 0) {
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
}

export function ScrollStory() {
  const { state } = useStore();
  const data = useMemo(() => buildStoryData(state.properties), [state.properties]);
  const dataRef = useRef(data);
  dataRef.current = data;

  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const interiorRef = useRef<HTMLDivElement>(null);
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

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(sx * 14 * dpr, sy * 10 * dpr);
      drawStory(ctx, stage.clientWidth, stage.clientHeight, sp, dataRef.current);
      ctx.restore();

      if (heroRef.current) {
        const h = ease(seg(sp, 0.02, 0.1));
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
      if (interiorRef.current) {
        const inK = ease(seg(sp, 0.27, 0.33));
        const outK = ease(seg(sp, 0.46, 0.52));
        const o = inK * (1 - outK);
        interiorRef.current.style.opacity = String(o);
        interiorRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(interiorRef.current, o <= 0.001);
      }
      if (mapRef.current) {
        const inK = ease(seg(sp, 0.54, 0.6));
        const outK = ease(seg(sp, 0.74, 0.79));
        const o = inK * (1 - outK);
        mapRef.current.style.opacity = String(o);
        mapRef.current.style.transform = `translate3d(0, ${(1 - inK) * 26 - outK * 40}px, 0)`;
        showAway(mapRef.current, o <= 0.001);
      }
      if (dataHeadRef.current) {
        const inK = ease(seg(sp, 0.77, 0.83));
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
        <canvas ref={canvasRef} className="st-canvas" aria-hidden="true" />

        <div ref={heroRef} className="st-layer st-hero">
          <h1 id="st-judul" className="st-h1">
            Kamar mana yang kosong, kelihatan sampai nomor kamar
          </h1>
          <p className="st-sub">Peta unit kos, rumah sewa, dan penginapan di sekitar Kampus Unimal.</p>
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
          <h2 className="st-h2">Tiap kamar punya nomor. Tiap nomor punya status</h2>
          <p className="st-label">Ilustrasi peta unit, bukan data kamar sebenarnya</p>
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
