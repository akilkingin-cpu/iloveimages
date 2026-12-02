
"use client";

import { useEffect, useRef, useState } from "react";

export default function CompressImagePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [format, setFormat] = useState("image/jpeg");
  const [quality, setQuality] = useState(85);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function playThump(ctx: AudioContext, delay: number, volume: number) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(65, start);
    oscillator.frequency.exponentialRampToValueAtTime(38, start + 0.12);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(start);
    oscillator.stop(start + 0.17);
  }

  async function startHeartbeat() {
    try {
      const ctx = new AudioContext();
      audioRef.current = ctx;
      await ctx.resume();

      const beat = () => {
        if (ctx.state !== "running") return;
        playThump(ctx, 0, 0.20);
        playThump(ctx, 0.19, 0.13);
      };

      beat();
      timerRef.current = setInterval(beat, 900);
    } catch {
      // Processing will continue even if sound is unavailable.
    }
  }

  async function stopHeartbeat() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const ctx = audioRef.current;
    audioRef.current = null;

    if (ctx && ctx.state !== "closed") {
      try {
        await ctx.close();
      } catch {}
    }
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
      if (result) URL.revokeObjectURL(result);
      if (timerRef.current) clearInterval(timerRef.current);

      if (audioRef.current && audioRef.current.state !== "closed") {
        void audioRef.current.close();
      }
    };
  }, [preview, result]);

  function handleFile(selected?: File) {
    if (!selected) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Please select a JPG, PNG, or WEBP image.");
      return;
    }

    if (selected.size > 20 * 1024 * 1024) {
      setError("Image size must be less than 20MB.");
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResult("");
    setError("");
  }

  async function compressImage() {
    if (!file || !preview || processing) return;

    setProcessing(true);
    setProgress(5);
    setResult("");
    setError("");

    const started = Date.now();
    void startHeartbeat();

    try {
      const image = new Image();
      image.src = preview;

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Unable to load image."));
      });

      setProgress(25);

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable.");

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      context.drawImage(image, 0, 0);
      setProgress(55);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (output) => {
            if (output) resolve(output);
            else reject(new Error("Unable to create the image."));
          },
          format,
          quality / 100
        );
      });

      setProgress(80);

      const remaining = 3000 - (Date.now() - started);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      setResult(URL.createObjectURL(blob));
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      await stopHeartbeat();
      setProcessing(false);
    }
  }

  function downloadImage() {
    if (!result || !file) return;

    const extension =
      format === "image/jpeg" ? "jpg" :
      format === "image/png" ? "png" : "webp";

    const link = document.createElement("a");
    link.href = result;
    link.download = `iloveimages-${Date.now()}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const formatName =
    format === "image/jpeg" ? "JPG" :
    format === "image/png" ? "PNG" : "WEBP";

  return (
    <main className="min-h-screen bg-white text-slate-800 px-4 py-10">
      <div className="max-w-3xl mx-auto">

        <header className="text-center mb-9">
          <div className="heart-logo text-5xl mb-3">❤️</div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            I LOVE IMAGES
          </h1>
          <h2 className="text-xl font-bold mt-4 text-slate-800">
            Image Compressor
          </h2>
          <p className="text-slate-500 mt-2">
            Compress your images and download in JPG, PNG, or WEBP format.
          </p>
        </header>

        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xl shadow-slate-200/70 space-y-7">

          <label className="block border-2 border-dashed border-slate-300 rounded-2xl p-9 text-center cursor-pointer hover:border-pink-400 hover:bg-pink-50/40 transition">
            <div className="text-5xl mb-4">📷</div>
            <p className="font-bold text-lg text-slate-800">
              Upload Your Image
            </p>
            <p className="text-sm text-slate-500 mt-2">
              Click here to browse your files
            </p>
            <p className="text-xs text-slate-400 mt-2">
              JPG, PNG, WEBP · Maximum 20MB
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>

          {preview && (
            <div className="space-y-3">
              <p className="font-bold text-slate-800">Image Preview</p>
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <img
                  src={preview}
                  alt="Original image"
                  className="max-h-80 mx-auto object-contain rounded-xl"
                />
              </div>
              <p className="text-xs text-center text-slate-500">
                {file?.name} · {file ? (file.size / 1024 / 1024).toFixed(2) : "0"} MB
              </p>
            </div>
          )}

          <div>
            <p className="font-bold mb-3">Choose Download Format</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { name: "JPG", type: "image/jpeg" },
                { name: "PNG", type: "image/png" },
                { name: "WEBP", type: "image/webp" },
              ].map((item) => (
                <button
                  key={item.type}
                  onClick={() => {
                    setFormat(item.type);
                    setResult("");
                  }}
                  className={`rounded-xl border py-3 font-bold transition ${
                    format === item.type
                      ? "bg-pink-600 border-pink-600 text-white shadow-md shadow-pink-200"
                      : "bg-white border-slate-200 text-slate-700 hover:border-pink-400"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-3">
              <label className="font-bold">Image Quality</label>
              <span className="text-pink-600 font-bold">{quality}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="100"
              value={quality}
              onChange={(e) => {
                setQuality(Number(e.target.value));
                setResult("");
              }}
              className="w-full accent-pink-600"
            />
            <p className="text-xs text-slate-400 mt-2">
              Quality adjustment applies to JPG and WEBP. PNG is lossless.
            </p>
          </div>

          <button
            onClick={compressImage}
            disabled={!file || processing}
            className="w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-40 text-white rounded-xl py-4 font-bold text-lg shadow-lg shadow-pink-200 transition"
          >
            {processing ? "Processing Your Image..." : "Compress Image"}
          </button>

          {processing && (
            <div className="rounded-2xl bg-pink-50 border border-pink-100 p-6 text-center space-y-4">
              <div className="heartbeat-heart text-6xl">❤️</div>
              <h3 className="font-bold text-pink-700">
                Processing Your Image
              </h3>
              <p className="text-sm text-slate-600">
                Please wait while we prepare your image...
              </p>
              <div className="w-full h-3 bg-pink-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-pink-600 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm font-bold text-pink-700">
                {progress}%
              </p>
              <p className="text-xs text-slate-500">
                ♥ Your image is in safe hands
              </p>
            </div>
          )}

          {error && (
            <p className="text-red-600 text-center font-medium">{error}</p>
          )}

          {result && !processing && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center space-y-4">
              <div className="text-4xl">✅</div>
              <h3 className="text-xl font-bold text-green-800">
                Image Ready!
              </h3>
              <p className="text-sm text-slate-600">
                Your image is ready in {formatName} format.
              </p>
              <img
                src={result}
                alt="Processed image"
                className="max-h-72 mx-auto rounded-xl shadow-sm"
              />
              <button
                onClick={downloadImage}
                className="w-full bg-green-600 hover:bg-green-700 text-white rounded-xl py-4 font-bold transition"
              >
                ⬇ Download {formatName}
              </button>
            </div>
          )}
        </section>

        <footer className="text-center text-xs text-slate-400 mt-7">
          © I LOVE IMAGES · Simple, Fast & Secure Image Tools
        </footer>
      </div>

      <style jsx>{`
        .heart-logo {
          display: inline-block;
          filter: drop-shadow(0 5px 7px rgba(236, 72, 153, 0.25));
          animation: logoBeat 1.2s infinite;
        }

        .heartbeat-heart {
          animation: heartbeat 0.9s infinite;
          transform-origin: center;
        }

        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          12% { transform: scale(1.18); }
          24% { transform: scale(1); }
          36% { transform: scale(1.12); }
          48% { transform: scale(1); }
        }

        @keyframes logoBeat {
          0%, 100% { transform: scale(1); }
          15% { transform: scale(1.12); }
          30% { transform: scale(1); }
          45% { transform: scale(1.08); }
          60% { transform: scale(1); }
        }

        @media (prefers-reduced-motion: reduce) {
          .heart-logo, .heartbeat-heart {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
