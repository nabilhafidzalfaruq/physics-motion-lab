import type { Detection } from "../../lib/tracking/types";
import type { MotionAxis } from "../../types/motion";

export type Point = { x: number; y: number };

type Overlay = {
  detection: Detection | null;
  trail: Point[];
  reference: Point[];
  axis: MotionAxis;
};

const INK = "#14213d";
const YELLOW = "#ffc531";

function stroke(ctx: CanvasRenderingContext2D, path: () => void, color: string, width = 2) {
  // garis gelap di bawah garis terang agar terlihat pada latar apa pun
  for (const [c, w] of [[INK, width + 3], [color, width]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    path();
    ctx.stroke();
  }
}

export function drawOverlay(ctx: CanvasRenderingContext2D, { detection, trail, reference, axis }: Overlay) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = "round";
  ctx.font = "700 14px system-ui, sans-serif";

  if (trail.length > 1) {
    stroke(ctx, () => trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))), YELLOW);
  }

  if (detection) {
    const { box, x, y } = detection;
    stroke(ctx, () => ctx.rect(box.x, box.y, box.width, box.height), YELLOW);
    stroke(
      ctx,
      () => {
        ctx.moveTo(x - 9, y);
        ctx.lineTo(x + 9, y);
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x, y + 9);
      },
      "#fff",
    );
  }

  const label = (text: string, x: number, y: number) => {
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x, y);
  };

  if (reference.length === 2) {
    const [a, b] = reference;
    stroke(ctx, () => (ctx.moveTo(a.x, a.y), ctx.lineTo(b.x, b.y)), "#7de0ff");
  }
  reference.forEach((p, i) => {
    stroke(ctx, () => ctx.arc(p.x, p.y, 5, 0, Math.PI * 2), "#7de0ff");
    label(i ? "B" : "A", p.x + 8, p.y - 8);
  });

  // arah sumbu positif
  const [ox, oy] = [16, height - 16];
  const [dx, dy] = axis === "x" ? [50, 0] : [0, -50];
  stroke(
    ctx,
    () => {
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + dx, oy + dy);
      const angle = Math.atan2(dy, dx);
      for (const side of [-0.5, 0.5]) {
        ctx.moveTo(ox + dx, oy + dy);
        ctx.lineTo(ox + dx - 10 * Math.cos(angle + side), oy + dy - 10 * Math.sin(angle + side));
      }
    },
    "#fff",
  );
  label(axis === "x" ? "+x" : "+y", ox + dx + 8, oy + dy + 4);
}
