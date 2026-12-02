
"use client";

import { useEffect, useRef, useState } from "react";

type Format = "image/jpeg" | "image/png" | "image/webp";

export default function ConvertImagePage() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState("");
  const [result, setResult] = useState("");
  const [format, setFormat] = useState<Format>("image/png");
  const [quality, setQuality] = useState(90);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("Getting ready...");
  const [error, setError] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef("");
  const resultRef = useRef("");
  const audioRef = useRef<AudioContext | null>(null);
  const soundTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (sourceRef.current) URL.revokeObjectURL(sourceRef.current);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current);
      if (soundTimerRef.current) clearInterval(soundTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      audioRef.current?.close();
    };
  }, []);

  function stopSound() {
    if (soundTimerRef.current) {
      clearInterval(soundTimerRef.current);
      soundTimerRef.current = null;
    }
  }

  async function startSound() {
    try {
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) return;

      if (!audioRef.current || audioRef.current.state === "closed") {
        audioRef.current = new AudioContextClass();
      }

      const ctx = audioRef.current;
      await ctx.resume();

      const beat = (frequency: number, delay: number) => {
        window.setTimeout(() => {
          if (ctx.state !== "running") return;

          const oscillator = ctx.createOscillator();
          const gain = ctx.createGain();

          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.10, ctx.currentTime + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);

          oscillator.connect(gain);
          gain.connect(ctx.destination);
          oscillator.start();
          oscillator.stop(ctx.currentTime + 0.2);
        }, delay);
      };

      stopSound();

      const playLubDub = () => {
        beat(75, 0);
        beat(62, 180);
      };

      playLubDub();
      soundTimerRef.current = setInterval(playLubDub, 1000);
    } catch {
      // Sound may be unavailable in some browsers.
    }
  }

  function uploadImage(selected?: File) {
    if (!selected) return;

    setError("");
    setResult("");
    setProgress(0);

    if (!selected.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (selected.size > 20 * 1024 * 1024) {
      setError("Image size must be below 20 MB.");
      return;
    }

    if (sourceRef.current) URL.revokeObjectURL(sourceRef.current);
    if (resultRef.current) URL.revokeObjectURL(resultRef.current);

    resultRef.current = "";
    sourceRef.current = URL.createObjectURL(selected);

    setFile(selected);
    setSource(sourceRef.current);
  }

  async function convertImage() {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setResult("");
    setProgress(2);
    setStage("Loading your image...");

    const started = Date.now();
    let temporaryUrl = "";

    progressTimerRef.current = setInterval(() => {
      setProgress((old) => {
        const next = Math.min(old + (old < 55 ? 2 : 1), 92);

        if (next < 20) setStage("Loading your image...");
        else if (next < 48) setStage("Converting image format...");
        else if (next < 75) setStage("Optimizing image quality...");
        else setStage("Finalizing your image...");

        return next;
      });
    }, 100);

    await startSound();

    try {
      const image = new Image();
      temporaryUrl = URL.createObjectURL(file);

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Image could not be loaded."));
        image.src = temporaryUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser cannot process this image.");

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      context.drawImage(image, 0, 0);
      URL.revokeObjectURL(temporaryUrl);
      temporaryUrl = "";

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (output) => {
            if (output) resolve(output);
            else reject(new Error("Conversion failed. Try another format."));
          },
          format,
          quality / 100
        );
      });

      const remaining = Math.max(0, 4000 - (Date.now() - started));
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }

      setStage("Conversion complete!");
      setProgress(100);

      if (resultRef.current) URL.revokeObjectURL(resultRef.current);
      resultRef.current = URL.createObjectURL(blob);
      setResult(resultRef.current);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);

      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }

      stopSound();
      setLoading(false);
    }
  }

  function downloadImage() {
    if (!result) return;

    const extension =
      format === "image/jpeg" ? "jpg" :
      format === "image/png" ? "png" : "webp";

    const link = document.createElement("a");
    link.href = result;
    link.download = `iloveimages-converted.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const formatName =
    format === "image/jpeg" ? "JPG" :
    format === "image/png" ? "PNG" : "WEBP";

  return (
    <main className="min-h-screen bg-white text-gray-800">
      <style jsx global>{`
        @keyframes heartBeat3D {
          0%, 100% {
            transform: perspective(500px) rotateY(-8deg) scale(1);
          }
          10% {
            transform: perspective(500px) rotateY(8deg) scale(1.22);
          }
          20% {
            transform: perspective(500px) rotateY(-5deg) scale(1);
          }
          30% {
            transform: perspective(500px) rotateY(5deg) scale(1.13);
          }
          45% {
            transform: perspective(500px) rotateY(-8deg) scale(1);
          }
        }

        @keyframes heartShine {
          0% { opacity: 0.45; transform: translateX(-30px) rotate(25deg); }
          50% { opacity: 0.9; }
          100% { opacity: 0.45; transform: translateX(30px) rotate(25deg); }
        }

        @keyframes progressGlow {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }

        .heart-3d {
          animation: heartBeat3D 1s infinite;
          transform-origin: center;
          filter: drop-shadow(0 12px 9px rgba(190, 20, 55, 0.32));
        }

        .heart-shine {
          animation: heartShine 2s ease-in-out infinite alternate;
        }

        .progress-glow {
          background-size: 200% 100%;
          animation: progressGlow 1.5s linear infinite;
        }
      `}</style>

      <header className="border-b border-pink-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <a href="/" className="text-2xl font-black text-gray-900">
            <span className="text-pink-600">♥</span> I LOVE IMAGES
          </a>
          <a href="/" className="rounded-full border border-pink-200 px-5 py-2 text-sm font-semibold text-pink-600">
            ← Home
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-12">
        <div className="text-center">
          <span className="rounded-full bg-pink-100 px-4 py-2 text-sm font-bold text-pink-600">
            FREE IMAGE TOOL
          </span>
          <h1 className="mt-6 text-4xl font-black sm:text-5xl">
            Image <span className="text-pink-600">Converter</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-gray-500">
            Convert your images into JPG, PNG and WEBP format.
            Preview before downloading.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl rounded-3xl border border-pink-100 bg-white p-5 shadow-xl shadow-pink-100/50 sm:p-8">
          <div
            onClick={() => !loading && inputRef.current?.click()}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/50 px-5 py-12 text-center hover:bg-pink-50"
          >
            <div className="text-5xl">🖼️</div>
            <h2 className="mt-4 text-xl font-bold">Upload Your Image</h2>
            <p className="mt-2 text-sm text-gray-500">
              Click to select an image · Maximum 20 MB
            </p>
            <span className="mt-5 inline-block rounded-full bg-pink-600 px-7 py-3 font-bold text-white">
              Choose Image
            </span>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => uploadImage(e.target.files?.[0])}
          />

          {file && (
            <div className="mt-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">Selected Image</h3>
                <button
                  disabled={loading}
                  onClick={() => inputRef.current?.click()}
                  className="text-sm font-semibold text-pink-600 disabled:opacity-50"
                >
                  Change Image
                </button>
              </div>

              <div className="mt-3 rounded-2xl border bg-gray-50 p-3">
                <img
                  src={source}
                  alt="Original image"
                  className="mx-auto max-h-80 max-w-full object-contain"
                />
              </div>

              <p className="mt-3 break-all text-sm text-gray-500">
                {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>

              <div className="mt-7">
                <label className="mb-2 block font-bold">Convert To</label>
                <select
                  value={format}
                  disabled={loading}
                  onChange={(e) => {
                    setFormat(e.target.value as Format);
                    setResult("");
                  }}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-4 outline-none focus:border-pink-500"
                >
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WEBP</option>
                </select>
              </div>

              {format !== "image/png" && (
                <div className="mt-6">
                  <div className="flex justify-between">
                    <label className="font-bold">Image Quality</label>
                    <span className="font-bold text-pink-600">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={quality}
                    disabled={loading}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="mt-4 w-full accent-pink-600"
                  />
                </div>
              )}

              {!loading && (
                <button
                  onClick={convertImage}
                  className="mt-8 w-full rounded-xl bg-pink-600 px-5 py-4 font-bold text-white shadow-lg shadow-pink-200 transition hover:bg-pink-700"
                >
                  ♥ Convert to {formatName}
                </button>
              )}

              {loading && (
                <div className="mt-8 overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-b from-pink-50 to-white p-7 text-center">
                  <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
                    <div className="absolute inset-2 rounded-full bg-pink-200/40 blur-2xl" />

                    <svg
                      viewBox="0 0 120 110"
                      className="heart-3d relative h-28 w-28 overflow-visible"
                      aria-label="Animated 3D red heart"
                    >
                      <defs>
                        <linearGradient id="heartRed" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#ff8299" />
                          <stop offset="35%" stopColor="#ff244f" />
                          <stop offset="72%" stopColor="#d90035" />
                          <stop offset="100%" stopColor="#87001f" />
                        </linearGradient>
                        <linearGradient id="heartSide" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d90035" />
                          <stop offset="100%" stopColor="#68001a" />
                        </linearGradient>
                        <radialGradient id="heartGloss" cx="30%" cy="18%" r="75%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                          <stop offset="35%" stopColor="#ffffff" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </radialGradient>
                      </defs>

                      <path
                        d="M60 99 C49 88 8 60 8 32 C8 5 43 -3 60 24 C77 -3 112 5 112 32 C112 60 71 88 60 99Z"
                        fill="url(#heartSide)"
                        transform="translate(0 5)"
                      />
                      <path
                        d="M60 94 C49 83 8 55 8 27 C8 0 43 -8 60 19 C77 -8 112 0 112 27 C112 55 71 83 60 94Z"
                        fill="url(#heartRed)"
                      />
                      <path
                        d="M60 94 C49 83 8 55 8 27 C8 0 43 -8 60 19 C77 -8 112 0 112 27 C112 55 71 83 60 94Z"
                        fill="url(#heartGloss)"
                      />
                      <path
                        d="M24 24 C25 10 42 7 51 17"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity="0.75"
                      />
                      <ellipse
                        cx="33"
                        cy="37"
                        rx="9"
                        ry="16"
                        fill="#fff"
                        opacity="0.15"
                        transform="rotate(-35 33 37)"
                      />
                    </svg>
                  </div>

                  <h3 className="mt-3 text-2xl font-black text-pink-700">
                    Processing Your Image
                  </h3>
                  <p className="mt-2 font-semibold text-gray-600">{stage}</p>

                  <div className="mt-7 h-3 overflow-hidden rounded-full bg-pink-200">
                    <div
                      className="progress-glow h-full rounded-full bg-gradient-to-r from-pink-400 via-red-500 to-pink-600 transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm font-bold">
                    <span className="text-pink-600">{progress}%</span>
                    <span className="text-gray-500">Please wait...</span>
                  </div>

                  <p className="mt-5 text-xs text-gray-500">
                    ♥ Your image is being processed securely in your browser.
                  </p>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          {result && !loading && (
            <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5">
              <h3 className="text-lg font-bold text-green-700">
                ✓ Conversion Complete — 100%
              </h3>
              <div className="mt-5 rounded-xl border bg-white p-3">
                <img
                  src={result}
                  alt="Converted image preview"
                  className="mx-auto max-h-80 max-w-full object-contain"
                />
              </div>
              <button
                onClick={downloadImage}
                className="mt-5 w-full rounded-xl bg-green-600 px-5 py-4 font-bold text-white hover:bg-green-700"
              >
                ↓ Download {formatName} Image
              </button>
            </div>
          )}
        </div>

        <div className="mt-10 grid gap-4 text-center sm:grid-cols-3">
          <div className="rounded-2xl bg-pink-50 p-5">
            <div className="text-3xl">⚡</div>
            <h3 className="mt-2 font-bold">Easy Conversion</h3>
            <p className="mt-1 text-sm text-gray-500">Simple image processing</p>
          </div>
          <div className="rounded-2xl bg-pink-50 p-5">
            <div className="text-3xl">🔒</div>
            <h3 className="mt-2 font-bold">Private</h3>
            <p className="mt-1 text-sm text-gray-500">Images process in your browser</p>
          </div>
          <div className="rounded-2xl bg-pink-50 p-5">
            <div className="text-3xl">💗</div>
            <h3 className="mt-2 font-bold">Free Tool</h3>
            <p className="mt-1 text-sm text-gray-500">Preview and download</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-pink-100 py-7 text-center text-sm text-gray-400">
        © 2026 I LOVE IMAGES. Made with ♥
      </footer>
    </main>
  );
}
