import { useCallback, useEffect, useState } from "react";

/** Jam simulasi 1× memakai timestamp aktual browser, bukan asumsi jumlah frame. */
export function useSimClock(duration: number) {
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  const playing = running && time < duration;

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const step = Math.max(0, now - previous) / 1000;
      previous = now;
      setTime((t) => Math.min(duration, t + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  const play = useCallback(() => {
    setTime((t) => (t >= duration ? 0 : t));
    setRunning(true);
  }, [duration]);
  const pause = useCallback(() => setRunning(false), []);
  const seek = useCallback((t: number) => {
    setRunning(false);
    setTime(t);
  }, []);

  return { time, playing, play, pause, seek };
}
