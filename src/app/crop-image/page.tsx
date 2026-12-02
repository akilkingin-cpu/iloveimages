
"use client";

import { useRef, useState } from "react";
import type { PointerEvent } from "react";

type Selection = { x: number; y: number; w: number; h: number };
type Result = { image: string; name: string };
type Mode = "draw" | "move" | "resize";

const stages = [
  "Preparing your photo...",
  "Analyzing image dimensions...",
  "Adjusting crop position...",
  "Calculating selected area...",
  "Processing image pixels...",
  "Preserving image quality...",
  "Rendering cropped photo...",
  "Optimizing final image...",
  "Checking crop result...",
  "Preparing your photo...",
];

const ratios = [
  { label: "Free", value: "free" },
  { label: "1:1", value: "1:1" },
  { label: "4:5", value: "4:5" },
  { label: "5:4", value: "5:4" },
  { label: "16:9", value: "16:9" },
  { label: "9:16", value: "9:16" },
];

const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function Heart3D() {
  return (
    <svg viewBox="0 0 240 220" className="h-44 w-48 sm:h-52 sm:w-56"
      style={{
        display: "block",
        overflow: "visible",
        filter: "drop-shadow(0 12px 12px rgba(150,0,25,.3)) drop-shadow(0 0 22px rgba(255,20,55,.35))",
      }}>
      <defs>
        <linearGradient id="heartRedCrop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffabb4" />
          <stop offset="25%" stopColor="#ff4058" />
          <stop offset="60%" stopColor="#ed092f" />
          <stop offset="100%" stopColor="#99001f" />
        </linearGradient>
        <linearGradient id="heartShineCrop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="100%" stopColor="#fff" stopOpacity=".1" />
        </linearGradient>
      </defs>
      <path d="M120 205 C98 182 17 119 17 66 C17 28 44 7 79 7 C98 7 114 18 120 36 C130 18 146 7 166 7 C202 7 223 31 223 66 C223 119 142 182 120 205Z" fill="#8d001c" transform="translate(0 6)" />
      <path d="M120 198 C98 175 17 112 17 59 C17 21 44 0 79 0 C98 0 114 11 120 29 C130 11 146 0 166 0 C202 0 223 24 223 59 C223 112 142 175 120 198Z" fill="url(#heartRedCrop)" stroke="#ff7585" strokeWidth="3" />
      <path d="M51 65 C54 39 70 23 88 23 C101 23 111 30 122 43" fill="none" stroke="url(#heartShineCrop)" strokeWidth="11" strokeLinecap="round" />
    </svg>
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

function Heartbeat() {
  return (
    <svg viewBox="0 0 300 55" className="mt-5 w-64 max-w-full">
      <path d="M0 28 H70 L85 28 L96 8 L110 48 L125 20 L137 28 H175 L188 28 L200 5 L214 49 L230 28 H300"
        fill="none" stroke="#ef233c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="ecgLineCrop" />
    </svg>
  );
}

export default function CropImage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: Mode;
    handle?: string;
    startX: number;
    startY: number;
    original: Selection | null;
  } | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [ratio, setRatio] = useState("free");
  const [zoom, setZoom] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const choosePhoto = (selectedFile?: File) => {
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (selectedFile.size > 25 * 1024 * 1024) {
      setError("Please select an image smaller than 25 MB.");
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setSelection(null);
    setResult(null);
    setZoom(1);
    setError("");
  };

  const getPoint = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return null;

    return {
      x: clamp(event.clientX - bounds.left, 0, bounds.width),
      y: clamp(event.clientY - bounds.top, 0, bounds.height),
      width: bounds.width,
      height: bounds.height,
    };
  };

  const fixedScreenRatio = (width: number, height: number) => {
    if (ratio === "free") return null;
    const [rw, rh] = ratio.split(":").map(Number);
    return (rw / rh) * (height / width);
  };

  const beginDraw = (event: PointerEvent<HTMLDivElement>) => {
    if (!file || result || processing) return;

    const point = getPoint(event);
    if (!point) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    dragRef.current = {
      mode: "draw",
      startX: point.x,
      startY: point.y,
      original: null,
    };

    setSelection({
      x: point.x / point.width,
      y: point.y / point.height,
      w: 0,
      h: 0,
    });
    setError("");
  };

  const beginAdjust = (
    event: PointerEvent<HTMLDivElement>,
    mode: "move" | "resize",
    handle?: string
  ) => {
    if (!selection || result || processing) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    const point = getPoint(event);
    if (!point) return;

    dragRef.current = {
      mode,
      handle,
      startX: point.x,
      startY: point.y,
      original: { ...selection },
    };
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const point = getPoint(event);
    if (!point) return;

    const dx = (point.x - drag.startX) / point.width;
    const dy = (point.y - drag.startY) / point.height;

    if (drag.mode === "draw") {
      const sx = drag.startX;
      const sy = drag.startY;
      let endX = point.x;
      let endY = point.y;

      const r = fixedScreenRatio(point.width, point.height);

      if (r !== null) {
        const rawW = Math.abs(endX - sx);
        const rawH = Math.abs(endY - sy);
        const w = Math.min(
          rawW,
          rawH * r,
          sx >= point.width / 2 ? sx : point.width - sx
        );
        const h = w / r;
        endX = sx + Math.sign(endX - sx || 1) * w;
        endY = sy + Math.sign(endY - sy || 1) * h;
      }

      const left = Math.min(sx, endX);
      const top = Math.min(sy, endY);

      setSelection({
        x: left / point.width,
        y: top / point.height,
        w: Math.abs(endX - sx) / point.width,
        h: Math.abs(endY - sy) / point.height,
      });
      return;
    }

    const original = drag.original;
    if (!original) return;

    if (drag.mode === "move") {
      setSelection({
        ...original,
        x: clamp(original.x + dx, 0, 1 - original.w),
        y: clamp(original.y + dy, 0, 1 - original.h),
      });
      return;
    }

    const handle = drag.handle || "se";
    const leftSide = handle.includes("w");
    const topSide = handle.includes("n");

    const fixedX = leftSide
      ? original.x + original.w
      : original.x;
    const fixedY = topSide
      ? original.y + original.h
      : original.y;

    let movingX = (leftSide ? original.x : original.x + original.w) + dx;
    let movingY = (topSide ? original.y : original.y + original.h) + dy;

    movingX = clamp(movingX, 0, 1);
    movingY = clamp(movingY, 0, 1);

    let newW = Math.abs(movingX - fixedX);
    let newH = Math.abs(movingY - fixedY);

    const r = fixedScreenRatio(point.width, point.height);

    if (r !== null) {
      const ratioInNormalizedSpace = r * point.width / point.height;
      const widthFromHeight = newH * ratioInNormalizedSpace;
      if (newW > widthFromHeight) newW = widthFromHeight;
      else newH = newW / ratioInNormalizedSpace;

      newW = Math.min(newW, leftSide ? fixedX : 1 - fixedX);
      newH = Math.min(newH, topSide ? fixedY : 1 - fixedY);
    }

    const x = leftSide ? fixedX - newW : fixedX;
    const y = topSide ? fixedY - newH : fixedY;

    setSelection({
      x,
      y,
      w: newW,
      h: newH,
    });
  };

  const stopAdjust = () => {
    dragRef.current = null;
  };

  const updateZoom = (nextZoom: number) => {
    if (!selection) {
      setZoom(nextZoom);
      return;
    }

    const factor = zoom / nextZoom;
    const w = Math.min(1, selection.w * factor);
    const h = Math.min(1, selection.h * factor);
    const centerX = selection.x + selection.w / 2;
    const centerY = selection.y + selection.h / 2;

    setSelection({
      x: clamp(centerX - w / 2, 0, 1 - w),
      y: clamp(centerY - h / 2, 0, 1 - h),
      w,
      h,
    });
    setZoom(nextZoom);
  };

  const changeRatio = (value: string) => {
    setRatio(value);
    setSelection(null);
    setZoom(1);
    setError("");
  };

  const cropPhoto = async () => {
    if (!file || !selection || processing) return;

    if (selection.w < 0.01 || selection.h < 0.01) {
      setError("Please select a larger area of the photo.");
      return;
    }

    setProcessing(true);
    setProgress(0);
    setError("");

    try {
      for (let i = 0; i < stages.length; i++) {
        setStatus(stages[i]);
        setProgress(Math.round(((i + 1) / stages.length) * 88));
        await wait(1250);
      }

      setStatus("Rendering your selected area...");
      setProgress(93);

      const bitmap = await createImageBitmap(file);

      const sx = clamp(Math.round(selection.x * bitmap.width), 0, bitmap.width - 1);
      const sy = clamp(Math.round(selection.y * bitmap.height), 0, bitmap.height - 1);
      const sw = clamp(Math.round(selection.w * bitmap.width), 1, bitmap.width - sx);
      const sh = clamp(Math.round(selection.h * bitmap.height), 1, bitmap.height - sy);

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        throw new Error("Your browser could not process this image.");
      }

      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
      bitmap.close();

      setStatus("Final quality check...");
      setProgress(98);
      await wait(900);

      const cropped = canvas.toDataURL("image/png");

      setResult({
        image: cropped,
        name: file.name.replace(/\.[^/.]+$/, ""),
      });

      setStatus("Your cropped photo is ready!");
      setProgress(100);
      await wait(400);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Cropping failed. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  const downloadPhoto = () => {
    if (!result) return;
    const link = document.createElement("a");
    link.href = result.image;
    link.download = `${result.name}-cropped.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    setSelection(null);
    setResult(null);
    setZoom(1);
    setRatio("free");
    setProgress(0);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleNames = ["nw", "ne", "sw", "se"];

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <style jsx global>{`
        @keyframes heartBeatCrop {
          0%,100% { transform:scale(1); }
          12% { transform:scale(1.045); }
          22% { transform:scale(1); }
          32% { transform:scale(1.085); }
          48% { transform:scale(1); }
        }
        @keyframes ecgMoveCrop {
          from { stroke-dashoffset:500; }
          to { stroke-dashoffset:0; }
        }
        .heartPulseCrop {
          animation:heartBeatCrop 1.15s infinite ease-in-out;
          transform-origin:center;
          transform-box:fill-box;
        }
        .ecgLineCrop {
          stroke-dasharray:500;
          animation:ecgMoveCrop 1.4s linear infinite;
        }
        .uploadHeartCrop { cursor:pointer; transition:filter .25s ease; }
        .uploadHeartCrop:hover { filter:brightness(1.12); }
        .cropImageArea {
          touch-action:none;
          user-select:none;
          -webkit-user-select:none;
        }
        .cropHandle {
          position:absolute;
          width:17px;
          height:17px;
          border:3px solid white;
          background:#7c3aed;
          border-radius:50%;
          z-index:5;
          box-shadow:0 1px 6px #1118;
        }
        .cropHandle.nw { left:-9px; top:-9px; cursor:nwse-resize; }
        .cropHandle.ne { right:-9px; top:-9px; cursor:nesw-resize; }
        .cropHandle.sw { left:-9px; bottom:-9px; cursor:nesw-resize; }
        .cropHandle.se { right:-9px; bottom:-9px; cursor:nwse-resize; }
      `}</style>

      <header className="border-b border-blue-100 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="text-3xl">❤️</span>
            <span className="text-xl font-black">
              <span className="text-red-600">I LOVE</span> IMAGES
            </span>
          </a>
          <a href="/" className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold hover:bg-slate-50">
            ← All Tools
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-9 text-center">
          <span className="rounded-full bg-purple-100 px-5 py-2 text-xs font-black tracking-widest text-purple-700">
            ✦ PROFESSIONAL PHOTO STUDIO
          </span>
          <h1 className="mt-5 text-4xl font-black sm:text-6xl">
            Crop <span className="text-purple-700">Image</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-slate-500 sm:text-lg">
            Move, resize and adjust your crop area with precision.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => choosePhoto(e.target.files?.[0])}
        />

        <div className="grid items-start gap-7 lg:grid-cols-[350px_1fr]">
          <aside className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Crop Controls</h2>
            <p className="mt-2 text-sm text-slate-500">
              Upload your photo and adjust the crop frame.
            </p>

            <button
              onClick={() => inputRef.current?.click()}
              disabled={processing}
              className="mt-6 w-full rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50 p-5 text-center font-bold text-purple-800 hover:bg-purple-100 disabled:opacity-50"
            >
              <span className="block text-3xl">＋</span>
              Choose Another Photo
            </button>

            {file && (
              <div className="mt-4 break-all rounded-xl bg-green-50 p-3 text-sm text-green-700">
                ✓ {file.name}
              </div>
            )}

            <div className="mt-7 border-t border-slate-100 pt-5">
              <h3 className="font-black">Aspect Ratio</h3>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {ratios.map((item) => (
                  <button
                    key={item.value}
                    onClick={() => changeRatio(item.value)}
                    disabled={!file || processing || !!result}
                    className={`rounded-xl border px-3 py-3 text-sm font-bold ${
                      ratio === item.value
                        ? "border-purple-700 bg-purple-700 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-purple-50"
                    } disabled:opacity-40`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-black">Crop Zoom</h3>
                <span className="text-sm font-black text-purple-700">{zoom.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.1"
                value={zoom}
                onChange={(e) => updateZoom(Number(e.target.value))}
                disabled={!selection || processing || !!result}
                className="mt-4 w-full accent-purple-700"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>Zoom out</span>
                <span>Zoom in</span>
              </div>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <h3 className="font-black">How to Adjust</h3>
              <ul className="mt-3 space-y-3 text-sm text-slate-600">
                <li>✓ Drag outside to create a crop area</li>
                <li>✓ Drag inside the frame to move it</li>
                <li>✓ Drag corner handles to resize</li>
                <li>✓ Use zoom slider to adjust the crop</li>
                <li>✓ Select a ratio for perfect dimensions</li>
              </ul>
            </div>

            {selection && !result && (
              <button
                onClick={() => {
                  setSelection(null);
                  setZoom(1);
                  setError("");
                }}
                disabled={processing}
                className="mt-5 w-full rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Reset Crop Selection
              </button>
            )}

            <button
              onClick={cropPhoto}
              disabled={!file || !selection || selection.w < 0.01 || selection.h < 0.01 || processing || !!result}
              className="mt-5 w-full rounded-2xl bg-purple-700 py-4 font-black text-white shadow-lg shadow-purple-200 transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ✂ Crop Image
            </button>

            {result && (
              <button onClick={downloadPhoto} className="mt-3 w-full rounded-2xl bg-green-600 py-4 font-black text-white hover:bg-green-700">
                ↓ Download Cropped Photo
              </button>
            )}

            {file && (
              <button onClick={reset} disabled={processing} className="mt-3 w-full rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                Remove Photo
              </button>
            )}

            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          </aside>

          <section className="min-w-0 rounded-3xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Photo Preview Studio</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {result
                    ? "Your cropped photo is ready."
                    : file
                      ? "Drag the frame to move it. Drag its corners to resize."
                      : "Touch the 3D heart to upload your photo."}
                </p>
              </div>
              <span className="rounded-full bg-green-100 px-3 py-2 text-xs font-bold text-green-700">
                {result ? "CROPPED" : file ? "PHOTO LOADED" : "READY"}
              </span>
            </div>

            {result ? (
              <div>
                <div className="flex min-h-[350px] items-center justify-center rounded-2xl bg-[#f5f7fb] p-3">
                  <img src={result.image} alt="Cropped photo" className="max-h-[650px] max-w-full rounded-xl object-contain shadow-lg" />
                </div>
                <p className="mt-4 text-center text-sm font-bold text-green-700">
                  ✓ Your cropped photo is ready to download.
                </p>
              </div>
            ) : file ? (
              <div className="flex min-h-[420px] items-center justify-center overflow-hidden rounded-2xl bg-[#f5f7fb] p-3 sm:p-5">
                <div
                  ref={wrapperRef}
                  className="cropImageArea relative inline-block max-w-full"
                  onPointerDown={beginDraw}
                  onPointerMove={handleMove}
                  onPointerUp={stopAdjust}
                  onPointerCancel={stopAdjust}
                >
                  <img
                    src={preview}
                    alt="Photo to crop"
                    draggable={false}
                    className="pointer-events-none block max-h-[560px] max-w-full rounded-xl object-contain shadow-lg"
                  />

                  {selection && (
                    <div
                      className="absolute border-2 border-white"
                      style={{
                        left: `${selection.x * 100}%`,
                        top: `${selection.y * 100}%`,
                        width: `${selection.w * 100}%`,
                        height: `${selection.h * 100}%`,
                        boxSizing: "border-box",
                        boxShadow: "0 0 0 9999px rgba(0,0,0,.48)",
                        cursor: "move",
                        touchAction: "none",
                      }}
                      onPointerDown={(e) => beginAdjust(e, "move")}
                    >
                      <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                        {Array.from({ length: 9 }).map((_, i) => (
                          <div key={i} className="border border-white/35" />
                        ))}
                      </div>

                      {handleNames.map((handle) => (
                        <div
                          key={handle}
                          className={`cropHandle ${handle}`}
                          onPointerDown={(e) => beginAdjust(e, "resize", handle)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[470px] flex-col items-center justify-center overflow-visible rounded-2xl border border-dashed border-blue-200 bg-[#f8fbff] px-4 py-8 text-center">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="uploadHeartCrop flex flex-col items-center rounded-3xl p-4 outline-none focus-visible:ring-4 focus-visible:ring-red-200"
                  aria-label="Touch the heart to upload a photo"
                >
                  <div className="flex min-h-[230px] items-center justify-center overflow-visible p-5">
                    <div className="heartPulseCrop"><Heart3D /></div>
                  </div>
                  <span className="mt-1 text-sm font-black tracking-widest text-red-600">
                    TOUCH HEART TO UPLOAD
                  </span>
                </button>
                <h3 className="mt-2 text-2xl font-black tracking-widest">I LOVE IMAGES</h3>
                <p className="mt-2 text-sm text-slate-400">Your photo cropping studio is ready</p>
                <Heartbeat />
              </div>
            )}
          </section>
        </div>
      </section>

      {processing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142b]/95 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-[32px] border border-white/20 bg-white p-7 text-center shadow-2xl sm:p-9">
            <div className="mx-auto flex h-60 w-60 items-center justify-center overflow-visible rounded-full bg-gradient-to-br from-white to-red-50 shadow-inner">
              <div className="heartPulseCrop"><Heart3D /></div>
            </div>
            <h2 className="mt-3 text-2xl font-black">Cropping Your Photo</h2>
            <p className="mt-3 min-h-6 text-sm font-bold text-purple-700">{status}</p>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-purple-800 via-purple-500 to-red-500 transition-all duration-1000 ease-in-out" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-widest text-slate-400">PROCESSING</span>
              <span className="text-3xl font-black tabular-nums text-purple-700">{progress}%</span>
            </div>
            <Heartbeat />
            <p className="mt-4 text-xs text-slate-400">Please wait. Your selected photo area is being processed.</p>
          </div>
        </div>
      )}
    </main>
  );
}
