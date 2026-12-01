import type { ReactNode } from "react";

/** Penanda jujur untuk fitur yang belum dibangun pada tahap ini. */
export function StageNotice({ stage, children }: { stage: string; children: ReactNode }) {
  return (
    <p className="notice">
      <strong>Belum tersedia (direncanakan pada {stage}).</strong> {children}
    </p>
  );
}
