
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from "react";
import { removeBackground } from "@imgly/background-removal";

type BrushMode = "erase" | "restore";

const backgrounds = [
  { name: "Transparent", value: "transparent" },
  { name: "White", value: "#ffffff" },
  { name: "Black", value: "#111111" },
  { name: "Royal Blue", value: "#123b80" },
  { name: "Gold", value: "#c69b35" },
  { name: "Beige", value: "#e8d8bd" },
  { name: "Grey", value: "#777777" },
  { name: "Red", value: "#a71930" },
];

function HeartGraphic() {
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label="Red 3D heart">
      <defs>
        <linearGradient id="heartRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff858b" />
          <stop offset="38%" stopColor="#f01935" />
          <stop offset="72%" stopColor="#c90025" />
          <stop offset="100%" stopColor="#790019" />
        </linearGradient>
        <linearGradient id="heartShine" x1="0" y1="0" x2=".8" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".85" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity=".05" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id="heartShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <ellipse
        cx="61"
        cy="103"
        rx="34"
        ry="7"
        fill="#7b1024"
        opacity=".2"
        filter="url(#heartShadow)"
      />

      <g className="heart-beat">
        <path
          d="M60 105 C51 96 12 68 12 39 C12 13 43 5 60 29 C77 5 108 13 108 39 C108 68 69 96 60 105Z"
          fill="url(#heartRed)"
          stroke="#a40020"
          strokeWidth="2"
        />
        <path
          d="M60 100 C48 87 18 64 18 40 C18 23 35 14 48 27 C34 22 25 33 28 46 C31 62 49 78 60 88Z"
          fill="url(#heartShine)"
        />
        <path
          d="M35 29 C42 20 51 22 56 29"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          strokeLinecap="round"
          opacity=".55"
        />
        <path
          d="M60 105 C51 96 12 68 12 39 C12 13 43 5 60 29 C77 5 108 13 108 39 C108 68 69 96 60 105Z"
          fill="none"
          stroke="#ff9ca5"
          strokeWidth="1"
          opacity=".65"
        />
      </g>
    </svg>
  );
}

function makeMask(width: number, height: number, filled: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");

  if (ctx && filled) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }

  return canvas;
}

export default function BackgroundRemoverPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalImageRef = useRef<HTMLImageElement | null>(null);
  const cutoutImageRef = useRef<HTMLImageElement | null>(null);

  const cutoutMaskRef = useRef<HTMLCanvasElement | null>(null);
  const restoreMaskRef = useRef<HTMLCanvasElement | null>(null);

  const paintingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [photoReady, setPhotoReady] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [brushMode, setBrushMode] = useState<BrushMode>("erase");
  const [brushSize, setBrushSize] = useState(35);
  const [background, setBackground] = useState("transparent");
  const [customColor, setCustomColor] = useState("#ffffff");
  const [cursor, setCursor] = useState({
    x: 0,
    y: 0,
    visible: false,
  });

  const currentBackground =
    background === "custom" ? customColor : background;

  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    const original = originalImageRef.current;

    if (!canvas || !original || !original.complete) return;

    const width = original.naturalWidth;
    const height = original.naturalHeight;

    if (!width || !height) return;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (removed && currentBackground !== "transparent") {
      ctx.fillStyle = currentBackground;
      ctx.fillRect(0, 0, width, height);
    } else if (!removed) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }

    if (!removed) {
      ctx.drawImage(original, 0, 0, width, height);
      return;
    }

    const cutout = cutoutImageRef.current;
    const cutoutMask = cutoutMaskRef.current;
    const restoreMask = restoreMaskRef.current;

    if (cutout && cutoutMask) {
      const layer = document.createElement("canvas");
      layer.width = width;
      layer.height = height;

      const layerCtx = layer.getContext("2d");
      if (!layerCtx) return;

      layerCtx.drawImage(cutout, 0, 0, width, height);
      layerCtx.globalCompositeOperation = "destination-in";
      layerCtx.drawImage(cutoutMask, 0, 0);

      ctx.drawImage(layer, 0, 0);
    }

    if (restoreMask) {
      const restoreLayer = document.createElement("canvas");
      restoreLayer.width = width;
      restoreLayer.height = height;

      const restoreCtx = restoreLayer.getContext("2d");
      if (!restoreCtx) return;

      restoreCtx.drawImage(original, 0, 0, width, height);
      restoreCtx.globalCompositeOperation = "destination-in";
      restoreCtx.drawImage(restoreMask, 0, 0);

      ctx.drawImage(restoreLayer, 0, 0);
    }
  }, [removed, currentBackground]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview, photoReady]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  function schedulePreview() {
    if (animationFrameRef.current !== null) return;

    animationFrameRef.current = requestAnimationFrame(() => {
      animationFrameRef.current = null;
      drawPreview();
    });
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";

    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError("कृपया JPG, PNG या WEBP फोटो चुनें।");
      return;
    }

    if (selected.size > 15 * 1024 * 1024) {
      setError("फोटो 15 MB से छोटी होनी चाहिए।");
      return;
    }

    setError("");
    setStatus("आपकी फोटो तैयार हो रही है...");
    setFile(selected);
    setRemoved(false);
    setPhotoReady(false);
    setBusy(false);
    setBackground("transparent");
    setCursor({ x: 0, y: 0, visible: false });

    originalImageRef.current = null;
    cutoutImageRef.current = null;
    cutoutMaskRef.current = null;
    restoreMaskRef.current = null;

    const url = URL.createObjectURL(selected);
    const image = new Image();

    image.onload = () => {
      originalImageRef.current = image;
      setPhotoReady(true);
      setStatus("फोटो सफलतापूर्वक अपलोड हो गई।");
      URL.revokeObjectURL(url);
    };

    image.onerror = () => {
      setError("फोटो खुल नहीं पाई। दूसरी फोटो चुनकर देखें।");
      setStatus("");
      URL.revokeObjectURL(url);
    };

    image.src = url;
  }

  // Improved AI background removal
  async function handleRemoveBackground() {
    if (!file || !photoReady || busy) return;

    setBusy(true);
    setError("");
    setStatus("AI model तैयार हो रहा है...");

    let resultUrl: string | null = null;

    try {
      const resultBlob = await removeBackground(file, {
        model: "isnet",
        output: {
          format: "image/png",
          quality: 1,
        },
        progress: (key, current, total) => {
          const percent =
            total > 0 ? Math.round((current / total) * 100) : 0;

          const stage = key.toLowerCase().includes("fetch")
            ? "AI model डाउनलोड हो रहा है"
            : "AI फोटो को प्रोसेस कर रहा है";

          setStatus(`${stage}... ${percent}%`);
        },
      });

      setStatus("Professional edges तैयार हो रहे हैं...");

      resultUrl = URL.createObjectURL(resultBlob);
      const resultImage = new Image();

      resultImage.onload = () => {
        const original = originalImageRef.current;

        if (!original) {
          setBusy(false);
          setError("Original photo नहीं मिली। दोबारा फोटो अपलोड करें।");
          if (resultUrl) URL.revokeObjectURL(resultUrl);
          return;
        }

        const width = original.naturalWidth;
        const height = original.naturalHeight;

        cutoutImageRef.current = resultImage;
        cutoutMaskRef.current = makeMask(width, height, true);
        restoreMaskRef.current = makeMask(width, height, false);

        setRemoved(true);
        setBackground("transparent");
        setStatus("Background successfully removed!");
        setBusy(false);

        if (resultUrl) URL.revokeObjectURL(resultUrl);
      };

      resultImage.onerror = () => {
        setError("AI result खुल नहीं पाया। दोबारा कोशिश करें।");
        setStatus("");
        setBusy(false);
        if (resultUrl) URL.revokeObjectURL(resultUrl);
      };

      resultImage.src = resultUrl;
    } catch (err) {
      console.error("Background removal error:", err);

      setError(
        err instanceof Error
          ? `AI Error: ${err.message}`
          : "AI Background Remove नहीं हो पाया। इंटरनेट और पैकेज जाँचें।"
      );

      setStatus("");
      setBusy(false);

      if (resultUrl) URL.revokeObjectURL(resultUrl);
    }
  }

  function getBrushPoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
      screenX: event.clientX - rect.left,
      screenY: event.clientY - rect.top,
      radius: (brushSize * scaleX) / 2,
      lineWidth: brushSize * scaleX,
    };
  }

  function updateCursor(event: PointerEvent<HTMLCanvasElement>) {
    if (!removed || busy) {
      setCursor((old) => ({ ...old, visible: false }));
      return;
    }

    const point = getBrushPoint(event);
    if (!point) return;

    setCursor({
      x: point.screenX,
      y: point.screenY,
      visible: true,
    });
  }

  function paintMask(event: PointerEvent<HTMLCanvasElement>) {
    updateCursor(event);

    if (!paintingRef.current || !removed || busy) return;

    const point = getBrushPoint(event);
    const cutoutMask = cutoutMaskRef.current;
    const restoreMask = restoreMaskRef.current;

    if (!point || !cutoutMask || !restoreMask) return;

    const targetMask =
      brushMode === "erase" ? cutoutMask : restoreMask;

    const ctx = targetMask.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = point.lineWidth;
    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";

    const previous = lastPointRef.current;

    if (brushMode === "erase") {
      const masks = [cutoutMask, restoreMask];

      masks.forEach((mask) => {
        const eraseCtx = mask.getContext("2d");
        if (!eraseCtx) return;

        eraseCtx.save();
        eraseCtx.globalCompositeOperation = "destination-out";
        eraseCtx.lineCap = "round";
        eraseCtx.lineJoin = "round";
        eraseCtx.lineWidth = point.lineWidth;
        eraseCtx.strokeStyle = "#ffffff";
        eraseCtx.fillStyle = "#ffffff";

        if (previous) {
          eraseCtx.beginPath();
          eraseCtx.moveTo(previous.x, previous.y);
          eraseCtx.lineTo(point.x, point.y);
          eraseCtx.stroke();
        } else {
          eraseCtx.beginPath();
          eraseCtx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
          eraseCtx.fill();
        }

        eraseCtx.restore();
      });
    } else {
      ctx.globalCompositeOperation = "source-over";

      if (previous) {
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    lastPointRef.current = { x: point.x, y: point.y };
    schedulePreview();
  }

  function startPainting(event: PointerEvent<HTMLCanvasElement>) {
    if (!removed || busy) return;

    paintingRef.current = true;
    lastPointRef.current = null;
    event.currentTarget.setPointerCapture(event.pointerId);
    paintMask(event);
  }

  function stopPainting() {
    paintingRef.current = false;
    lastPointRef.current = null;
  }

  function downloadPhoto(format: "png" | "jpg") {
    const canvas = canvasRef.current;
    if (!canvas || !photoReady) return;

    drawPreview();

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;

    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    if (
      format === "jpg" ||
      (removed && currentBackground !== "transparent") ||
      !removed
    ) {
      ctx.fillStyle =
        removed && currentBackground !== "transparent"
          ? currentBackground
          : "#ffffff";

      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    }

    ctx.drawImage(canvas, 0, 0);

    const mime = format === "png" ? "image/png" : "image/jpeg";

    exportCanvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Download तैयार नहीं हो पाया। दोबारा कोशिश करें।");
          return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `iloveimages-background-removed.${format}`;
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      mime,
      0.95
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-800">
      <style jsx global>{`
        .heart-upload {
          width: 118px;
          height: 118px;
          display: grid;
          place-items: center;
          border: 0;
          background: transparent;
          cursor: pointer;
          filter: drop-shadow(0 12px 12px rgba(150, 20, 35, 0.24));
          transition: transform 0.25s ease;
        }
        .heart-upload:hover {
          transform: scale(1.09);
        }
        .heart-upload svg {
          width: 112px;
          height: 112px;
          overflow: visible;
        }
        .heart-beat {
          animation: heartBeat 1.35s infinite ease-in-out;
          transform-origin: center;
        }
        @keyframes heartBeat {
          0%, 100% { transform: scale(1); }
          12% { transform: scale(1.09); }
          24% { transform: scale(1); }
          38% { transform: scale(1.06); }
          52% { transform: scale(1); }
        }
        .checkerboard {
          background-color: white;
          background-image:
            linear-gradient(45deg, #e8edf4 25%, transparent 25%),
            linear-gradient(-45deg, #e8edf4 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #e8edf4 75%),
            linear-gradient(-45deg, transparent 75%, #e8edf4 75%);
          background-size: 22px 22px;
          background-position: 0 0, 0 11px, 11px -11px, -11px 0;
        }
        .studio-canvas {
          display: block;
          touch-action: none;
          width: auto;
          height: auto;
          max-width: 100%;
          max-height: 66vh;
          object-fit: contain;
          cursor: none;
        }
        .brush-cursor {
          position: absolute;
          z-index: 5;
          pointer-events: none;
          border: 2px solid #000;
          background: rgba(255,255,255,.38);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          box-shadow: 0 0 0 1px rgba(255,255,255,.9);
        }
        .processing-heart {
          width: 70px;
          height: 70px;
          filter: drop-shadow(0 7px 10px rgba(180,0,30,.22));
        }
        .processing-heart svg {
          width: 100%;
          height: 100%;
        }
        .ecg-line {
          stroke-dasharray: 210;
          stroke-dashoffset: 210;
          animation: ecgMove 1.35s linear infinite;
        }
        @keyframes ecgMove {
          0% { stroke-dashoffset: 210; }
          100% { stroke-dashoffset: 0; }
        }
        .processing-glow {
          animation: processingGlow 1.35s ease-in-out infinite;
        }
        @keyframes processingGlow {
          0%, 100% { opacity: .55; }
          50% { opacity: 1; }
        }
      `}</style>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a href="/" className="flex items-center gap-3">
            <span className="text-3xl text-red-600">♥</span>
            <span className="text-xl font-black tracking-tight text-slate-900">
              I LOVE <span className="text-red-600">IMAGES</span>
            </span>
          </a>

          <span className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            PROFESSIONAL PHOTO STUDIO
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="mb-7 text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-blue-600">
            AI IMAGE TOOL
          </p>

          <h1 className="text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
            Background Remover
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Remove backgrounds and create beautiful professional photos.
          </p>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="order-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:order-1">
            <h2 className="mb-4 text-lg font-extrabold text-slate-900">
              Photo Controls
            </h2>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={choosePhoto}
              className="hidden"
            />

            <button
              onClick={openFilePicker}
              className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-100"
            >
              {file ? "Change Photo" : "Choose Photo"}
            </button>

            {file && (
              <p className="mt-2 break-all text-xs text-slate-500">
                {file.name}
              </p>
            )}

            <div className="my-5 border-t border-slate-100" />

            <h3 className="mb-3 text-sm font-extrabold">AI Background</h3>

            <button
              onClick={handleRemoveBackground}
              disabled={!photoReady || busy}
              className="w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-3 text-sm font-bold text-white shadow-md hover:brightness-105 disabled:opacity-40"
            >
              {busy ? "Processing with AI..." : "✦ Remove Background"}
            </button>

            <div className="my-5 border-t border-slate-100" />

            <h3 className="mb-3 text-sm font-extrabold">Manual Brush</h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setBrushMode("erase")}
                disabled={!removed}
                className={`rounded-xl border px-3 py-3 text-sm font-bold disabled:opacity-40 ${
                  brushMode === "erase"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <span className="mr-1 inline-block h-3 w-3 rounded-full border-2 border-black bg-white" />
                Eraser
              </button>

              <button
                onClick={() => setBrushMode("restore")}
                disabled={!removed}
                className={`rounded-xl border px-3 py-3 text-sm font-bold disabled:opacity-40 ${
                  brushMode === "restore"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <span className="mr-1 inline-block h-3 w-3 rounded-full border-2 border-black bg-white" />
                Restore
              </button>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex justify-between text-xs font-semibold text-slate-600">
                <span>Brush Size</span>
                <span>{brushSize}px</span>
              </div>

              <input
                type="range"
                min="5"
                max="180"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                disabled={!removed}
                className="w-full accent-blue-600 disabled:opacity-40"
              />
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Restore से original photo का कोई भी हिस्सा वापस लाएँ। Eraser से AI cutout और restored हिस्से दोनों मिटाएँ।
            </p>

            <div className="my-5 border-t border-slate-100" />

            <h3 className="mb-3 text-sm font-extrabold">Background Studio</h3>

            <div className="grid grid-cols-4 gap-2">
              {backgrounds.map((item) => (
                <button
                  key={item.value}
                  title={item.name}
                  onClick={() => setBackground(item.value)}
                  disabled={!removed && item.value === "transparent"}
                  className={`h-10 rounded-lg border-2 transition ${
                    currentBackground === item.value
                      ? "border-blue-600 ring-2 ring-blue-100"
                      : "border-slate-200"
                  }`}
                  style={{
                    background:
                      item.value === "transparent"
                        ? "linear-gradient(45deg,#ddd 25%,transparent 25%,transparent 75%,#ddd 75%),linear-gradient(45deg,#ddd 25%,white 25%,white 75%,#ddd 75%)"
                        : item.value,
                    backgroundSize:
                      item.value === "transparent" ? "12px 12px" : undefined,
                    backgroundPosition:
                      item.value === "transparent" ? "0 0,6px 6px" : undefined,
                  }}
                />
              ))}
            </div>

            <label className="mt-4 block text-xs font-bold text-slate-600">
              Custom Background Colour
            </label>

            <div className="mt-2 flex items-center gap-2">
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  setBackground("custom");
                }}
                disabled={!removed}
                className="h-10 w-12 cursor-pointer rounded border border-slate-200 disabled:opacity-40"
              />
              <span className="text-xs text-slate-500">{customColor}</span>
            </div>

            <div className="my-5 border-t border-slate-100" />

            <h3 className="mb-3 text-sm font-extrabold">Export Image</h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => downloadPhoto("png")}
                disabled={!photoReady}
                className="rounded-xl border border-blue-200 bg-white px-3 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-40"
              >
                PNG Download
              </button>

              <button
                onClick={() => downloadPhoto("jpg")}
                disabled={!photoReady}
                className="rounded-xl bg-slate-900 px-3 py-3 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-40"
              >
                JPG Download
              </button>
            </div>
          </aside>

          <section className="order-1 min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6 lg:order-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-slate-900">Live Preview</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {removed
                    ? "गोल ब्रश से फोटो को साफ करें।"
                    : "Upload a photo to start editing."}
                </p>
              </div>

              {photoReady && (
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                  PHOTO LOADED
                </span>
              )}
            </div>

            <div className="flex w-full items-center justify-center">
              {!photoReady ? (
                <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="heart-upload"
                    aria-label="Upload photo"
                  >
                    <HeartGraphic />
                  </button>

                  <h3 className="mt-5 text-lg font-extrabold text-slate-800">
                    Upload Your Photo
                  </h3>

                  <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                    Tap the 3D heart to select an image from your device.
                  </p>

                  <p className="mt-3 text-xs font-semibold text-blue-600">
                    JPG · PNG · WEBP · MAX 15 MB
                  </p>
                </div>
              ) : (
                <div className="checkerboard relative inline-flex max-w-full overflow-hidden rounded-xl border border-slate-200">
                  <canvas
                    ref={canvasRef}
                    className="studio-canvas"
                    onPointerDown={startPainting}
                    onPointerMove={paintMask}
                    onPointerUp={stopPainting}
                    onPointerCancel={stopPainting}
                    onPointerLeave={() =>
                      setCursor((old) => ({ ...old, visible: false }))
                    }
                    onLostPointerCapture={stopPainting}
                  />

                  {cursor.visible && removed && !busy && (
                    <div
                      className="brush-cursor"
                      style={{
                        left: cursor.x,
                        top: cursor.y,
                        width: brushSize,
                        height: brushSize,
                      }}
                    />
                  )}

                  {busy && (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/75 backdrop-blur-[2px]">
                      <div className="processing-heart">
                        <HeartGraphic />
                      </div>

                      <p className="mt-3 text-sm font-extrabold text-slate-800">
                        AI Processing Your Photo
                      </p>

                      <svg
                        viewBox="0 0 220 48"
                        className="mt-3 h-12 w-56 max-w-[80%]"
                        fill="none"
                      >
                        <path
                          d="M2 25 H55 L67 25 L76 10 L88 39 L101 4 L114 34 L124 25 H218"
                          stroke="#fecaca"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          className="ecg-line"
                          d="M2 25 H55 L67 25 L76 10 L88 39 L101 4 L114 34 L124 25 H218"
                          stroke="#dc1736"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>

                      <p className="processing-glow mt-1 text-xs font-semibold text-red-600">
                        {status}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500" aria-live="polite">
                {busy ? "✦ " : ""}
                {status}
              </p>

              {photoReady && !removed && (
                <button
                  onClick={handleRemoveBackground}
                  disabled={busy}
                  className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
                >
                  {busy ? "Please wait..." : "Remove Background"}
                </button>
              )}
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </section>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          I LOVE IMAGES · Professional Image Editing Studio
        </p>
      </section>
    </main>
  );
}
