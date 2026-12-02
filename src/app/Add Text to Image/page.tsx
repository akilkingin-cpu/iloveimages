
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export default function AddTextToImage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [text, setText] = useState("Your Text Here");
  const [color, setColor] = useState("#ffffff");
  const [size, setSize] = useState(52);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [font, setFont] = useState("Arial");
  const [bold, setBold] = useState(true);
  const [outline, setOutline] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const maxWidth = 1200;
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    if (text.trim()) {
      const fontSize = Math.max(12, size * scale);
      ctx.font = `${bold ? "bold " : ""}${fontSize}px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      const textX = canvas.width * (x / 100);
      const textY = canvas.height * (y / 100);

      if (outline) {
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.lineWidth = Math.max(2, fontSize / 12);
        ctx.strokeText(text, textX, textY);
      }

      ctx.fillStyle = color;
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 5;
      ctx.fillText(text, textX, textY);
      ctx.shadowBlur = 0;
    }
  }, [text, color, size, x, y, font, bold, outline]);

  function uploadImage(file?: File) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setStatus("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setStatus("Image must be smaller than 15 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        imageRef.current = image;
        setFileName(file.name);
        setStatus("Image loaded successfully.");
      };
      image.onerror = () => setStatus("Could not open this image.");
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function downloadImage() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!imageRef.current) {
      setStatus("Please upload an image first.");
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        setStatus("Could not create image. Please try again.");
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "i-love-images-text.png";
      link.click();
      URL.revokeObjectURL(url);
      setStatus("Your image download has started.");
    }, "image/png");
  }

  function resetText() {
    setText("Your Text Here");
    setColor("#ffffff");
    setSize(52);
    setX(50);
    setY(50);
    setFont("Arial");
    setBold(true);
    setOutline(true);
  }

  return (
    <main className="editor-page">
      <header className="editor-header">
        <Link href="/" className="brand">
          <span className="brand-heart">♥</span>
          <span><b>I LOVE</b> IMAGES</span>
        </Link>
        <Link href="/" className="back-link">← Back to Home</Link>
      </header>

      <section className="intro">
        <span className="eyebrow">✦ CREATIVE IMAGE STUDIO</span>
        <h1>Add Text to <span>Image</span></h1>
        <p>Add stylish text, captions, names and quotes to your photos.</p>
      </section>

      <section className="workspace">
        <div className="preview-panel">
          <div className="panel-heading">
            <div>
              <h2>Live Preview</h2>
              <p>{fileName || "Upload an image to start editing"}</p>
            </div>
            <span className="live-label">● LIVE</span>
          </div>

          <div className="canvas-area">
            {imageRef.current ? (
              <canvas ref={canvasRef} />
            ) : (
              <div className="upload-empty">
                <div className="upload-icon">▧</div>
                <h3>Your image preview appears here</h3>
                <p>Upload a photo to start adding text</p>
                <label className="upload-button">
                  Choose Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => uploadImage(e.target.files?.[0])}
                    hidden
                  />
                </label>
              </div>
            )}
          </div>

          {imageRef.current && (
            <label className="change-image">
              Change Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(e) => uploadImage(e.target.files?.[0])}
              />
            </label>
          )}
        </div>

        <aside className="controls-panel">
          <div className="panel-heading">
            <div>
              <h2>Text Settings</h2>
              <p>Customize your text</p>
            </div>
            <span className="settings-icon">⚙</span>
          </div>

          <label className="field-label">YOUR TEXT</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your text here..."
            rows={3}
          />

          <label className="field-label">FONT STYLE</label>
          <select value={font} onChange={(e) => setFont(e.target.value)}>
            <option value="Arial">Arial</option>
            <option value="Georgia">Georgia</option>
            <option value="Verdana">Verdana</option>
            <option value="Impact">Impact</option>
            <option value="cursive">Cursive</option>
            <option value="monospace">Monospace</option>
          </select>

          <div className="option-row">
            <label className="field-label">TEXT COLOR</label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </div>

          <label className="field-label">TEXT SIZE — {size}px</label>
          <input
            type="range"
            min="12"
            max="120"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />

          <label className="field-label">HORIZONTAL POSITION — {x}%</label>
          <input
            type="range"
            min="0"
            max="100"
            value={x}
            onChange={(e) => setX(Number(e.target.value))}
          />

          <label className="field-label">VERTICAL POSITION — {y}%</label>
          <input
            type="range"
            min="0"
            max="100"
            value={y}
            onChange={(e) => setY(Number(e.target.value))}
          />

          <div className="toggle-row">
            <label>
              <input
                type="checkbox"
                checked={bold}
                onChange={(e) => setBold(e.target.checked)}
              />
              Bold text
            </label>
            <label>
              <input
                type="checkbox"
                checked={outline}
                onChange={(e) => setOutline(e.target.checked)}
              />
              Text outline
            </label>
          </div>

          <button className="reset-button" onClick={resetText}>
            ↺ Reset Text Settings
          </button>

          <button
            className="download-button"
            onClick={downloadImage}
            disabled={!imageRef.current}
          >
            ↓ Download Image
          </button>

          {status && <p className="status-message">{status}</p>}
          <p className="privacy-note">🔒 Your photo is processed in your browser.</p>
        </aside>
      </section>

      <style jsx>{`
        .editor-page {
          min-height: 100vh;
          background: #f5f8ff;
          color: #14213d;
          padding-bottom: 70px;
          font-family: Arial, sans-serif;
        }
        .editor-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 18px 6%;
          background: white;
          border-bottom: 1px solid #e8edf6;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #111827;
          font-size: 23px;
          font-weight: 950;
          font-style: italic;
        }
        .brand b, .brand-heart { color: #ed1c32; }
        .brand-heart { font-size: 36px; animation: beat 1s infinite; }
        .back-link { color: #1769db; font-weight: 800; font-size: 14px; }
        .intro { text-align: center; padding: 45px 15px 28px; }
        .eyebrow { color: #1769db; font-weight: 900; font-size: 12px; letter-spacing: 1.5px; }
        .intro h1 { font-size: clamp(34px,5vw,48px); margin: 12px 0; font-weight: 950; }
        .intro h1 span { color: #1769db; }
        .intro p { color: #64748b; }
        .workspace {
          width: min(1250px,92%);
          margin: 15px auto;
          display: grid;
          grid-template-columns: minmax(0,1.5fr) minmax(300px,.8fr);
          gap: 22px;
          align-items: start;
        }
        .preview-panel, .controls-panel {
          background: white;
          border: 1px solid #e7edf6;
          border-radius: 22px;
          padding: 22px;
          box-shadow: 0 12px 35px #1725540a;
        }
        .panel-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:20px; }
        .panel-heading h2 { margin:0 0 6px; font-size:19px; }
        .panel-heading p { margin:0; color:#8490a5; font-size:12px; overflow-wrap:anywhere; }
        .live-label { color:#07975b; font-size:11px; font-weight:900; }
        .canvas-area {
          min-height:430px;
          display:flex;
          justify-content:center;
          align-items:center;
          background-color:#f0f3f9;
          background-image:linear-gradient(45deg,#e4e9f1 25%,transparent 25%),linear-gradient(-45deg,#e4e9f1 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e4e9f1 75%),linear-gradient(-45deg,transparent 75%,#e4e9f1 75%);
          background-size:24px 24px;
          background-position:0 0,0 12px,12px -12px,-12px 0;
          border-radius:15px;
          overflow:hidden;
          padding:15px;
        }
        canvas { max-width:100%; max-height:650px; object-fit:contain; display:block; }
        .upload-empty { text-align:center; padding:40px 15px; }
        .upload-icon { font-size:55px; color:#1769db; }
        .upload-empty h3 { font-size:18px; }
        .upload-empty p { color:#8792a5; font-size:13px; }
        .upload-button, .change-image {
          display:inline-block;
          margin-top:15px;
          padding:12px 22px;
          background:#1769db;
          color:white;
          border-radius:30px;
          font-weight:800;
          font-size:13px;
          cursor:pointer;
        }
        .change-image { border:0; }
        .settings-icon { color:#1769db; font-size:22px; }
        .field-label { display:block; margin:18px 0 9px; color:#34445f; font-size:11px; font-weight:900; letter-spacing:.7px; }
        textarea, select {
          width:100%;
          border:1px solid #dce4ef;
          border-radius:11px;
          padding:12px;
          outline:none;
          background:#fbfcff;
          color:#17243b;
          font-size:14px;
        }
        textarea:focus, select:focus { border-color:#1769db; }
        input[type="range"] { width:100%; accent-color:#1769db; cursor:pointer; }
        .option-row { display:flex; align-items:center; justify-content:space-between; }
        input[type="color"] { width:43px; height:32px; border:0; background:transparent; cursor:pointer; }
        .toggle-row { display:flex; gap:16px; flex-wrap:wrap; margin-top:22px; }
        .toggle-row label { font-size:12px; font-weight:700; color:#52617a; display:flex; gap:6px; align-items:center; }
        .toggle-row input { accent-color:#1769db; }
        .reset-button, .download-button {
          width:100%;
          padding:14px;
          border-radius:12px;
          margin-top:15px;
          font-size:13px;
          font-weight:900;
          cursor:pointer;
        }
        .reset-button { border:1px solid #dce4ef; background:white; color:#334155; }
        .download-button { border:0; background:linear-gradient(100deg,#1769db,#0750b8); color:white; box-shadow:0 8px 18px #1769db35; }
        .download-button:disabled { opacity:.45; cursor:not-allowed; }
        .status-message { color:#087b4b; font-size:12px; line-height:1.5; }
        .privacy-note { color:#8290a4; font-size:11px; text-align:center; margin-top:17px; }
        @keyframes beat { 0%,100%{transform:scale(1)} 15%{transform:scale(1.2)} 30%{transform:scale(1)} 45%{transform:scale(1.12)} 60%{transform:scale(1)} }
        @media(max-width:800px) {
          .workspace { grid-template-columns:1fr; }
          .canvas-area { min-height:280px; }
        }
        @media(max-width:480px) {
          .editor-header { padding:15px 4%; }
          .brand { font-size:17px; }
          .brand-heart { font-size:28px; }
          .back-link { font-size:12px; }
          .preview-panel, .controls-panel { padding:15px; }
        }
      `}</style>
    </main>
  );
}
