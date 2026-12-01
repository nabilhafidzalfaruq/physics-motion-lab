import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useDataset } from "../../components/DatasetContext";
import { formatNumber } from "../../lib/format";
import { createCalibration } from "../../lib/physics/calibration";
import { TRACKING_METHODS } from "../../lib/tracking/methods";
import type { MlObjectTracker } from "../../lib/tracking/mlTracker";
import type { QualityLevel } from "../../lib/tracking/quality";
import type { MlLoadStatus } from "../../lib/tracking/types";
import type { Calibration, MotionAxis } from "../../types/motion";
import { CameraStatusPanel } from "./CameraStatusPanel";
import type { Point } from "./overlay";
import { MAX_RECORDING_S, MIN_SAMPLES } from "./recorder";
import { useCamera } from "./useCamera";
import { useTrackerSession } from "./useTrackerSession";

const QUALITY: Record<QualityLevel, { tone: string; text: string }> = {
  good: { tone: "ok", text: "Stabil" },
  unstable: { tone: "warn", text: "Kurang stabil: atur sensitivitas, cahaya, atau singkirkan benda pengganggu." },
  lost: { tone: "bad", text: "Objek hilang: pastikan benda terlihat, atau pilih ulang targetnya." },
};

export function CameraExperiment() {
  const { dataset, setDataset } = useDataset();
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const camera = useCamera(videoRef);
  const [methodId, setMethodId] = useState("color");
  const activeMethod = useMemo(() => TRACKING_METHODS.find((m) => m.id === methodId)!, [methodId]);
  const tracker = useMemo(() => activeMethod.create!(), [activeMethod]);
  const [targetColor, setTargetColor] = useState<string | null>(null);
  const [targetLabel, setTargetLabel] = useState<string | null>(null);
  const [mlStatus, setMlStatus] = useState<{ status: MlLoadStatus; detail: string }>({
    status: "idle",
    detail: "",
  });
  const [sensitivity, setSensitivity] = useState(75);
  const [axis, setAxis] = useState<MotionAxis>("x");
  const [reference, setReference] = useState<Point[]>([]);
  const [marking, setMarking] = useState(false);
  const [lengthCm, setLengthCm] = useState("");
  const [calibration, setCalibration] = useState<Calibration | undefined>();
  const [message, setMessage] = useState<string | null>(null);
  const on = camera.status === "on";
  const isMl = Boolean(tracker.requiresModelLoad);

  const clearCalibration = () => {
    setCalibration(undefined);
    setReference([]);
    setMarking(false);
  };

  const { live, command, release, clearRecent, frameRef } = useTrackerSession({
    active: on,
    videoRef,
    overlayRef,
    tracker,
    axis,
    calibration,
    reference,
    onFrameSizeChange: () => {
      clearCalibration();
      setMessage("Ukuran gambar kamera berubah. Rekaman dihentikan dan kalibrasi dihapus; kalibrasi ulang.");
    },
    onFinished: (result, count) => {
      if (result) {
        setDataset(result);
        setMessage(`Rekaman selesai: ${count} sampel. Hasilnya ada di bagian Data aktif.`);
      } else {
        setMessage(`Hanya ${count} sampel terekam (minimal ${MIN_SAMPLES}), terlalu sedikit untuk dihitung. Pastikan benda terdeteksi dan rekam lebih lama, lalu ulangi.`);
      }
    },
  });

  const busy = live.recording === "recording" || live.recording === "paused";
  const hasTarget = on && (targetColor !== null || targetLabel !== null);

  // kamera dimatikan, diganti, atau terputus: simpan rekaman, lalu mulai pengaturan dari awal
  useEffect(() => {
    if (camera.status === "on") return;
    release();
    setTargetColor(null);
    setTargetLabel(null);
    clearCalibration();
  }, [camera.status, release]);

  useEffect(() => {
    if (tracker.getModelStatus) {
      setMlStatus(tracker.getModelStatus());
    } else {
      setMlStatus({ status: "idle", detail: "" });
    }
  }, [tracker]);

  useEffect(() => tracker.setSensitivity(sensitivity), [tracker, sensitivity]);

  const switchMethod = (nextId: string) => {
    if (nextId === methodId) return;
    tracker.reset();
    clearRecent();
    setMethodId(nextId);
    setTargetColor(null);
    setTargetLabel(null);
    setMessage(null);
  };

  const loadMlModel = async () => {
    if (!tracker.loadModel) return;
    setMessage(null);
    setMlStatus({ status: "loading", detail: "Menyiapkan unduhan model ML..." });
    try {
      await tracker.loadModel((detail) => setMlStatus({ status: "loading", detail }));
      if (tracker.getModelStatus) setMlStatus(tracker.getModelStatus());
    } catch {
      if (tracker.getModelStatus) setMlStatus(tracker.getModelStatus());
    }
  };

  const pickTarget = async (point: Point) => {
    const frame = frameRef.current;
    if (!frame) return;
    if (tracker.selectTargetAsync) {
      const problem = await tracker.selectTargetAsync(frame, point.x, point.y);
      setMessage(problem);
      if (!problem) {
        clearRecent();
        setTargetLabel(tracker.targetLabel?.() ?? "Objek ML dipilih");
      }
      return;
    }
    const problem = tracker.selectTarget(frame, point.x, point.y);
    setMessage(problem);
    if (!problem) {
      clearRecent();
      setTargetColor(tracker.targetColor());
    }
  };

  const pickAutoMlTarget = async () => {
    const frame = frameRef.current;
    if (!frame) return;
    const ml = tracker as MlObjectTracker;
    if (!ml.selectBestTargetAsync) return;
    const problem = await ml.selectBestTargetAsync(frame);
    setMessage(problem);
    if (!problem) {
      clearRecent();
      setTargetLabel(ml.targetLabel() ?? "Objek ML dipilih");
    }
  };

  const onStageClick = (e: MouseEvent<HTMLCanvasElement>) => {
    if (busy) return;
    const canvas = e.currentTarget;
    const point = {
      x: (e.nativeEvent.offsetX / canvas.clientWidth) * canvas.width,
      y: (e.nativeEvent.offsetY / canvas.clientHeight) * canvas.height,
    };
    if (!marking) {
      void pickTarget(point);
      return;
    }
    const next = [...reference, point].slice(0, 2);
    setReference(next);
    if (next.length === 2) setMarking(false);
  };

  const referencePixels =
    reference.length === 2 ? Math.hypot(reference[1].x - reference[0].x, reference[1].y - reference[0].y) : 0;

  const applyCalibration = () => {
    const result = createCalibration(referencePixels, Number(lengthCm.trim().replace(",", ".")) / 100);
    if (!result || referencePixels < 10) {
      setMessage("Kalibrasi belum bisa: tandai dua titik yang berjauhan dan isi panjang lebih dari 0 cm.");
      return;
    }
    setCalibration(result);
    setMessage(null);
  };

  const record = (action: "start" | "pause" | "resume" | "stop" | "reset") => {
    if (action === "start" || action === "reset") setMessage(null);
    if (action === "start") setMarking(false);
    if (action === "reset" && dataset?.source === "camera") setDataset(null);
    command(action);
  };

  return (
    <div className="camera">
      {!on && (
        <>
          <CameraStatusPanel />
          <p>
            Saat Anda menekan tombol di bawah, browser meminta izin kamera. Gambar hanya diproses di perangkat ini,
            tidak direkam sebagai video, dan tidak dikirim ke mana pun.
          </p>
          <button type="button" className="button" onClick={() => camera.start()} disabled={camera.status === "starting"}>
            {camera.status === "starting" ? "Menunggu izin…" : "Aktifkan Kamera"}
          </button>
        </>
      )}

      {camera.error && (
        <div className="status status--bad camera__error" role="alert">
          <span className="status__dot" aria-hidden="true" />
          <div>
            <p className="status__title">{camera.error.title}</p>
            <p>{camera.error.action}</p>
          </div>
        </div>
      )}

      {on && (
        <div className="camera__toolbar">
          <label>
            Kamera
            <select
              value={camera.deviceId}
              disabled={busy}
              onChange={(e) => camera.start(e.target.value)}
            >
              {camera.devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Kamera ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            Metode tracking
            <select value={methodId} disabled={busy} onChange={(e) => switchMethod(e.target.value)}>
              {TRACKING_METHODS.map((m) => (
                <option key={m.id} value={m.id} disabled={!m.create}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button button--secondary" onClick={camera.stop}>
            Matikan kamera
          </button>
        </div>
      )}

      {on && <p className="hint">{activeMethod.description}</p>}

      {/* video selalu ada di halaman agar bisa menerima aliran kamera */}
      <div className="camera__layout" hidden={!on}>
        <div className="camera__view">
          <div className="stage">
            <video ref={videoRef} muted playsInline aria-label="Pratinjau kamera" />
            <canvas ref={overlayRef} onClick={onStageClick} aria-label="Klik untuk memilih objek benda atau titik acuan" />
          </div>
          <p className="stage__hint" role="status">
            {busy
              ? "Pengaturan dikunci selama merekam. Jangan geser kamera."
              : marking
                ? `Klik titik ${reference.length ? "B" : "A"} pada penggaris atau benda acuan.`
                : isMl
                  ? mlStatus.status === "ready"
                    ? "Klik objek pada gambar untuk mulai melacaknya dengan ML. Gambar tidak dicerminkan."
                    : "Muat model ML di panel sebelah kanan terlebih dahulu, atau gunakan Pelacakan warna."
                  : "Klik benda di gambar untuk memilih warnanya. Gambar tidak dicerminkan."}
          </p>
        </div>

        <ol className="setup">
          <li>
            {isMl ? (
              <>
                <h3>Objek target (ML)</h3>
                <p className="setup__state" role="status">
                  {mlStatus.detail}
                </p>
                {mlStatus.status !== "ready" && (
                  <button
                    type="button"
                    className="button"
                    disabled={busy || mlStatus.status === "loading"}
                    onClick={() => void loadMlModel()}
                  >
                    {mlStatus.status === "loading" ? "Mengunduh model ML…" : "Muat model ML (~5–15 MB)"}
                  </button>
                )}
                {mlStatus.status === "error" && (
                  <button
                    type="button"
                    className="button button--secondary"
                    disabled={busy}
                    onClick={() => switchMethod("color")}
                  >
                    Pakai Pelacakan warna (cadangan)
                  </button>
                )}
                {mlStatus.status === "ready" && (
                  <>
                    <p className="setup__state">
                      {targetLabel ? `Terpilih: ${targetLabel}` : "Objek belum dipilih."}
                    </p>
                    <button
                      type="button"
                      className="button button--secondary"
                      disabled={busy}
                      onClick={() => void pickAutoMlTarget()}
                    >
                      Pilih benda otomatis
                    </button>
                  </>
                )}
                <label>
                  Sensitivitas deteksi ML: <output>{sensitivity}</output>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(Number(e.target.value))}
                  />
                </label>
                <p className="setup__state">
                  Nilai lebih tinggi membuat model menerima deteksi dengan keyakinan lebih rendah. COCO-SSD mengenali kategori benda umum, bukan semua jenis benda.
                </p>
              </>
            ) : (
              <>
                <h3>Warna benda</h3>
                <p className="setup__state">
                  {targetColor ? (
                    <>
                      <span className="swatch" style={{ background: targetColor }} /> Warna sudah dipilih.
                    </>
                  ) : (
                    "Belum dipilih."
                  )}
                </p>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={busy}
                  onClick={() => {
                    const frame = frameRef.current;
                    if (frame) void pickTarget({ x: frame.width / 2, y: frame.height / 2 });
                  }}
                >
                  Ambil warna di tengah gambar
                </button>
                <label>
                  Sensitivitas warna: <output>{sensitivity}</output>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(Number(e.target.value))}
                  />
                </label>
              </>
            )}
          </li>
          <li>
            <h3>Sumbu gerak</h3>
            <div className="segmented" role="group" aria-label="Sumbu gerak">
              {(["x", "y"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={axis === a} disabled={busy} onClick={() => setAxis(a)}>
                  Sumbu {a.toUpperCase()}
                </button>
              ))}
            </div>
            <p>
              {axis === "x"
                ? "Gerak mendatar. Positif ke kanan gambar; nol di tepi kiri."
                : "Gerak tegak. Positif ke atas; nol di tepi bawah gambar."}
            </p>
          </li>
          <li>
            <h3>Skala (kalibrasi)</h3>
            <p>
              {calibration
                ? `Terkalibrasi: ${formatNumber(calibration.referenceLengthMeters * 100, 1)} cm = ${formatNumber(calibration.referencePixels, 0)} px.`
                : "Belum dikalibrasi: hasil dalam piksel (px)."}
            </p>
            <p>Letakkan penggaris pada bidang gerak benda, lalu tandai kedua ujungnya.</p>
            <button
              type="button"
              className="button button--secondary"
              disabled={busy}
              onClick={() => {
                setCalibration(undefined);
                setReference([]);
                setMarking(true);
              }}
            >
              {reference.length ? "Tandai ulang" : "Tandai dua titik"}
            </button>
            {reference.length === 2 && (
              <>
                <label>
                  Panjang nyata A–B (cm)
                  <input type="text" inputMode="decimal" value={lengthCm} disabled={busy} onChange={(e) => setLengthCm(e.target.value)} />
                </label>
                <button type="button" className="button" disabled={busy} onClick={applyCalibration}>
                  Terapkan kalibrasi
                </button>
                <p>
                  Garis acuan {formatNumber(referencePixels, 0)} px. Meleset 2 px saat menandai berarti skala meleset
                  sekitar {formatNumber((2 / Math.max(referencePixels, 1)) * 100, 1)}%.
                </p>
              </>
            )}
            {(calibration || reference.length > 0 || marking) && (
              <button type="button" className="button button--secondary" disabled={busy} onClick={clearCalibration}>
                Hapus kalibrasi
              </button>
            )}
          </li>
        </ol>

        <div className="camera__record">
          <h3 className="camera__readout-title">Bacaan eksperimen</h3>
          <div className="button-row">
            <button type="button" className="button" disabled={!hasTarget || busy} onClick={() => record("start")}>
              Mulai
            </button>
            <button type="button" className="button button--secondary" disabled={live.recording !== "recording"} onClick={() => record("pause")}>
              Pause
            </button>
            <button type="button" className="button button--secondary" disabled={live.recording !== "paused"} onClick={() => record("resume")}>
              Lanjutkan
            </button>
            <button type="button" className="button button--secondary" disabled={!busy} onClick={() => record("stop")}>
              Stop
            </button>
            <button type="button" className="button button--secondary" disabled={live.recording === "idle"} onClick={() => record("reset")}>
              Reset
            </button>
          </div>
          {!hasTarget && (
            <p>{isMl ? "Tombol Mulai aktif setelah model ML dimuat dan objek target dipilih." : "Tombol Mulai aktif setelah warna benda dipilih."}</p>
          )}
          {live.recording === "paused" && <p>Dijeda. Tidak ada sampel yang direkam, tetapi waktu tetap berjalan.</p>}

          <div className={`status status--${!hasTarget ? "warn" : QUALITY[live.quality].tone} tracking-status`}>
            <span className="status__dot" aria-hidden="true" />
            <div>
              <p className="status__title">
                {!hasTarget ? "Belum ada objek dipilih" : live.detected ? "Objek terdeteksi" : "Objek tidak terdeteksi"}
                {live.recording === "recording" && ", merekam"}
              </p>
              {hasTarget && <p>{QUALITY[live.quality].text}</p>}
            </div>
          </div>

          <dl className="stats stats--live">
            <div>
              <dt>Posisi terakhir terdeteksi · sumbu {axis.toUpperCase()}</dt>
              <dd>{live.position === null ? "Menunggu deteksi" : `${formatNumber(live.position, live.unit === "m" ? 3 : 0)} ${live.unit}`}</dd>
            </div>
            <div className="stats__distance">
              <dt>Jarak total terdeteksi</dt>
              <dd>{formatNumber(live.distanceTraveled, live.unit === "m" ? 3 : 0)} {live.unit}</dd>
            </div>
            <div>
              <dt>Jarak sejak deteksi sebelumnya</dt>
              <dd>
                {live.lastStepDistance === null
                  ? "–"
                  : `${formatNumber(live.lastStepDistance, live.unit === "m" ? 3 : 0)} ${live.unit}`}
              </dd>
            </div>
            <div>
              <dt>Waktu rekaman (maks. {MAX_RECORDING_S} s)</dt>
              <dd>{formatNumber(live.elapsed, 1)} s</dd>
            </div>
            <div>
              <dt>Kelajuan interval deteksi terakhir</dt>
              <dd>
                {live.intervalSpeed === null
                  ? "–"
                  : `${formatNumber(live.intervalSpeed, live.unit === "m" ? 3 : 0)} ${live.unit}/s`}
              </dd>
            </div>
            <div>
              <dt>Kecepatan rata-rata · sumbu {axis.toUpperCase()}</dt>
              <dd>
                {live.averageVelocity === null
                  ? "–"
                  : `${formatNumber(live.averageVelocity, live.unit === "m" ? 3 : 0)} ${live.unit}/s`}
              </dd>
            </div>
            <div>
              <dt>Sampel objek terdeteksi</dt>
              <dd>{live.samples}</dd>
            </div>
          </dl>
          <p className="camera__readout-note">
            Jarak total menjumlahkan perubahan posisi antar deteksi pada sumbu {axis.toUpperCase()}, termasuk saat benda berbalik arah. Kelajuan interval membagi jarak sejak deteksi sebelumnya dengan selang waktu aktual; nilainya muncul setelah dua deteksi.
            Kecepatan rata-rata memakai perpindahan bertanda sepanjang rekaman.
            {live.unit === "px" ? " Kalibrasikan skala untuk membaca jarak dalam meter." : ""} Gerak saat objek tidak terdeteksi tidak ikut terhitung.
          </p>
        </div>
      </div>

      {message && (
        <p className="notice camera__message" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
