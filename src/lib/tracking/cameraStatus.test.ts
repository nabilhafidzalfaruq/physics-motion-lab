import { describe, expect, it } from "vitest";
import { evaluateCameraStatus, type CameraProbe } from "./cameraStatus";

const ok: CameraProbe = {
  secureContext: true,
  hasGetUserMedia: true,
  videoInputCount: 1,
  permission: "prompt",
};

describe("status kesiapan kamera", () => {
  it.each([
    [{ secureContext: false }, "insecure"],
    [{ hasGetUserMedia: false }, "unsupported"],
    [{ videoInputCount: 0 }, "no-camera"],
    [{ permission: "denied" as const }, "denied"],
    [{ permission: "granted" as const }, "granted"],
    [{ permission: null, videoInputCount: null }, "needs-permission"],
    [{}, "needs-permission"],
  ])("%o menghasilkan %s", (change, expected) => {
    expect(evaluateCameraStatus({ ...ok, ...change })).toBe(expected);
  });
});
