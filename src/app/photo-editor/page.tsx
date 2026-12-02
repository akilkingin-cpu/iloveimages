
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Canvas as FabricCanvas,
  FabricImage,
  IText,
  Rect,
  Circle,
  filters,
} from "fabric";

type EditorCanvas = FabricCanvas;

type Adjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
};

const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
};

const buttonClass =
  "rounded-lg border border-[#343943] bg-[#222630] px-3 py-2 text-sm text-gray-200 transition hover:bg-[#343b49] disabled:opacity-40";

export default function PhotoEditorPage() {
  const elementRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<EditorCanvas | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const cropRectRef = useRef<Rect | null>(null);
  const cropStartRef = useRef<{ x: number; y: number } | null>(null);
  const cropModeRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [layers, setLayers] = useState<any[]>([]);
  const [cropMode, setCropMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [mobilePanel, setMobilePanel] = useState("tools");
  const [adjustments, setAdjustments] =
    useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [textValue, setTextValue] = useState("Your Text");
  const [textColor, setTextColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(48);
  const [exportFormat, setExportFormat] = useState<"png" | "jpeg">("png");
  const [status, setStatus] = useState("Ready to edit");

  const refreshLayers = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setLayers(
      canvas.getObjects().map((obj: any, index) => ({
        object: obj,
        index,
        name:
          obj.name ||
          (obj.type === "i-text"
            ? "Text"
            : obj.type === "image"
              ? "Image"
              : obj.type === "rect"
                ? "Rectangle"
                : obj.type === "circle"
                  ? "Circle"
                  : "Layer"),
      }))
    );
  }, []);

  const saveHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const snapshot = JSON.stringify(canvas.toJSON(["name"]));
    const current = historyRef.current;
    const index = historyIndexRef.current;

    if (current[index] === snapshot) return;

    historyRef.current = current.slice(0, index + 1);
    historyRef.current.push(snapshot);
    historyIndexRef.current = historyRef.current.length - 1;
  }, []);

  const updateSelected = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setSelected(canvas.getActiveObject() || null);
    refreshLayers();
  }, [refreshLayers]);

  useEffect(() => {
    if (!elementRef.current || canvasRef.current) return;

    const canvas = new FabricCanvas(elementRef.current, {
      width: 1100,
      height: 680,
      backgroundColor: "#171a21",
      preserveObjectStacking: true,
      selection: true,
    });

    canvasRef.current = canvas;

    canvas.on("selection:created", updateSelected);
    canvas.on("selection:updated", updateSelected);
    canvas.on("selection:cleared", updateSelected);
    canvas.on("object:modified", () => {
      saveHistory();
      updateSelected();
    });
    canvas.on("object:added", refreshLayers);
    canvas.on("object:removed", refreshLayers);

    const onCropDown = (event: any) => {
      if (!cropModeRef.current) return;

      const point = canvas.getPointer(event.e);
      cropStartRef.current = { x: point.x, y: point.y };

      if (cropRectRef.current) {
        canvas.remove(cropRectRef.current);
      }

      const cropRect = new Rect({
        left: point.x,
        top: point.y,
        width: 1,
        height: 1,
        fill: "rgba(255,255,255,0.08)",
        stroke: "#ff477e",
        strokeWidth: 2,
        strokeDashArray: [8, 5],
        selectable: false,
        evented: false,
        excludeFromExport: true,
      });

      cropRectRef.current = cropRect;
      canvas.add(cropRect);
      canvas.requestRenderAll();
    };

    const onCropMove = (event: any) => {
      if (!cropModeRef.current || !cropStartRef.current) return;

      const point = canvas.getPointer(event.e);
      const start = cropStartRef.current;
      const rect = cropRectRef.current;

      if (!rect) return;

      rect.set({
        left: Math.min(start.x, point.x),
        top: Math.min(start.y, point.y),
        width: Math.abs(point.x - start.x),
        height: Math.abs(point.y - start.y),
      });

      canvas.requestRenderAll();
    };

    const onCropUp = () => {
      cropStartRef.current = null;
    };

    canvas.on("mouse:down", onCropDown);
    canvas.on("mouse:move", onCropMove);
    canvas.on("mouse:up", onCropUp);

    historyRef.current = [JSON.stringify(canvas.toJSON(["name"]))];
    historyIndexRef.current = 0;

    setReady(true);

    return () => {
      canvas.dispose();
      canvasRef.current = null;
    };
  }, [refreshLayers, saveHistory, updateSelected]);

  const finishCropMode = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    cropModeRef.current = false;
    setCropMode(false);
    canvas.selection = true;

    if (cropRectRef.current) {
      canvas.remove(cropRectRef.current);
      cropRectRef.current = null;
    }

    canvas.requestRenderAll();
  };

  const addImage = async (file: File) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!file.type.startsWith("image/")) {
      setStatus("Please select an image file");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setStatus("Image must be smaller than 20 MB");
      return;
    }

    try {
      setStatus("Loading image...");
      const url = URL.createObjectURL(file);
      const image = await FabricImage.fromURL(url);
      URL.revokeObjectURL(url);

      const maxWidth = canvas.getWidth() * 0.88;
      const maxHeight = canvas.getHeight() * 0.88;
      const scale = Math.min(
        maxWidth / (image.width || 1),
        maxHeight / (image.height || 1),
        1
      );

      image.set({
        left: (canvas.getWidth() - (image.width || 1) * scale) / 2,
        top: (canvas.getHeight() - (image.height || 1) * scale) / 2,
        scaleX: scale,
        scaleY: scale,
        name: "Photo",
        selectable: true,
      });

      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();

      setHasPhoto(true);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      saveHistory();
      updateSelected();
      setStatus("Photo added successfully");
    } catch {
      setStatus("Could not load this image");
    }
  };

  const addText = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const text = new IText(textValue || "Your Text", {
      left: 300,
      top: 250,
      fontSize,
      fill: textColor,
      fontFamily: "Arial",
      fontWeight: "bold",
      name: "Text",
      editable: true,
      cornerColor: "#ff477e",
      borderColor: "#ff477e",
      transparentCorners: false,
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
    saveHistory();
    updateSelected();
    setStatus("Text added");
  };

  const addShape = (type: "rect" | "circle") => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const shape =
      type === "rect"
        ? new Rect({
            left: 350,
            top: 250,
            width: 180,
            height: 120,
            fill: "rgba(255,71,126,0.25)",
            stroke: "#ff477e",
            strokeWidth: 3,
            name: "Rectangle",
          })
        : new Circle({
            left: 350,
            top: 250,
            radius: 70,
            fill: "rgba(255,71,126,0.25)",
            stroke: "#ff477e",
            strokeWidth: 3,
            name: "Circle",
          });

    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.requestRenderAll();
    saveHistory();
    updateSelected();
  };

  const addLogo = async (file: File) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const url = URL.createObjectURL(file);
      const image = await FabricImage.fromURL(url);
      URL.revokeObjectURL(url);

      image.scaleToWidth(Math.min(180, canvas.getWidth() / 3));
      image.set({
        left: 40,
        top: 40,
        name: "Logo",
      });

      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
      saveHistory();
      updateSelected();
      setStatus("Logo added");
    } catch {
      setStatus("Logo could not be loaded");
    }
  };

  const updateAdjustment = (
    key: keyof Adjustments,
    value: number
  ) => {
    const next = { ...adjustments, [key]: value };
    setAdjustments(next);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const active = canvas.getActiveObject() as any;
    let image = active?.type === "image" ? active : null;

    if (!image) {
      image = canvas.getObjects().find((obj: any) => obj.type === "image");
    }

    if (!image) {
      setStatus("Select a photo layer first");
      return;
    }

    const imageFilters: any[] = [];

    if (next.brightness !== 0) {
      imageFilters.push(
        new filters.Brightness({ brightness: next.brightness / 100 })
      );
    }

    if (next.contrast !== 0) {
      imageFilters.push(
        new filters.Contrast({ contrast: next.contrast / 100 })
      );
    }

    if (next.saturation !== 0) {
      imageFilters.push(
        new filters.Saturation({ saturation: next.saturation / 100 })
      );
    }

    if (next.blur > 0) {
      imageFilters.push(
        new filters.Blur({ blur: next.blur / 100 })
      );
    }

    image.filters = imageFilters;
    image.applyFilters();
    canvas.requestRenderAll();
    setStatus("Adjustments applied");
  };

  const rotate = () => {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject() as any;
    if (!canvas || !object) {
      setStatus("Select a layer first");
      return;
    }

    object.rotate(((object.angle || 0) + 90) % 360);
    canvas.requestRenderAll();
    saveHistory();
  };

  const flip = () => {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject() as any;
    if (!canvas || !object) {
      setStatus("Select a layer first");
      return;
    }

    object.set("flipX", !object.flipX);
    canvas.requestRenderAll();
    saveHistory();
  };

  const deleteSelected = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const object = canvas.getActiveObject();
    if (!object) return;

    canvas.remove(object);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    saveHistory();
    updateSelected();
    setStatus("Layer deleted");
  };

  const changeLayerOrder = (direction: "up" | "down") => {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject();
    if (!canvas || !object) return;

    if (direction === "up") canvas.bringObjectForward(object);
    else canvas.sendObjectBackwards(object);

    canvas.requestRenderAll();
    saveHistory();
    refreshLayers();
  };

  const applyCrop = async () => {
    const canvas = canvasRef.current;
    const rect = cropRectRef.current;

    if (!canvas || !rect || rect.width < 10 || rect.height < 10) {
      setStatus("Draw a crop area on the photo first");
      return;
    }

    const left = Math.max(0, rect.left || 0);
    const top = Math.max(0, rect.top || 0);
    const width = Math.min(rect.width || 0, canvas.getWidth() - left);
    const height = Math.min(rect.height || 0, canvas.getHeight() - top);

    try {
      canvas.remove(rect);
      cropRectRef.current = null;

      const cropped = canvas.toDataURL({
        format: "png",
        left,
        top,
        width,
        height,
        multiplier: 1,
      });

      const image = await FabricImage.fromURL(cropped);

      canvas.clear();
      canvas.setDimensions({ width, height });
      canvas.backgroundColor = "#171a21";

      image.set({
        left: 0,
        top: 0,
        scaleX: 1,
        scaleY: 1,
        name: "Cropped Photo",
      });

      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();

      finishCropMode();
      saveHistory();
      updateSelected();
      setStatus("Crop applied");
    } catch {
      finishCropMode();
      setStatus("Crop failed. Please try again.");
    }
  };

  const startCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    cropModeRef.current = true;
    setCropMode(true);
    canvas.selection = false;
    canvas.discardActiveObject();
    setSelected(null);
    setStatus("Drag over the canvas to select crop area");
  };

  const undo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || historyIndexRef.current <= 0) return;

    historyIndexRef.current -= 1;
    const snapshot = historyRef.current[historyIndexRef.current];

    await canvas.loadFromJSON(JSON.parse(snapshot));
    canvas.requestRenderAll();
    updateSelected();
    setHasPhoto(canvas.getObjects().some((obj: any) => obj.type === "image"));
    setStatus("Undo");
  };

  const redo = async () => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      historyIndexRef.current >= historyRef.current.length - 1
    ) return;

    historyIndexRef.current += 1;
    const snapshot = historyRef.current[historyIndexRef.current];

    await canvas.loadFromJSON(JSON.parse(snapshot));
    canvas.requestRenderAll();
    updateSelected();
    setHasPhoto(canvas.getObjects().some((obj: any) => obj.type === "image"));
    setStatus("Redo");
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const data = canvas.toDataURL({
      format: exportFormat,
      quality: 1,
      multiplier: 2,
    });

    const link = document.createElement("a");
    link.href = data;
    link.download = `i-love-images-edited.${exportFormat === "jpeg" ? "jpg" : "png"}`;
    link.click();

    setStatus("Export downloaded");
  };

  const changeZoom = (value: number) => {
    setZoom(value);
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setZoom(value / 100);
    canvas.requestRenderAll();
  };

  const updateObjectColor = (value: string) => {
    setTextColor(value);
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject() as any;

    if (object && object.type === "i-text") {
      object.set("fill", value);
      canvas?.requestRenderAll();
      saveHistory();
    }
  };

  const updateObjectFontSize = (value: number) => {
    setFontSize(value);
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject() as any;

    if (object && object.type === "i-text") {
      object.set("fontSize", value);
      canvas?.requestRenderAll();
      saveHistory();
    }
  };

  const changeTextContent = (value: string) => {
    setTextValue(value);
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject() as any;

    if (object && object.type === "i-text") {
      object.set("text", value);
      canvas?.requestRenderAll();
      saveHistory();
    }
  };

  const clearEditor = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!window.confirm("Clear the entire canvas?")) return;

    canvas.clear();
    canvas.backgroundColor = "#171a21";
    canvas.setDimensions({ width: 1100, height: 680 });
    canvas.requestRenderAll();

    setHasPhoto(false);
    setSelected(null);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    finishCropMode();
    saveHistory();
    updateSelected();
    setStatus("Canvas cleared");
  };

  const ToolButton = ({
    icon,
    label,
    onClick,
  }: {
    icon: string;
    label: string;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      title={label}
      className="flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border border-transparent bg-[#20242d] px-2 text-gray-300 transition hover:border-pink-500/50 hover:bg-[#303541] hover:text-white"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-[11px]">{label}</span>
    </button>
  );

  return (
    <main className="min-h-screen bg-[#101217] text-gray-100">
      <header className="sticky top-0 z-30 border-b border-[#2d323d] bg-[#171a21]">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-3 py-2 md:px-5">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-red-600 text-xl shadow-lg shadow-pink-500/20">
              ♥
            </div>
            <div>
              <div className="text-base font-black tracking-wide">
                I LOVE <span className="text-pink-400">IMAGES</span>
              </div>
              <div className="text-[10px] tracking-[3px] text-gray-500">
                PROFESSIONAL PHOTO STUDIO
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button className={buttonClass} onClick={undo}>↶ Undo</button>
            <button className={buttonClass} onClick={redo}>↷ Redo</button>
            <button className={buttonClass} onClick={() => changeZoom(100)}>100%</button>
            <button
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-pink-500"
              onClick={download}
              disabled={!hasPhoto}
            >
              ↓ Export
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-8 items-center justify-between border-b border-[#292e38] bg-[#14171d] px-4 text-xs text-gray-400">
        <span>{status}</span>
        <span>{ready ? "● Editor Ready" : "Loading Editor..."}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 p-3 lg:grid-cols-[76px_minmax(0,1fr)_300px]">
        <aside className="order-2 grid grid-cols-4 gap-2 rounded-xl border border-[#2c313b] bg-[#191d25] p-2 sm:grid-cols-6 lg:order-1 lg:flex lg:flex-col">
          <ToolButton icon="＋" label="Photo" onClick={() => uploadRef.current?.click()} />
          <ToolButton icon="T" label="Text" onClick={addText} />
          <ToolButton icon="▭" label="Rectangle" onClick={() => addShape("rect")} />
          <ToolButton icon="◯" label="Circle" onClick={() => addShape("circle")} />
          <ToolButton icon="◩" label="Logo" onClick={() => logoRef.current?.click()} />
          <ToolButton icon="✂" label="Crop" onClick={startCrop} />
          <ToolButton icon="↻" label="Rotate" onClick={rotate} />
          <ToolButton icon="⇋" label="Flip" onClick={flip} />
          <ToolButton icon="⌫" label="Delete" onClick={deleteSelected} />
          <ToolButton icon="⇧" label="Layer Up" onClick={() => changeLayerOrder("up")} />
          <ToolButton icon="⇩" label="Layer Down" onClick={() => changeLayerOrder("down")} />
          <ToolButton icon="⌧" label="Clear" onClick={clearEditor} />
        </aside>

        <section className="order-1 flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#303540] bg-[#191d25] lg:order-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#303540] px-3 py-3">
            <div>
              <div className="text-sm font-semibold">Canvas Workspace</div>
              <div className="text-[11px] text-gray-500">
                Select • Move • Resize • Edit
              </div>
            </div>
            <div className="flex items-center gap-2">
              {cropMode && (
                <>
                  <button className="rounded-lg bg-pink-600 px-3 py-2 text-xs font-bold" onClick={applyCrop}>
                    Apply Crop
                  </button>
                  <button className={buttonClass} onClick={finishCropMode}>
                    Cancel
                  </button>
                </>
              )}
              <span className="text-xs text-gray-400">{zoom}%</span>
            </div>
          </div>

          <div className="flex min-h-[420px] flex-1 items-center justify-center overflow-auto bg-[#0e1015] p-3 md:min-h-[600px]">
            <div className="w-full max-w-[1100px] overflow-hidden rounded-lg border border-[#343943] shadow-2xl">
              <canvas ref={elementRef} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#303540] bg-[#171a21] px-3 py-3">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>Zoom</span>
              <input
                type="range"
                min="50"
                max="150"
                value={zoom}
                onChange={(e) => changeZoom(Number(e.target.value))}
                className="w-28 accent-pink-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as "png" | "jpeg")}
                className="rounded-lg border border-[#343943] bg-[#222630] px-3 py-2 text-xs"
              >
                <option value="png">PNG</option>
                <option value="jpeg">JPG</option>
              </select>
              <button
                onClick={download}
                disabled={!hasPhoto}
                className="rounded-lg bg-pink-600 px-4 py-2 text-xs font-bold hover:bg-pink-500 disabled:opacity-40"
              >
                Download Image
              </button>
            </div>
          </div>
        </section>

        <aside className="order-3 min-w-0 space-y-3">
          <div className="rounded-xl border border-[#303540] bg-[#191d25] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">Properties</h2>
              <span className="text-xs text-pink-400">Inspector</span>
            </div>

            <div className="mb-4 rounded-lg bg-[#222630] p-3">
              <div className="mb-2 text-xs text-gray-400">Selected Layer</div>
              <div className="truncate text-sm font-semibold">
                {selected ? selected.name || selected.type : "No layer selected"}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-xs text-gray-400">Text Content</label>
                <input
                  value={textValue}
                  onChange={(e) => changeTextContent(e.target.value)}
                  className="w-full rounded-lg border border-[#343943] bg-[#222630] px-3 py-2 text-sm outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs text-gray-400">Text Size: {fontSize}px</label>
                <input
                  type="range"
                  min="12"
                  max="150"
                  value={fontSize}
                  onChange={(e) => updateObjectFontSize(Number(e.target.value))}
                  className="w-full accent-pink-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs text-gray-400">Text Color</label>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => updateObjectColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-[#343943] bg-[#222630] p-1"
                />
              </div>

              <button
                onClick={addText}
                className="w-full rounded-lg bg-pink-600 px-3 py-3 text-sm font-bold hover:bg-pink-500"
              >
                + Add New Text
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#303540] bg-[#191d25] p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Image Adjustments</h2>
              <button
                className="text-xs text-pink-400"
                onClick={() => {
                  setAdjustments(DEFAULT_ADJUSTMENTS);
                  Object.entries(DEFAULT_ADJUSTMENTS).forEach(([key, value]) => {
                    updateAdjustment(key as keyof Adjustments, value);
                  });
                }}
              >
                Reset
              </button>
            </div>

            {(
              [
                ["brightness", "Brightness", -100, 100],
                ["contrast", "Contrast", -100, 100],
                ["saturation", "Saturation", -100, 100],
                ["blur", "Blur", 0, 100],
              ] as const
            ).map(([key, label, min, max]) => (
              <div key={key} className="mb-4">
                <div className="mb-2 flex justify-between text-xs">
                  <label className="text-gray-300">{label}</label>
                  <span className="text-gray-500">{adjustments[key]}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={adjustments[key]}
                  onChange={(e) => updateAdjustment(key, Number(e.target.value))}
                  className="w-full accent-pink-500"
                />
              </div>
            ))}
            <p className="mt-2 text-[11px] leading-5 text-gray-500">
              Select a photo layer to adjust its appearance.
            </p>
          </div>

          <div className="rounded-xl border border-[#303540] bg-[#191d25] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">Layers</h2>
              <span className="text-xs text-gray-500">{layers.length} items</span>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto">
              {layers.length === 0 && (
                <p className="rounded-lg bg-[#222630] p-3 text-xs text-gray-500">
                  Add a photo or an object to begin.
                </p>
              )}

              {layers.map((layer) => (
                <button
                  key={layer.index}
                  onClick={() => {
                    const canvas = canvasRef.current;
                    if (!canvas) return;
                    canvas.setActiveObject(layer.object);
                    canvas.requestRenderAll();
                    updateSelected();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left text-xs transition ${
                    selected === layer.object
                      ? "border-pink-500 bg-pink-500/10 text-white"
                      : "border-[#343943] bg-[#222630] text-gray-300 hover:bg-[#303541]"
                  }`}
                >
                  <span className="truncate">{layer.name}</span>
                  <span className="text-gray-500">◇</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#303540] bg-[#191d25] p-4">
            <h2 className="mb-3 font-bold">Export Settings</h2>
            <label className="mb-2 block text-xs text-gray-400">File Format</label>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as "png" | "jpeg")}
              className="mb-3 w-full rounded-lg border border-[#343943] bg-[#222630] px-3 py-3 text-sm"
            >
              <option value="png">PNG — Best quality</option>
              <option value="jpeg">JPG — Smaller file</option>
            </select>
            <button
              onClick={download}
              disabled={!hasPhoto}
              className="w-full rounded-lg bg-gradient-to-r from-pink-600 to-red-600 px-4 py-3 text-sm font-bold shadow-lg shadow-pink-600/10 hover:brightness-110 disabled:opacity-40"
            >
              ↓ Export Final Image
            </button>
          </div>
        </aside>
      </div>

      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) addImage(file);
          e.currentTarget.value = "";
        }}
      />

      <input
        ref={logoRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) addLogo(file);
          e.currentTarget.value = "";
        }}
      />

      <div className="border-t border-[#292e38] bg-[#171a21] px-4 py-4 text-center text-xs text-gray-500">
        ♥ I LOVE IMAGES · Professional Photo Editing Studio · © 2026
      </div>
    </main>
  );
}
