import type { Calibration } from "../../types/motion";

const positive = (value: number) => Number.isFinite(value) && value > 0;

/** skala = panjang nyata / panjang dalam piksel. Null bila masukan tidak valid. */
export function createCalibration(referencePixels: number, referenceLengthMeters: number): Calibration | null {
  if (!positive(referencePixels) || !positive(referenceLengthMeters)) return null;
  return {
    referencePixels,
    referenceLengthMeters,
    metersPerPixel: referenceLengthMeters / referencePixels,
    calibrated: true,
  };
}

export const isCalibrated = (c?: Calibration): c is Calibration => !!c && c.calibrated && positive(c.metersPerPixel);

/** posisi nyata = posisi piksel × skala. Null bila belum dikalibrasi. */
export function pixelsToMeters(pixels: number, calibration?: Calibration): number | null {
  return isCalibrated(calibration) && Number.isFinite(pixels) ? pixels * calibration.metersPerPixel : null;
}
