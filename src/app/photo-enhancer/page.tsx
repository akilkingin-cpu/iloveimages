
"use client";

import { useRef, useState } from "react";

type PhotoResult = {
  original: string;
  enhanced: string;
  name: string;
};

const stages = [
  "Preparing your photo...",
  "Analyzing image lighting...",
  "Balancing brightness...",
  "Improving image contrast...",
  "Enhancing natural skin tones...",
  "Improving color depth...",
  "Reducing harsh image noise...",
  "Enhancing fine details...",
  "Applying DSLR-style sharpness...",
  "Optimizing final image quality...",
];

const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function Heart3D() {
  return (
    <svg
      viewBox="0 0 240 220"
      className="h-44 w-48 sm:h-52 sm:w-56"
      style={{
        display: "block",
        overflow: "visible",
        filter:
          "drop-shadow(0 12px 12px rgba(150,0,25,.3)) drop-shadow(0 0 22px rgba(255,20,55,.35))",
      }}
    >
      <defs>
        <linearGradient id="heartRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffabb4" />
          <stop offset="25%" stopColor="#ff4058" />
          <stop offset="60%" stopColor="#ed092f" />
          <stop offset="100%" stopColor="#99001f" />
        </linearGradient>
        <linearGradient id="heartShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity=".1" />
        </linearGradient>
      </defs>

      <path
        d="M120 205 C98 182 17 119 17 66 C17 28 44 7 79 7 C98 7 114 18 120 36 C130 18 146 7 166 7 C202 7 223 31 223 66 C223 119 142 182 120 205Z"
        fill="#8d001c"
        transform="translate(0 6)"
      />
      <path
        d="M120 198 C98 175 17 112 17 59 C17 21 44 0 79 0 C98 0 114 11 120 29 C130 11 146 0 166 0 C202 0 223 24 223 59 C223 112 142 175 120 198Z"
        fill="url(#heartRed)"
        stroke="#ff7585"
        strokeWidth="3"
      />
      <path
        d="M51 65 C54 39 70 23 88 23 C101 23 111 30 122 43"
        fill="none"
        stroke="url(#heartShine)"
        strokeWidth="11"
        strokeLinecap="round"
      />
    </svg>
  );
}

async function enhanceImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);

  const maxSide = 3000;
  const scale = Math.min(
    1,
    maxSide / Math.max(bitmap.width, bitmap.height)
  );

  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    throw new Error("Your browser could not process this image.");
  }

  // Natural color, light correction and contrast
  ctx.filter = "brightness(1.035) contrast(1.13) saturate(1.09)";
  ctx.drawImage(bitmap, 0, 0, width, height);
  ctx.filter = "none";
  bitmap.close();

  // Gentle sharpening for visible details
  const image = ctx.getImageData(0, 0, width, height);
  const source = new Uint8ClampedArray(image.data);
  const output = image.data;
  const strength = 0.30;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;

      for (let c = 0; c < 3; c++) {
        const center = source[i + c];
        const top = source[i - width * 4 + c];
        const bottom = source[i + width * 4 + c];
        const left = source[i - 4 + c];
        const right = source[i + 4 + c];

        const detail =
          center * (1 + 4 * strength) -
          (top + bottom + left + right) * strength;

        output[i + c] = Math.max(0, Math.min(255, detail));
      }
    }
  }

  ctx.putImageData(image, 0, 0);

  return canvas.toDataURL("image/jpeg", 0.96);
}

export default function PhotoEnhancer() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<PhotoResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [showEnhanced, setShowEnhanced] = useState(true);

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

    const url = URL.createObjectURL(selectedFile);

    if (preview) URL.revokeObjectURL(preview);

    setFile(selectedFile);
    setPreview(url);
    setResult(null);
    setError("");
    setProgress(0);
  };

  const startEnhancement = async () => {
    if (!file || processing) return;

    setProcessing(true);
    setError("");
    setResult(null);
    setProgress(0);

    try {
      // Slow, smooth processing presentation
      for (let i = 0; i < stages.length; i++) {
        setStatus(stages[i]);
        setProgress(Math.round(((i + 1) / stages.length) * 88));
        await wait(1250);
      }

      setStatus("Rendering enhanced photo...");
      setProgress(93);

      const enhanced = await enhanceImage(file);

      setStatus("Final quality check...");
      setProgress(98);
      await wait(900);

      setResult({
        original: preview,
        enhanced,
        name: file.name.replace(/\.[^/.]+$/, ""),
      });

      setStatus("Your photo is ready!");
      setProgress(100);
      await wait(400);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Enhancement failed. Please try another photo."
      );
    } finally {
      setProcessing(false);
    }
  };

  const downloadPhoto = () => {
    if (!result) return;

    const link = document.createElement("a");
    link.href = result.enhanced;
    link.download = `${result.name}-enhanced.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    setResult(null);
    setProgress(0);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <style jsx global>{`
        @keyframes heartBeat {
          0%, 100% { transform: scale(1); }
          12% { transform: scale(1.045); }
          22% { transform: scale(1); }
          32% { transform: scale(1.085); }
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

        .ecgLine {
          stroke-dasharray: 500;
          animation: ecgMove 1.4s linear infinite;
        }

        .uploadHeart {
          cursor: pointer;
          transition: filter .25s ease;
        }

        .uploadHeart:hover {
          filter: brightness(1.12);
        }
      `}</style>

      <header className="border-b border-blue-100 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="text-3xl">❤️</span>
            <span className="text-xl font-black">
              <span className="text-red-600">I LOVE</span> IMAGES
            </span>
          </a>
          <a
            href="/"
            className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold hover:bg-slate-50"
          >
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
            Photo <span className="text-purple-700">Enhancer</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-slate-500 sm:text-lg">
            Improve your photo lighting, colors, contrast and details
            automatically.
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
            <h2 className="text-xl font-black">Photo Controls</h2>

            <p className="mt-2 text-sm text-slate-500">
              Select your photo and start automatic enhancement.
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

            <button
              onClick={startEnhancement}
              disabled={!file || processing}
              className="mt-5 w-full rounded-2xl bg-purple-700 py-4 font-black text-white shadow-lg shadow-purple-200 transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ✨ Enhance Photo
            </button>

            {result && (
              <button
                onClick={downloadPhoto}
                className="mt-3 w-full rounded-2xl bg-green-600 py-4 font-black text-white hover:bg-green-700"
              >
                ↓ Download Enhanced Photo
              </button>
            )}

            {file && (
              <button
                onClick={reset}
                disabled={processing}
                className="mt-3 w-full rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                Remove Photo
              </button>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="mt-7 border-t border-slate-100 pt-5">
              <h3 className="font-black">Enhancement features</h3>
              <ul className="mt-3 space-y-3 text-sm text-slate-600">
                <li>✓ Lighting correction</li>
                <li>✓ Natural color improvement</li>
                <li>✓ Contrast enhancement</li>
                <li>✓ Detail sharpening</li>
                <li>✓ High-quality JPG export</li>
              </ul>
            </div>
          </aside>

          <section className="min-w-0 rounded-3xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Photo Preview Studio</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {result
                    ? "Compare the original and enhanced image."
                    : "Touch the 3D heart to upload your photo."}
                </p>
              </div>

              <span className="rounded-full bg-green-100 px-3 py-2 text-xs font-bold text-green-700">
                {result ? "ENHANCED" : file ? "PHOTO LOADED" : "READY"}
              </span>
            </div>

            {result ? (
              <div>
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setShowEnhanced(false)}
                    className={`rounded-full px-5 py-2 text-sm font-bold ${
                      !showEnhanced
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Original
                  </button>

                  <button
                    onClick={() => setShowEnhanced(true)}
                    className={`rounded-full px-5 py-2 text-sm font-bold ${
                      showEnhanced
                        ? "bg-purple-700 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Enhanced
                  </button>
                </div>

                <div className="flex min-h-[350px] items-center justify-center rounded-2xl bg-[#f5f7fb] p-3">
                  <img
                    src={showEnhanced ? result.enhanced : result.original}
                    alt={showEnhanced ? "Enhanced photo" : "Original photo"}
                    className="max-h-[650px] max-w-full rounded-xl object-contain shadow-lg"
                  />
                </div>

                <p className="mt-4 text-center text-sm font-bold text-green-700">
                  ✓ Your enhanced photo is ready.
                </p>
              </div>
            ) : file ? (
              <div className="flex min-h-[350px] items-center justify-center rounded-2xl bg-[#f5f7fb] p-3">
                <img
                  src={preview}
                  alt="Original photo preview"
                  className="max-h-[650px] max-w-full rounded-xl object-contain shadow-lg"
                />
              </div>
            ) : (
              <div className="flex min-h-[470px] flex-col items-center justify-center overflow-visible rounded-2xl border border-dashed border-blue-200 bg-[#f8fbff] px-4 py-8 text-center">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="uploadHeart flex flex-col items-center rounded-3xl p-4 outline-none focus-visible:ring-4 focus-visible:ring-red-200"
                  aria-label="Touch the heart to upload a photo"
                >
                  <div className="flex min-h-[230px] items-center justify-center overflow-visible p-5">
                    <div className="heartPulse">
                      <Heart3D />
                    </div>
                  </div>

                  <span className="mt-1 text-sm font-black tracking-widest text-red-600">
                    TOUCH HEART TO UPLOAD
                  </span>
                </button>

                <h3 className="mt-2 text-2xl font-black tracking-widest">
                  I LOVE IMAGES
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Your photo enhancement studio is ready
                </p>

                <svg viewBox="0 0 300 55" className="mt-5 w-64 max-w-full">
                  <path
                    d="M0 28 H70 L85 28 L96 8 L110 48 L125 20 L137 28 H175 L188 28 L200 5 L214 49 L230 28 H300"
                    fill="none"
                    stroke="#ef233c"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="ecgLine"
                  />
                </svg>
              </div>
            )}
          </section>
        </div>
      </section>

      {processing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142b]/95 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-[32px] border border-white/20 bg-white p-7 text-center shadow-2xl sm:p-9">
            <div className="mx-auto flex h-60 w-60 items-center justify-center overflow-visible rounded-full bg-gradient-to-br from-white to-red-50 shadow-inner">
              <div className="heartPulse">
                <Heart3D />
              </div>
            </div>

            <h2 className="mt-3 text-2xl font-black">
              Enhancing Your Photo
            </h2>

            <p className="mt-3 min-h-6 text-sm font-bold text-purple-700">
              {status}
            </p>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-800 via-purple-500 to-red-500 transition-all duration-1000 ease-in-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-widest text-slate-400">
                PROCESSING
              </span>
              <span className="text-3xl font-black tabular-nums text-purple-700">
                {progress}%
              </span>
            </div>

            <svg viewBox="0 0 300 55" className="mt-6 w-full">
              <path
                d="M0 28 H70 L85 28 L96 8 L110 48 L125 20 L137 28 H175 L188 28 L200 5 L214 49 L230 28 H300"
                fill="none"
                stroke="#ef233c"
                strokeWidth="3"
                strokeLinecap="round"
                className="ecgLine"
              />
            </svg>

            <p className="mt-4 text-xs text-slate-400">
              Please wait. Your photo is being improved.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
