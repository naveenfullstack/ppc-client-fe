"use client";

import React, { useRef, useState, useCallback, useEffect, MouseEvent, TouchEvent } from "react";

interface HSV { h: number; s: number; v: number }
export interface RGBA { r: number; g: number; b: number; a: number }

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
    s /= 100; v /= 100;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function rgbToHsv(r: number, g: number, b: number): HSV {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, s = 0;
    const v = max;
    if (max) s = d / max;
    if (d) {
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
}

function hexToRgb(hex: string): [number, number, number] | null {
    const c = hex.replace(/^#/, "");
    if (c.length !== 6) return null;
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number) {
    return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("").toLowerCase();
}

const PRESETS = [
    "#E74C3C", "#E67E22", "#F1C40F", "#A0522D", "#27AE60", "#1ABC9C",
    "#2980B9", "#8E44AD", "#7F8C8D", "#BDC3C7",
];

interface ColorPickerProps {
    initialColor?: string;
    onChange?: (hex: string, rgba: RGBA) => void;
}

export default function ColorPicker({ initialColor = "#ff0000", onChange }: ColorPickerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const userUpdatingRef = useRef(false); // Track if user is updating

    const normalizedColor = initialColor && initialColor.trim()
        ? (initialColor.toLowerCase().startsWith('#') ? initialColor.toLowerCase() : `#${initialColor.toLowerCase()}`)
        : "#ff0000";

    const initRgb = hexToRgb(normalizedColor) ?? [255, 0, 0];
    const initHsv = rgbToHsv(...initRgb);

    const [hsv, setHsv] = useState<HSV>(initHsv);
    const [alpha, setAlpha] = useState(100);
    const [hexIn, setHexIn] = useState(normalizedColor.slice(1));
    const [drag, setDrag] = useState(false);
    const [eyeOn, setEyeOn] = useState(false);

    // Sync when initialColor prop changes, but only if user isn't currently updating
    useEffect(() => {
        userUpdatingRef.current = false;

        const normalized = initialColor && initialColor.trim()
            ? (initialColor.toLowerCase().startsWith('#')
                ? initialColor.toLowerCase()
                : `#${initialColor.toLowerCase()}`)
            : "#ff0000";

        const rgb = hexToRgb(normalized);

        if (rgb) {
            setHsv(rgbToHsv(...rgb));
            setHexIn(normalized.slice(1));
        }
    }, [initialColor]);

    const [r, g, b] = hsvToRgb(hsv.h, hsv.s, hsv.v);
    const rgba = { r, g, b, a: alpha };
    const hex = rgbToHex(r, g, b);
    const css = `rgba(${r},${g},${b},${alpha / 100})`;
    const hueColor = `hsl(${hsv.h},100%,50%)`;

    const didMountRef = useRef(false);

    useEffect(() => {
        if (!didMountRef.current) {
            didMountRef.current = true;
            return;
        }

        if (!userUpdatingRef.current) return;

        onChange?.(hex, rgba);
    }, [hex, alpha]);

    // Draw spectrum
    useEffect(() => {
        const cv = canvasRef.current; if (!cv) return;
        const ctx = cv.getContext("2d")!;
        const { width: w, height: h } = cv;
        const hg = ctx.createLinearGradient(0, 0, w, 0);
        hg.addColorStop(0, "#fff"); hg.addColorStop(1, hueColor);
        ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);
        const vg = ctx.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "#000");
        ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }, [hueColor]);

    const pick = useCallback((cx: number, cy: number) => {
        userUpdatingRef.current = true;
        const cv = canvasRef.current; if (!cv) return;
        const rect = cv.getBoundingClientRect();
        const x = Math.max(0, Math.min(cx - rect.left, rect.width));
        const y = Math.max(0, Math.min(cy - rect.top, rect.height));
        const s = Math.round((x / rect.width) * 100);
        const v = Math.round((1 - y / rect.height) * 100);
        setHsv(p => ({ ...p, s, v }));
        setHexIn(rgbToHex(...hsvToRgb(hsv.h, s, v)).slice(1));
    }, [hsv.h]);

    useEffect(() => {
        const mm = (e: globalThis.MouseEvent) => { if (drag) pick(e.clientX, e.clientY); };
        const tm = (e: globalThis.TouchEvent) => { if (drag) pick(e.touches[0].clientX, e.touches[0].clientY); };
        const up = () => { setDrag(false); userUpdatingRef.current = false; };
        window.addEventListener("mousemove", mm); window.addEventListener("mouseup", up);
        window.addEventListener("touchmove", tm); window.addEventListener("touchend", up);
        return () => {
            window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", up);
            window.removeEventListener("touchmove", tm); window.removeEventListener("touchend", up);
        };
    }, [drag, pick]);

    const cW = canvasRef.current?.offsetWidth ?? 220;
    const cH = canvasRef.current?.offsetHeight ?? 130;
    const cx = (hsv.s / 100) * cW;
    const cy = (1 - hsv.v / 100) * cH;

    const onHue = (e: React.ChangeEvent<HTMLInputElement>) => {
        userUpdatingRef.current = true;
        const h = +e.target.value;
        setHsv(p => ({ ...p, h }));
        setHexIn(rgbToHex(...hsvToRgb(h, hsv.s, hsv.v)).slice(1));
    };

    const onHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        userUpdatingRef.current = true;
        const val = e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6);
        setHexIn(val);
        if (val.length === 6) { const rgb = hexToRgb(val); if (rgb) setHsv(rgbToHsv(...rgb)); }
    };

    const onCh = (ch: "r" | "g" | "b", v: string) => {
        userUpdatingRef.current = true;
        const n = Math.max(0, Math.min(255, parseInt(v) || 0));
        const nr = ch === "r" ? n : r, ng = ch === "g" ? n : g, nb = ch === "b" ? n : b;
        setHsv(rgbToHsv(nr, ng, nb)); setHexIn(rgbToHex(nr, ng, nb).slice(1));
    };

    const eyedrop = async () => {
        if (!("EyeDropper" in window)) return;

        setEyeOn(true);

        try {
            // @ts-ignore
            const res = await new window.EyeDropper().open();

            const pickedHex = res.sRGBHex.toLowerCase();
            const rgb = hexToRgb(pickedHex.replace("#", ""));

            if (rgb) {
                const newHsv = rgbToHsv(...rgb);

                userUpdatingRef.current = true;

                setHsv(newHsv);
                setHexIn(pickedHex.replace("#", ""));

                const rgba = {
                    r: rgb[0],
                    g: rgb[1],
                    b: rgb[2],
                    a: alpha
                };

                onChange?.(pickedHex, rgba);
            }
        } catch (error) {
            // cancelled
        } finally {
            setEyeOn(false);
        }
    };

    const pickSwatch = (s: string) => {
        userUpdatingRef.current = true;
        const rgb = hexToRgb(s.replace("#", "")); if (!rgb) return;
        setHsv(rgbToHsv(...rgb)); setHexIn(rgbToHex(...rgb).slice(1));
    };

    const inp = "w-full border border-white/10 bg-white/[0.07] py-[3px] text-center font-mono text-[10px] text-white/80 outline-none focus:border-violet-400";

    return (
        <div className="w-full max-w-[360px] select-none rounded border border-white/10 bg-[#1e1e22] p-1 shadow-2xl">
            <style>{`
        .cpr{-webkit-appearance:none;width:100%;height:100%;background:transparent;outline:none;cursor:pointer;position:relative;z-index:1}
        .cpr::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;border-radius:50%;background:var(--tb,#fff);border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.5);cursor:grab}
        .cpr:active::-webkit-slider-thumb{transform:scale(1.15)}
        .cpr::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:var(--tb,#fff);border:2px solid #fff;cursor:grab}
        input[type=number]::-webkit-outer-spin-button,input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        input[type=number]{-moz-appearance:textfield}
      `}</style>

            {/* Spectrum */}
            <div className="relative mb-2 overflow-visible rounded-md">
                <canvas
                    ref={canvasRef} width={220} height={130}
                    className="block h-[130px] w-full cursor-crosshair rounded-md"
                    onMouseDown={e => { setDrag(true); pick(e.clientX, e.clientY) }}
                    onTouchStart={e => { setDrag(true); pick(e.touches[0].clientX, e.touches[0].clientY) }}
                />
                <div
                    className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-[0_0_0_1px_rgba(0,0,0,.4)]"
                    style={{ left: cx, top: cy, background: css, borderColor: hsv.v > 50 ? "rgba(0,0,0,.6)" : "rgba(255,255,255,.85)" }}
                />
            </div>

            {/* Preview + Hue + Alpha + Eyedropper */}
            <div className="mb-2 flex items-center gap-1.5">
                {/* Eyedropper */}
                <button
                    onClick={eyedrop}
                    title="Pick from screen"
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded border transition-colors duration-150 ${eyeOn ? "border-violet-500 bg-violet-500 text-white" : "border-white/10 bg-white/[0.07] text-white/50 hover:border-violet-400 hover:text-violet-400"}`}
                >
                    <PenIcon />
                </button>

                {/* Preview */}
                <div
                    className="h-8 w-8 flex-shrink-0 rounded border border-white/10"
                    style={{
                        backgroundImage: `linear-gradient(${css},${css}),repeating-conic-gradient(#444 0% 25%,transparent 0% 50%)`,
                        backgroundSize: "100% 100%,6px 6px",
                    }}
                />

                {/* Sliders */}
                <div className="flex flex-1 flex-col gap-1">
                    <div className="relative h-3 rounded-full" style={{ background: "linear-gradient(to right,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))" }}>
                        <input type="range" min={0} max={360} value={hsv.h} onChange={onHue} className="cpr" style={{ "--tb": hueColor } as React.CSSProperties} />
                    </div>
                    <div className="relative h-3 rounded-full" style={{ backgroundImage: `linear-gradient(to right,transparent,rgb(${r},${g},${b})),repeating-conic-gradient(#444 0% 25%,transparent 0% 50%)`, backgroundSize: "100% 100%,6px 6px" }}>
                        <input type="range" min={0} max={100} value={alpha} onChange={e => { userUpdatingRef.current = true; setAlpha(+e.target.value); }} className="cpr" style={{ "--tb": css } as React.CSSProperties} />
                    </div>
                </div>
            </div>

            {/* Inputs */}
            <div className="mb-2 flex gap-1">
                <div className="flex flex-[1.4] flex-col items-center gap-0.5">
                    <input value={hexIn} onChange={onHexChange} maxLength={6} spellCheck={false} className={inp} />
                    <span className="font-mono text-[8px] uppercase tracking-wider text-white/25">Hex</span>
                </div>
                {(["r", "g", "b"] as const).map(ch => (
                    <div key={ch} className="flex flex-1 flex-col items-center gap-0.5">
                        <input type="number" min={0} max={255} value={rgba[ch]} onChange={e => onCh(ch, e.target.value)} className={inp} />
                        <span className="font-mono text-[8px] uppercase tracking-wider text-white/25">{ch.toUpperCase()}</span>
                    </div>
                ))}
                <div className="flex flex-1 flex-col items-center gap-0.5">
                    <input type="number" min={0} max={100} value={alpha} onChange={e => setAlpha(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))} className={inp} />
                    <span className="font-mono text-[8px] uppercase tracking-wider text-white/25">A</span>
                </div>
            </div>

            {/* Swatches */}
            <div className="grid grid-cols-10 gap-1">
                {PRESETS.map(s => (
                    <button key={s} onClick={() => pickSwatch(s)} title={s}
                        className="aspect-square cursor-pointer rounded-sm border border-white/[0.05] p-0 transition-transform duration-100 hover:z-10 hover:scale-125"
                        style={{ background: s }}
                    />
                ))}
            </div>
        </div>
    );
}

function PenIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
    );
}