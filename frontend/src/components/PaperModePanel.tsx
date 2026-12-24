"use client";

import { useEffect, useRef, useState } from "react";
import { api, PageDetectResult, PaperReading } from "@/lib/api";

export function PaperModePanel({
  sessionId,
  studentCode,
  onReadingUpdate,
}: {
  sessionId: number | null;
  studentCode: string;
  onReadingUpdate?: (reading: PaperReading) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const captureRef = useRef<HTMLCanvasElement | null>(null);
  const lastGrayRef = useRef<Uint8Array | null>(null);
  const lastChangeAtRef = useRef<number>(0);
  const hasPendingChangeRef = useRef<boolean>(false);
  const busyRef = useRef<boolean>(false);

  const [cameraOn, setCameraOn] = useState(false);
  const [autoWatch, setAutoWatch] = useState(true);
  const [detectInfo, setDetectInfo] = useState<PageDetectResult | null>(null);
  const [statusTip, setStatusTip] = useState("Start the camera or upload a photo of your notebook page.");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [readings, setReadings] = useState<PaperReading[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    api.listPaperReadings(sessionId).then(setReadings).catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      setStatusTip("Camera active. Point it at your notebook so all 4 page corners are visible.");
    } catch (err) {
      setError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}. You can use Upload Photo instead.`
          : "Could not access camera."
      );
    }
  }

  function stopCamera() {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setDetectInfo(null);
    drawOutline([]);
  }

  function drawOutline(corners: [number, number][]) {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    canvas.width = video.clientWidth || 640;
    canvas.height = video.clientHeight || 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (corners.length !== 4) return;

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(corners[0][0] * canvas.width, corners[0][1] * canvas.height);
    for (let i = 1; i < 4; i++) {
      ctx.lineTo(corners[i][0] * canvas.width, corners[i][1] * canvas.height);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = "rgba(34, 197, 94, 0.12)";
    ctx.fill();
  }

  function grabFrameBlob(): Promise<Blob | null> {
    const video = videoRef.current;
    const cap = captureRef.current;
    if (!video || !cap || video.videoWidth === 0) return Promise.resolve(null);
    cap.width = video.videoWidth;
    cap.height = video.videoHeight;
    const ctx = cap.getContext("2d");
    if (!ctx) return Promise.resolve(null);
    ctx.drawImage(video, 0, 0, cap.width, cap.height);
    return new Promise((resolve) => cap.toBlob(resolve, "image/jpeg", 0.85));
  }

  function computeChangeScore(): number {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return 0;
    const tmp = document.createElement("canvas");
    tmp.width = 64;
    tmp.height = 48;
    const ctx = tmp.getContext("2d");
    if (!ctx) return 0;
    ctx.drawImage(video, 0, 0, 64, 48);
    const data = ctx.getImageData(0, 0, 64, 48).data;
    const gray = new Uint8Array(64 * 48);
    for (let i = 0; i < gray.length; i++) {
      gray[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
    }
    if (!lastGrayRef.current) {
      lastGrayRef.current = gray;
      return 0;
    }
    let diff = 0;
    for (let i = 0; i < gray.length; i++) {
      diff += Math.abs(gray[i] - lastGrayRef.current[i]);
    }
    lastGrayRef.current = gray;
    return diff / (gray.length * 255);
  }

  // Periodic page-outline detection & pause/change watcher
  useEffect(() => {
    if (!cameraOn || !sessionId) return;
    const timer = window.setInterval(async () => {
      if (busyRef.current || analyzing) return;
      const blob = await grabFrameBlob();
      if (!blob) return;

      busyRef.current = true;
      try {
        const res = await api.detectPage(blob);
        setDetectInfo(res);
        drawOutline(res.page_found ? res.corners : []);

        if (res.is_blurry) {
          setStatusTip(res.tip);
          return;
        }

        if (autoWatch && res.page_found) {
          const change = computeChangeScore();
          const now = Date.now();
          if (change > 0.03) {
            lastChangeAtRef.current = now;
            hasPendingChangeRef.current = true;
            setStatusTip("Writing detected—waiting for you to pause before reading...");
          } else if (hasPendingChangeRef.current && now - lastChangeAtRef.current > 6000) {
            hasPendingChangeRef.current = false;
            setStatusTip("Pause detected—reading page...");
            await analyzeBlob(blob);
          } else {
            setStatusTip(res.tip);
          }
        } else {
          setStatusTip(res.tip);
        }
      } catch {
        // Ignore transient polling errors
      } finally {
        busyRef.current = false;
      }
    }, 2200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOn, autoWatch, sessionId, analyzing]);

  async function analyzeBlob(blob: Blob) {
    if (!sessionId) return;
    setAnalyzing(true);
    setError("");
    try {
      const reading = await api.analyzePaper(sessionId, blob, studentCode);
      setReadings((prev) => [reading, ...prev]);
      setStatusTip(`Read page (v${reading.version}). Ask for a hint whenever you're stuck.`);
      onReadingUpdate?.(reading);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze page.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleManualCapture() {
    const blob = await grabFrameBlob();
    if (!blob) {
      setError("Camera is not active. Start the camera or upload a photo.");
      return;
    }
    await analyzeBlob(blob);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await analyzeBlob(file);
    e.target.value = "";
  }

  async function handleDelete(readingId: number) {
    await api.deletePaperReading(readingId);
    setReadings((prev) => prev.filter((r) => r.id !== readingId));
  }

  return (
    <div className="dot-grid border border-[var(--line)] p-3 flex-1 flex flex-col gap-3">
      {/* Camera Window */}
      <div className="border border-[var(--line-dark)] bg-[var(--panel)] flex flex-col">
        <div className="h-11 bg-[#262626] border-b border-[var(--line-dark)] px-3.5 flex items-center justify-between gap-2 font-mono-csi text-[12px] text-[#C4C4C4]">
          <span>▪▪ paper_camera</span>
          <span className="text-[10px] text-[#8A8A8A] uppercase">
            FRAMES PROCESSED IN MEMORY · NOT STORED
          </span>
        </div>

        <div className="relative bg-black min-h-[260px] flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full max-h-[360px] object-contain ${cameraOn ? "block" : "hidden"}`}
          />
          <canvas
            ref={overlayRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
          <canvas ref={captureRef} className="hidden" />

          {!cameraOn && (
            <div className="text-center p-8 space-y-3">
              <div className="font-mono-upper text-xs text-[#8A8A8A]">// CAMERA_IDLE</div>
              <p className="text-sm text-[#C4C4C4] max-w-sm">
                Point your webcam or phone stand at your notebook to follow dry runs and flowcharts,
                or upload a photo.
              </p>
            </div>
          )}
        </div>

        <div className="p-3 bg-[#262626] border-t border-[var(--line-dark)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!cameraOn ? (
              <button
                type="button"
                onClick={startCamera}
                className="csi-btn-primary h-9 px-3 text-xs"
              >
                <span className="inline-block w-2 h-2 bg-current" />
                Start Camera
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleManualCapture}
                  disabled={analyzing}
                  className="csi-btn-primary h-9 px-3 text-xs"
                >
                  {analyzing ? "READING..." : "Capture & Read"}
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="font-mono-upper text-[11px] px-3 h-9 border border-[#555] text-[#C4C4C4] hover:border-white hover:text-white"
                >
                  Stop
                </button>
                <label className="font-mono-upper text-[11px] text-[#C4C4C4] flex items-center gap-1.5 px-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoWatch}
                    onChange={(e) => setAutoWatch(e.target.checked)}
                    className="accent-[#0a4bff]"
                  />
                  Auto-watch
                </label>
              </>
            )}

            <label className="font-mono-upper text-[11px] px-3 h-9 border border-[#555] text-[#C4C4C4] hover:border-white hover:text-white inline-flex items-center cursor-pointer">
              {analyzing ? "Reading..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
                disabled={analyzing}
              />
            </label>
          </div>

          {detectInfo && (
            <span
              className={`font-mono-upper text-[10px] px-2 py-0.5 border ${
                detectInfo.page_found && !detectInfo.is_blurry
                  ? "border-emerald-500 text-emerald-400"
                  : "border-[#555] text-[#9A9A9A]"
              }`}
            >
              {detectInfo.page_found ? "PAGE FOUND" : "NO PAGE"} · SHARP: {detectInfo.sharpness}
            </span>
          )}
        </div>
      </div>

      <div className="border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono-csi text-xs text-[var(--ink-2)]">
        &gt; {statusTip}
      </div>

      {error && (
        <div className="border border-[var(--ink)] bg-[var(--bg)] px-3 py-2 font-mono-csi text-xs text-rose-600">
          &gt; ERROR: {error}
        </div>
      )}

      {/* Versioned Paper Readings (text only) */}
      <div className="space-y-2">
        <div className="font-mono-upper text-[11px] text-[var(--ink-3)]">
          // PAPER_READINGS ({readings.length}) · TEXT ONLY
        </div>
        {readings.length === 0 ? (
          <div className="border border-[var(--line)] bg-[var(--bg)] p-4 text-xs text-[var(--ink-2)]">
            No readings yet. Capture or upload a page—Breadcrumb stores only the extracted text so
            your hints can reference your paper work.
          </div>
        ) : (
          readings.map((r) => (
            <div key={r.id} className="border border-[var(--line)] bg-[var(--bg)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 font-mono-upper text-[11px]">
                <span className="text-[var(--accent)] font-medium">
                  // V{r.version} {r.has_unclear ? "· UNCLEAR — PLEASE CONFIRM" : "· READ"}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="text-[var(--ink-3)] hover:text-rose-600"
                >
                  Delete
                </button>
              </div>

              <p className="text-sm text-[var(--ink)]">{r.summary_text}</p>

              {r.checks.length > 0 && (
                <div className="space-y-1.5">
                  {r.checks.map((chk, idx) => (
                    <div
                      key={idx}
                      className={`border px-2.5 py-2 font-mono-csi text-xs ${
                        chk.ok
                          ? "border-[var(--line)] bg-[var(--bg-subtle)] text-[var(--accent)]"
                          : "border-[var(--ink)] bg-[var(--bg-subtle)] text-[var(--ink)]"
                      }`}
                    >
                      <span className="font-mono-upper text-[10px] mr-2">[{chk.kind}]</span>
                      {chk.message || (chk.issues && chk.issues[0])}
                    </div>
                  ))}
                </div>
              )}

              {r.blocks.length > 0 && (
                <div className="space-y-1.5">
                  {r.blocks.map((b, idx) => (
                    <div
                      key={idx}
                      className="border border-[var(--line)] bg-[var(--bg-subtle)] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono-upper text-[10px] text-[var(--ink-3)]">
                        <span>{b.type}</span>
                        <span>{b.unclear || b.confidence === "low" ? "UNCLEAR" : "HIGH CONF"}</span>
                      </div>
                      {b.text && (
                        <pre className="whitespace-pre-wrap font-mono-csi text-[11px] text-[var(--ink)]">
                          {b.text}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
