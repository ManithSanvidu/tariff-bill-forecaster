"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Flashlight,
  Upload,
  Check,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

interface MeterScannerProps {
  previousReading?: number;
  daysSinceLastReading?: number;
  maxDailyJumpKwh?: number;
  onConfirmReading: (reading: number) => void;
}

function preprocessCanvasToGrayscaleAndThreshold(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // 1. Grayscale + contrast boost
  let sum = 0;
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.min(255, Math.max(0, (lum - 128) * 1.4 + 128));
    gray[p] = boosted;
    sum += boosted;
  }

  // 2. Simple adaptive-style threshold around local/global mean
  const mean = sum / gray.length;
  const threshold = mean * 0.92;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const val = gray[p] > threshold ? 255 : 0;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
  }

  ctx.putImageData(imageData, 0, 0);
}

export default function MeterScanner({
  previousReading,
  daysSinceLastReading = 1,
  maxDailyJumpKwh = 50,
  onConfirmReading,
}: MeterScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [detectedValue, setDetectedValue] = useState<string>("");
  const [ocrSource, setOcrSource] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = async () => {
    setOcrError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      const track = stream.getVideoTracks()[0];
      const capabilities = track?.getCapabilities?.() as
        | (MediaTrackCapabilities & { torch?: boolean })
        | undefined;
      setTorchSupported(Boolean(capabilities?.torch));
      setCameraActive(true);
    } catch {
      setOcrError(
        "Camera access unavailable. Use the file upload option below."
      );
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const runOcrOnCanvas = async (canvas: HTMLCanvasElement) => {
    setIsProcessing(true);
    setOcrError(null);
    setOcrSource(null);

    try {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        preprocessCanvasToGrayscaleAndThreshold(
          ctx,
          canvas.width,
          canvas.height
        );
      }

      // 1. Client-side Tesseract.js (works offline)
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      await worker.setParameters({
        tessedit_char_whitelist: "0123456789.",
      });
      const {
        data: { text },
      } = await worker.recognize(canvas);
      await worker.terminate();

      const match = text.match(/\d+(?:\.\d+)?/);
      if (match) {
        setDetectedValue(match[0]);
        setOcrSource("On-device OCR (Offline-ready)");
        return;
      }

      // 2. Server-side fallback when online
      if (navigator.onLine) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png")
        );
        if (blob) {
          const formData = new FormData();
          formData.append("file", blob, "meter-roi.png");
          const res = await fetch("/api/ocr/meter", {
            method: "POST",
            body: formData,
          });
          if (res.ok) {
            const data = await res.json();
            if (data.reading !== null && data.reading !== undefined) {
              setDetectedValue(String(data.reading));
              setOcrSource("Server OCR (OpenCV + Tesseract)");
              return;
            }
          }
        }
      }

      setOcrError("Could not detect digits clearly. Please enter manually.");
    } catch {
      setOcrError("OCR processing failed. Please enter the reading manually.");
    } finally {
      setIsProcessing(false);
    }
  };

  const captureRoiFromVideo = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;

    // Crop to center ROI box (70% width, 24% height)
    const roiW = Math.floor(vw * 0.7);
    const roiH = Math.floor(vh * 0.24);
    const roiX = Math.floor((vw - roiW) / 2);
    const roiY = Math.floor((vh - roiH) / 2);

    canvas.width = roiW;
    canvas.height = roiH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, roiX, roiY, roiW, roiH, 0, 0, roiW, roiH);
    await runOcrOnCanvas(canvas);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canvasRef.current) return;

    const img = new Image();
    img.onload = async () => {
      const canvas = canvasRef.current!;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      await runOcrOnCanvas(canvas);
    };
    img.src = URL.createObjectURL(file);
  };

  // Validation & Guardrails
  const parsed = parseFloat(detectedValue);
  const isValidNumber = !Number.isNaN(parsed) && parsed >= 0;
  const isLowerThanPrevious =
    isValidNumber &&
    previousReading !== undefined &&
    parsed < previousReading;
  const dailyJump =
    isValidNumber && previousReading !== undefined && daysSinceLastReading > 0
      ? (parsed - previousReading) / daysSinceLastReading
      : 0;
  const isAbnormallyHigh =
    isValidNumber &&
    previousReading !== undefined &&
    dailyJump > maxDailyJumpKwh;

  return (
    <div className="rounded-2xl border border-[#141A17]/10 bg-white p-4 sm:p-6 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#141A17]">
          Camera Meter Scanner
        </h3>
        <div className="flex items-center gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2922] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F2922]/90"
            >
              <Camera className="w-4 h-4" />
              Open Camera
            </button>
          ) : (
            <>
              {torchSupported && (
                <button
                  type="button"
                  onClick={toggleTorch}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                    torchOn
                      ? "bg-amber-100 border-amber-400 text-amber-900"
                      : "border-[#141A17]/20 text-[#141A17]"
                  }`}
                >
                  <Flashlight className="w-3.5 h-3.5" />
                  {torchOn ? "Torch On" : "Torch"}
                </button>
              )}
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg border border-[#141A17]/20 px-2.5 py-1.5 text-xs font-medium text-[#141A17]"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>

      {cameraActive && (
        <div className="relative overflow-hidden rounded-xl bg-black aspect-video">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {/* ROI Alignment Guide */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-[70%] h-[24%] rounded-lg border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-end justify-center pb-1">
              <span className="text-[10px] font-medium text-emerald-300 bg-black/60 px-2 py-0.5 rounded">
                Align meter digits inside box
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={captureRoiFromVideo}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500 px-5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-emerald-600 disabled:opacity-50"
          >
            {isProcessing ? "Scanning..." : "Capture & Read"}
          </button>
        </div>
      )}

      {/* Manual File Upload Fallback */}
      <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#141A17]/25 p-3 text-xs text-[#141A17]/70 cursor-pointer hover:bg-[#F6F5F0]">
        <Upload className="w-4 h-4" />
        <span>Upload or take meter photo</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="hidden"
        />
      </label>

      <canvas ref={canvasRef} className="hidden" />

      {isProcessing && (
        <div className="flex items-center gap-2 text-xs text-[#0F2922]">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>Running OCR on meter region...</span>
        </div>
      )}

      {ocrError && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {ocrError}
        </p>
      )}

      {/* Confirmation & Validation Guardrails */}
      <div className="space-y-2 pt-1">
        <label className="block text-xs font-medium text-[#141A17]/80">
          Confirm or edit detected reading (kWh)
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            value={detectedValue}
            onChange={(e) => setDetectedValue(e.target.value)}
            placeholder="e.g. 1425.5"
            className="flex-1 rounded-lg border border-[#141A17]/20 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2922]"
          />
          <button
            type="button"
            disabled={!isValidNumber}
            onClick={() => onConfirmReading(parsed)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2922] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            Confirm
          </button>
        </div>

        {ocrSource && (
          <p className="text-[11px] text-[#141A17]/60">Source: {ocrSource}</p>
        )}

        {isLowerThanPrevious && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Warning: Entered reading ({parsed}) is lower than your previous
              reading ({previousReading}). Please double-check the digits.
            </span>
          </div>
        )}

        {isAbnormallyHigh && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Warning: Daily jump of {dailyJump.toFixed(1)} kWh/day is
              unusually high. Verify the decimal point before confirming.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
