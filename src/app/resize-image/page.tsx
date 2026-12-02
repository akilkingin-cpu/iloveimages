
"use client";

import { useEffect, useRef, useState } from "react";

type Crop = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export default function ResizeImagePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const [outputWidth, setOutputWidth] = useState(800);
  const [outputHeight, setOutputHeight] = useState(800);

  const [crop, setCrop] = useState<Crop>({
    x: 0,
    y: 0,
    w: 100,
    h: 100,
  });

  const [format, setFormat] = useState("image/jpeg");
  const [quality, setQuality] = useState(90);

  const [result, setResult] = useState("");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef<{
    mode: "move" | "resize";
    startX: number;
    startY: number;
    crop: Crop;
  } | null>(null);

  const audioRef = useRef<AudioContext | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
      if (result) URL.revokeObjectURL(result);

      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
      }

      if (audioRef.current && audioRef.current.state !== "closed") {
        void audioRef.current.close();
      }
    };
  }, [preview, result]);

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
        playThump(ctx, 0, 0.18);
        playThump(ctx, 0.19, 0.12);
      };

      beat();
      heartbeatRef.current = setInterval(beat, 900);
    } catch {
      // Sound unavailable: processing will continue.
    }
  }

  async function stopHeartbeat() {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }

    const ctx = audioRef.current;
    audioRef.current = null;

    if (ctx && ctx.state !== "closed") {
      try {
        await ctx.close();
      } catch {}
    }
  }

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

    const url = URL.createObjectURL(selected);
    const image = new Image();

    image.onload = () => {
      setFile(selected);
      setPreview(url);

      setDimensions({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });

      setOutputWidth(image.naturalWidth);
      setOutputHeight(image.naturalHeight);

      setCrop({ x: 0, y: 0, w: 100, h: 100 });
      setResult("");
      setError("");
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Unable to open this image.");
    };

    image.src = url;
  }

  function startCropDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!stageRef.current || processing) return;

    const target = e.target as HTMLElement;
    const isResize = !!target.closest("[data-crop-handle]");

    dragRef.current = {
      mode: isResize ? "resize" : "move",
      startX: e.clientX,
      startY: e.clientY,
      crop: { ...crop },
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveCrop(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || !stageRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();

    const dx = (e.clientX - dragRef.current.startX) / rect.width * 100;
    const dy = (e.clientY - dragRef.current.startY) / rect.height * 100;

    const original = dragRef.current.crop;

    if (dragRef.current.mode === "move") {
      setCrop({
        ...original,
        x: Math.max(0, Math.min(100 - original.w, original.x + dx)),
        y: Math.max(0, Math.min(100 - original.h, original.y + dy)),
      });
    } else {
      setCrop({
        ...original,
        w: Math.max(5, Math.min(100 - original.x, original.w + dx)),
        h: Math.max(5, Math.min(100 - original.y, original.h + dy)),
      });
    }

    setResult("");
  }

  function stopCropDrag() {
    dragRef.current = null;
  }

  function resetCrop() {
    setCrop({ x: 0, y: 0, w: 100, h: 100 });
    setResult("");
  }

  async function createPreview() {
    if (!preview || !file || processing) return;

    if (
      !Number.isInteger(outputWidth) ||
      !Number.isInteger(outputHeight) ||
      outputWidth < 1 ||
      outputHeight < 1 ||
      outputWidth > 12000 ||
      outputHeight > 12000
    ) {
      setError("Width and Height must be between 1 and 12000 pixels.");
      return;
    }

    const started = Date.now();

    setProcessing(true);
    setProgress(5);
    setStage("Loading your image...");
    setError("");
    setResult("");

    void startHeartbeat();

    try {
      const image = new Image();
      image.src = preview;

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Unable to load image."));
      });

      setProgress(20);
      setStage("Analyzing image dimensions...");

      const sx = (crop.x / 100) * image.naturalWidth;
      const sy = (crop.y / 100) * image.naturalHeight;
      const sw = (crop.w / 100) * image.naturalWidth;
      const sh = (crop.h / 100) * image.naturalHeight;

      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Image processing is unavailable.");
      }

      setProgress(40);
      setStage("Cropping your image...");

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputWidth, outputHeight);
      }

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      context.drawImage(
        image,
        sx,
        sy,
        sw,
        sh,
        0,
        0,
        outputWidth,
        outputHeight
      );

      setProgress(65);
      setStage("Adjusting image dimensions...");

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (output) => {
            if (output) resolve(output);
            else reject(new Error("Unable to create image preview."));
          },
          format,
          quality / 100
        );
      });

      setProgress(85);
      setStage("Optimizing your image...");

      const remaining = 3000 - (Date.now() - started);

      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      setProgress(100);
      setStage("Your image is ready!");

      setResult(URL.createObjectURL(blob));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      await stopHeartbeat();
      setProcessing(false);
    }
  }

  function downloadImage() {
    if (!result) return;

    const extension =
      format === "image/jpeg"
        ? "jpg"
        : format === "image/png"
        ? "png"
        : "webp";

    const link = document.createElement("a");
    link.href = result;
    link.download = `iloveimages-cropped-${Date.now()}.${extension}`;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const formatName =
    format === "image/jpeg"
      ? "JPG"
      : format === "image/png"
      ? "PNG"
      : "WEBP";

  return (
    <main className="min-h-screen bg-white text-slate-800 px-4 py-10">
      <div className="max-w-4xl mx-auto">

        <header className="text-center mb-9">
          <div className="text-5xl mb-3 heart-logo">❤️</div>

          <h1 className="text-3xl sm:text-4xl font-extrabold">
            I LOVE <span className="text-pink-600">IMAGES</span>
          </h1>

          <h2 className="text-xl font-bold mt-4">
            Image Resizer & Cropper
          </h2>

          <p className="text-slate-500 mt-2">
            Crop, resize and preview your images before downloading.
          </p>
        </header>

        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xl shadow-slate-200/70 space-y-7">

          <label className="block border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer hover:border-pink-400 hover:bg-pink-50/40 transition">
            <div className="text-5xl mb-3">📷</div>

            <p className="font-bold text-lg">
              Upload Your Image
            </p>

            <p className="text-sm text-slate-500 mt-2">
              Click to browse JPG, PNG or WEBP
            </p>

            <p className="text-xs text-slate-400 mt-2">
              Maximum file size: 20MB
            </p>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>

          {preview && (
            <>
              <div className="space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <h3 className="font-bold">Crop Your Image</h3>

                  <button
                    onClick={resetCrop}
                    className="text-sm text-pink-600 font-semibold"
                  >
                    Reset Crop
                  </button>
                </div>

                <p className="text-sm text-slate-500">
                  Drag the crop area to move it. Drag the bottom-right
                  corner to resize it.
                </p>

                <div
                  ref={stageRef}
                  className="relative w-full overflow-hidden rounded-xl bg-slate-100 touch-none select-none"
                  onPointerDown={startCropDrag}
                  onPointerMove={moveCrop}
                  onPointerUp={stopCropDrag}
                  onPointerCancel={stopCropDrag}
                >
                  <img
                    src={preview}
                    alt="Crop editor"
                    draggable={false}
                    className="block w-full h-auto pointer-events-none"
                  />

                  <div
                    className="absolute border-2 border-pink-500 cursor-move"
                    style={{
                      left: `${crop.x}%`,
                      top: `${crop.y}%`,
                      width: `${crop.w}%`,
                      height: `${crop.h}%`,
                      boxShadow: "0 0 0 9999px rgba(0,0,0,0.48)",
                    }}
                  >
                    <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                      {Array.from({ length: 9 }).map((_, i) => (
                        <div
                          key={i}
                          className="border border-white/50"
                        />
                      ))}
                    </div>

                    <div
                      data-crop-handle="true"
                      className="absolute -bottom-2 -right-2 w-6 h-6 bg-pink-600 border-2 border-white rounded-full cursor-nwse-resize"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Original Size: {dimensions.width} × {dimensions.height} px
                </p>
              </div>

              <div>
                <h3 className="font-bold mb-4">Output Dimensions</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Width (px)
                    </label>

                    <input
                      type="number"
                      min="1"
                      max="12000"
                      value={outputWidth}
                      onChange={(e) => {
                        setOutputWidth(Number(e.target.value));
                        setResult("");
                      }}
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Height (px)
                    </label>

                    <input
                      type="number"
                      min="1"
                      max="12000"
                      value={outputHeight}
                      onChange={(e) => {
                        setOutputHeight(Number(e.target.value));
                        setResult("");
                      }}
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-400 mt-2">
                  Width and Height can be changed independently.
                </p>
              </div>

              <div>
                <h3 className="font-bold mb-3">Output Format</h3>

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
                          ? "bg-pink-600 border-pink-600 text-white"
                          : "bg-white border-slate-200 hover:border-pink-400"
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>

              {format !== "image/png" && (
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="font-bold">Image Quality</label>
                    <span className="text-pink-600 font-bold">
                      {quality}%
                    </span>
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
                </div>
              )}

              <button
                onClick={createPreview}
                disabled={processing}
                className="w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white rounded-xl py-4 font-bold text-lg shadow-lg shadow-pink-200 transition"
              >
                {processing ? "Preparing Preview..." : "Preview Cropped Image"}
              </button>
            </>
          )}

          {processing && (
            <div className="bg-pink-50 border border-pink-100 rounded-2xl p-7 text-center space-y-5">
              <div className="text-6xl heartbeat-heart">❤️</div>

              <h3 className="font-bold text-xl text-pink-700">
                Processing Your Image
              </h3>

              <p className="text-sm text-slate-600">
                {stage}
              </p>

              <div className="w-full h-3 bg-pink-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-pink-600 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="font-bold text-pink-700">
                {progress}%
              </p>

              <p className="text-xs text-slate-500">
                ♥ I LOVE IMAGES · Preparing your perfect image
              </p>
            </div>
          )}

          {error && (
            <p className="text-red-600 text-center font-medium">
              {error}
            </p>
          )}

          {result && !processing && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-5 space-y-4 text-center">
              <div className="text-4xl">✅</div>

              <h3 className="text-xl font-bold text-green-800">
                Preview Ready!
              </h3>

              <p className="text-sm text-slate-600">
                Final Size: {outputWidth} × {outputHeight} px · {formatName}
              </p>

              <div className="bg-white rounded-xl p-3 border border-green-100">
                <img
                  src={result}
                  alt="Final cropped preview"
                  className="max-h-96 mx-auto object-contain"
                />
              </div>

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
          animation: heartbeat 1.2s infinite;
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

        @media (prefers-reduced-motion: reduce) {
          .heart-logo,
          .heartbeat-heart {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
