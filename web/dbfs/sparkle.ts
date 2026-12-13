/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The sparkle: a star with four points, drawn on a canvas.
 *
 * Why: it is a drawing shape, not a part of the NTP markers. Used by: ntp-dots.ts (re-export for minute-markers.ts).
 */

/**
 * Draws a sparkle (✦): a star with four points, at (cx, cy), with an optional rotation.
 *
 * Why: the minute markers flash with sparkles on the timeline (minute-markers.ts).
 */
export function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  opacity: number,
  col: string,
  rot: number = 0
): void {
  if (size <= 0.2 || opacity <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (rot !== 0) ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.fillStyle = col;

  // The body of the star (four points).
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.closePath();
  ctx.fill();

  // Thin rays in a cross for the bright sparkles.
  if (size >= 2.0 && opacity >= 0.4) {
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.6, size * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.4);
    ctx.lineTo(0, size * 1.4);
    ctx.moveTo(-size * 1.4, 0);
    ctx.lineTo(size * 1.4, 0);
    ctx.stroke();
  }

  // The white core.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.6, size * 0.26), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
