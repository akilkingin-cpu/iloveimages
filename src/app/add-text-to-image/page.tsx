
"use client";

import React, { useEffect, useRef, useState } from "react";

type TextLayer = {
  id: number;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  shadow: boolean;
};

function Heart3D({ small = false }: { small?: boolean }) {
  return (
    <svg
      viewBox="0 0 240 220"
      className={small ? "h-11 w-11" : "h-44 w-48 sm:h-56 sm:w-60"}
      style={{
        overflow: "visible",
        display: "block",
        filter:
          "drop-shadow(0 10px 10px rgba(150,0,25,.28)) drop-shadow(0 0 18px rgba(255,20,55,.3))",
      }}
    >
      <defs>
        <linearGradient id="heartRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff9ba7" />
          <stop offset="24%" stopColor="#ff4055" />
          <stop offset="58%" stopColor="#f20d2d" />
          <stop offset="100%" stopColor="#a90025" />
        </linearGradient>
        <linearGradient id="heartSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff5265" />
          <stop offset="100%" stopColor="#8e001d" />
        </linearGradient>
        <linearGradient id="heartShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity=".12" />
        </linearGradient>
      </defs>

      <path
        d="M120 205 C98 182 17 119 17 66 C17 28 44 7 79 7 C98 7 114 18 120 36 C130 18 146 7 166 7 C202 7 223 31 223 66 C223 119 142 182 120 205Z"
        fill="url(#heartSide)"
        transform="translate(0 5)"
      />
      <path
        d="M120 198 C98 175 17 112 17 59 C17 21 44 0 79 0 C98 0 114 11 120 29 C130 11 146 0 166 0 C202 0 223 24 223 59 C223 112 142 175 120 198Z"
        fill="url(#heartRed)"
        stroke="#ff6676"
        strokeWidth="3"
      />
      <path
        d="M51 65 C54 39 70 23 88 23 C101 23 111 30 122 43"
        fill="none"
        stroke="url(#heartShine)"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M39 81 C41 57 52 40 67 31"
        fill="none"
        stroke="#fff"
        strokeOpacity=".22"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function AddTextToImage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<number | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const audioRef = useRef<AudioContext | null>(null);
  const soundTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const processingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [fileName, setFileName] = useState("");
  const [layers, setLayers] = useState<TextLayer[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [newText, setNewText] = useState("");
  const [format, setFormat] = useState("png");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [status, setStatus] = useState("PREPARING YOUR IMAGE");

  const active = layers.find((layer) => layer.id === selected);

  const draw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8fbff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (imageRef.current) {
      ctx.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);
    }

    layers.forEach((layer) => {
      ctx.save();
      ctx.font = `${layer.italic ? "italic " : ""}${layer.bold ? "bold " : ""}${layer.size}px Arial`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = layer.color;

      if (layer.shadow) {
        ctx.shadowColor = "rgba(0,0,0,.65)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
      }

      ctx.fillText(layer.text, layer.x, layer.y);
      ctx.restore();

      if (selected === layer.id) {
        ctx.save();
        ctx.font = `${layer.italic ? "italic " : ""}${layer.bold ? "bold " : ""}${layer.size}px Arial`;
        const width = ctx.measureText(layer.text).width;
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = Math.max(2, canvas.width / 700);
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(
          layer.x - 6,
          layer.y - layer.size / 2 - 6,
          width + 12,
          layer.size + 12
        );
        ctx.restore();
      }
    });
  };

  useEffect(() => {
    draw();
  }, [layers, selected, loaded]);

  useEffect(() => {
    return () => {
      if (soundTimerRef.current) clearInterval(soundTimerRef.current);
      if (processingTimerRef.current) clearInterval(processingTimerRef.current);
      audioRef.current?.close();
    };
  }, []);

  const heartbeat = () => {
    const audio = audioRef.current;
    if (!audio || audio.state !== "running") return;

    const now = audio.currentTime;

    const beat = (start: number, frequency: number, volume: number) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + 0.17);

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(now + start);
      oscillator.stop(now + start + 0.18);
    };

    beat(0, 72, 0.16);
    beat(0.19, 58, 0.12);
  };

  const toggleSound = async () => {
    try {
      if (!audioRef.current) {
        const AudioContextClass =
          window.AudioContext ||
          (window as typeof window & {
            webkitAudioContext?: typeof AudioContext;
          }).webkitAudioContext;

        if (!AudioContextClass) {
          alert("Audio is not supported by this browser.");
          return;
        }

        audioRef.current = new AudioContextClass();
      }

      if (!soundOn) {
        await audioRef.current.resume();
        setSoundOn(true);
        heartbeat();
      } else {
        setSoundOn(false);
      }
    } catch {
      alert("Could not start heartbeat sound. Please try again.");
    }
  };

  useEffect(() => {
    if (soundTimerRef.current) {
      clearInterval(soundTimerRef.current);
      soundTimerRef.current = null;
    }

    if (soundOn && audioRef.current?.state === "running") {
      soundTimerRef.current = setInterval(heartbeat, 950);
    }

    return () => {
      if (soundTimerRef.current) {
        clearInterval(soundTimerRef.current);
        soundTimerRef.current = null;
      }
    };
  }, [soundOn]);

  const upload = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const maxSide = 3000;
      const scale = Math.min(
        1,
        maxSide / Math.max(img.naturalWidth, img.naturalHeight)
      );

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      }

      imageRef.current = img;
      setLayers([]);
      setSelected(null);
      setFileName(file.name);
      setLoaded(true);
      URL.revokeObjectURL(url);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      alert("Image could not be opened.");
    };

    img.src = url;
  };

  const addText = () => {
    if (!loaded) {
      alert("Please upload a photo first.");
      return;
    }

    if (!newText.trim()) {
      alert("Please enter your text first.");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const id = Date.now();

    setLayers((old) => [
      ...old,
      {
        id,
        text: newText.trim(),
        x: canvas.width * 0.12,
        y: canvas.height * 0.5,
        size: Math.max(24, Math.round(canvas.width * 0.055)),
        color: "#ffffff",
        bold: true,
        italic: false,
        shadow: true,
      },
    ]);

    setSelected(id);
    setNewText("");
  };

  const updateLayer = (changes: Partial<TextLayer>) => {
    if (selected === null) return;

    setLayers((old) =>
      old.map((layer) =>
        layer.id === selected ? { ...layer, ...changes } : layer
      )
    );
  };

  const getPosition = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const pointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loaded || processing) return;

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const pos = getPosition(e);

    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i];

      ctx.font = `${layer.italic ? "italic " : ""}${layer.bold ? "bold " : ""}${layer.size}px Arial`;
      const width = ctx.measureText(layer.text).width;

      if (
        pos.x >= layer.x - 12 &&
        pos.x <= layer.x + width + 12 &&
        pos.y >= layer.y - layer.size / 2 - 12 &&
        pos.y <= layer.y + layer.size / 2 + 12
      ) {
        setSelected(layer.id);
        dragRef.current = layer.id;
        offsetRef.current = {
          x: pos.x - layer.x,
          y: pos.y - layer.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    setSelected(null);
  };

  const pointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const id = dragRef.current;
    if (id === null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const pos = getPosition(e);

    setLayers((old) =>
      old.map((layer) =>
        layer.id === id
          ? {
              ...layer,
              x: Math.max(
                0,
                Math.min(canvas.width, pos.x - offsetRef.current.x)
              ),
              y: Math.max(
                0,
                Math.min(canvas.height, pos.y - offsetRef.current.y)
              ),
            }
          : layer
      )
    );
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded || processing) return;

    setProcessing(true);
    setProgress(0);
    setStatus("PREPARING YOUR DESIGN");

    let current = 0;

    processingTimerRef.current = setInterval(() => {
      current = Math.min(100, current + 2);
      setProgress(current);

      if (current === 30) setStatus("RENDERING TEXT DETAILS");
      if (current === 60) setStatus("PROCESSING IMAGE LAYERS");
      if (current === 85) setStatus("FINAL QUALITY CHECK");

      if (current >= 100) {
        if (processingTimerRef.current) {
          clearInterval(processingTimerRef.current);
          processingTimerRef.current = null;
        }

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              setProcessing(false);
              alert("Download failed. Please try again.");
              return;
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `iloveimages-${Date.now()}.${format}`;
            link.click();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatus("YOUR IMAGE IS READY");
            setProcessing(false);
          },
          format === "jpg" ? "image/jpeg" : "image/png",
          0.95
        );
      }
    }, 70);
  };

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <style jsx global>{`
        @keyframes heartBeat {
          0%, 100% { transform: scale(1); }
          12% { transform: scale(1.04); }
          22% { transform: scale(1); }
          32% { transform: scale(1.08); }
          48% { transform: scale(1); }
        }

        @keyframes ecgMove {
          from { stroke-dashoffset: 500; }
          to { stroke-dashoffset: 0; }
        }

        .heartPulse {
          animation: heartBeat 1.15s infinite ease-in-out;
          transform-origin: center center;
          transform-box: fill-box;
          will-change: transform;
        }

        .heartStage {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 36px;
          overflow: visible;
          min-height: 300px;
        }

        .ecgMove {
          stroke-dasharray: 500;
          animation: ecgMove 1.4s linear infinite;
        }
      `}</style>

      <header className="border-b border-blue-100 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="/" className="flex items-center gap-3">
            <Heart3D small />
            <span className="text-xl font-black tracking-tight">
              <span className="text-red-600">I LOVE</span> IMAGES
            </span>
          </a>
          <a
            href="/"
            className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold"
          >
            ← All Tools
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-9 text-center">
          <span className="rounded-full bg-purple-100 px-4 py-2 text-xs font-black tracking-widest text-purple-700">
            ✦ CREATIVE IMAGE STUDIO
          </span>
          <h1 className="mt-5 text-3xl font-black sm:text-5xl">
            Add Text to <span className="text-purple-700">Image</span>
          </h1>
          <p className="mt-3 text-slate-500">
            Add beautiful text and create your own professional designs.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          <aside className="space-y-5 rounded-3xl border border-blue-100 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-lg font-black">01. Upload Photo</h2>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => upload(e.target.files?.[0])}
              />
              <button
                onClick={() => inputRef.current?.click()}
                className="mt-4 w-full rounded-2xl bg-purple-700 px-4 py-4 font-bold text-white shadow-lg shadow-purple-100 hover:bg-purple-800"
              >
                ＋ Upload Your Image
              </button>
              {fileName && (
                <p className="mt-2 break-all text-xs text-green-700">
                  ✓ {fileName}
                </p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h2 className="text-lg font-black">02. Add Text</h2>
              <input
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addText()}
                placeholder="Type your text here..."
                className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-purple-500"
              />
              <button
                onClick={addText}
                disabled={!loaded}
                className="mt-3 w-full rounded-xl bg-slate-900 py-3 font-bold text-white disabled:opacity-40"
              >
                + Add Text to Photo
              </button>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h2 className="text-lg font-black">03. Text Styling</h2>

              {!active ? (
                <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Select a text layer on your photo to edit its style.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <label className="block text-sm font-semibold">
                    Text
                    <input
                      value={active.text}
                      onChange={(e) => updateLayer({ text: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </label>

                  <label className="block text-sm font-semibold">
                    Size: {active.size}px
                    <input
                      type="range"
                      min="12"
                      max="180"
                      value={active.size}
                      onChange={(e) =>
                        updateLayer({ size: Number(e.target.value) })
                      }
                      className="mt-2 w-full accent-purple-700"
                    />
                  </label>

                  <label className="flex items-center justify-between text-sm font-semibold">
                    Text Color
                    <input
                      type="color"
                      value={active.color}
                      onChange={(e) => updateLayer({ color: e.target.value })}
                      className="h-10 w-14 cursor-pointer"
                    />
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => updateLayer({ bold: !active.bold })}
                      className={`rounded-xl border px-4 py-2 font-black ${
                        active.bold
                          ? "border-purple-600 bg-purple-50 text-purple-700"
                          : "border-slate-200"
                      }`}
                    >
                      B
                    </button>
                    <button
                      onClick={() => updateLayer({ italic: !active.italic })}
                      className={`rounded-xl border px-4 py-2 italic ${
                        active.italic
                          ? "border-purple-600 bg-purple-50 text-purple-700"
                          : "border-slate-200"
                      }`}
                    >
                      I
                    </button>
                    <button
                      onClick={() => updateLayer({ shadow: !active.shadow })}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        active.shadow
                          ? "border-purple-600 bg-purple-50 text-purple-700"
                          : "border-slate-200"
                      }`}
                    >
                      Shadow
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setLayers((old) =>
                        old.filter((layer) => layer.id !== selected)
                      );
                      setSelected(null);
                    }}
                    className="w-full rounded-xl border border-red-200 py-3 font-bold text-red-600 hover:bg-red-50"
                  >
                    Delete Selected Text
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h2 className="text-lg font-black">04. Download</h2>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
              >
                <option value="png">PNG - High Quality</option>
                <option value="jpg">JPG - High Quality</option>
              </select>
              <button
                onClick={download}
                disabled={!loaded || processing}
                className="mt-3 w-full rounded-xl bg-purple-700 py-4 font-black text-white shadow-lg shadow-purple-100 hover:bg-purple-800 disabled:opacity-40"
              >
                {processing ? "PROCESSING..." : "↓ Download Your Image"}
              </button>
            </div>
          </aside>

          <section className="min-w-0 rounded-3xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-black">Live Preview Studio</h2>
                <p className="text-xs text-slate-500">
                  {loaded
                    ? "Select and drag text to move it."
                    : "Your workspace is ready."}
                </p>
              </div>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                {loaded ? "PHOTO LOADED" : "EMPTY WORKSPACE"}
              </span>
            </div>

            <div className="relative flex min-h-[440px] items-center justify-center overflow-visible rounded-2xl border border-dashed border-blue-200 bg-[#f8fbff] p-8 sm:p-10">
              <canvas
                ref={canvasRef}
                width={900}
                height={600}
                onPointerDown={pointerDown}
                onPointerMove={pointerMove}
                onPointerUp={() => (dragRef.current = null)}
                onPointerCancel={() => (dragRef.current = null)}
                className={`block max-h-[650px] max-w-full rounded-lg touch-none ${
                  loaded ? "cursor-grab shadow-xl" : "hidden"
                }`}
                style={{
                  width: loaded ? "100%" : "0",
                  height: "auto",
                  objectFit: "contain",
                }}
              />

              {!loaded && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-visible py-8">
                  <div className="heartStage">
                    <div className="heartPulse">
                      <Heart3D />
                    </div>
                  </div>

                  <h3 className="mt-1 text-2xl font-black tracking-widest text-slate-900">
                    I LOVE IMAGES
                  </h3>
                  <p className="mt-2 text-sm text-slate-400">
                    Your creative workspace is waiting
                  </p>
                  <svg viewBox="0 0 300 55" className="mt-5 w-64">
                    <path
                      d="M0 28 H70 L85 28 L96 8 L110 48 L125 20 L137 28 H175 L188 28 L200 5 L214 49 L230 28 H300"
                      fill="none"
                      stroke="#ef233c"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="ecgMove"
                    />
                  </svg>
                  <span className="mt-4 text-xs font-bold tracking-widest text-purple-700">
                    UPLOAD A PHOTO TO BEGIN
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span>♥ Made with I LOVE IMAGES</span>
              <span>{layers.length} text layer(s)</span>
              <button
                onClick={toggleSound}
                className={`rounded-full px-4 py-2 font-bold ${
                  soundOn
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                
              </button>
            </div>
          </section>
        </div>
      </section>

      {processing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06142c]/95 p-5 backdrop-blur-lg">
          <div className="w-full max-w-md rounded-[32px] border border-white/20 bg-white p-8 text-center shadow-2xl">
            <div className="heartStage mx-auto h-56 w-56 rounded-full border-4 border-red-100 bg-gradient-to-br from-white to-red-50 shadow-inner">
              <div className="heartPulse">
                <Heart3D />
              </div>
            </div>

            <h2 className="mt-4 text-2xl font-black">
              Creating Your Image
            </h2>
            <p className="mt-2 text-sm font-bold tracking-widest text-purple-700">
              {status}
            </p>

            <div className="mt-7 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-800 via-purple-500 to-red-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">
                PROCESSING
              </span>
              <span className="text-3xl font-black tabular-nums text-purple-700">
                {progress}%
              </span>
            </div>

            <svg viewBox="0 0 300 55" className="mt-7 w-full">
              <path
                d="M0 28 H70 L85 28 L96 8 L110 48 L125 20 L137 28 H175 L188 28 L200 5 L214 49 L230 28 H300"
                fill="none"
                stroke="#ef233c"
                strokeWidth="3"
                strokeLinecap="round"
                className="ecgMove"
              />
            </svg>

            <p className="mt-3 text-xs text-slate-400">
              {soundOn
                ? "♥ Heartbeat sound is ON"
                : "Heartbeat sound is OFF"}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
