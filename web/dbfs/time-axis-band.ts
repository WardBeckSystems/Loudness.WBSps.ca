/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The band of the time axis labels: the font, the gap below the axis and the band that a click on the time uses.
 *
 * Why: time-axis.ts draws the labels and pointer-input.ts finds a click on them. Both use these numbers, so that the
 * hit is always on the labels and never on the module foot below them (Loudness#2). Used by: time-axis.ts,
 * pointer-input.ts. This file has no imports, so that a node test can load it.
 */

/** The size of the time labels, in CSS px. */
export const TIME_LABEL_PX = 10;

/** The gap between the axis line and the top of the labels, in CSS px. */
export const TIME_LABEL_GAP_PX = 6;

/**
 * Gives the top and the bottom of the band of the time labels, in device px.
 *
 * Why: a click in this band opens the clock. The band starts 6 px above the axis (the tick) and ends 1.5 lines of
 * the label font below the label top. The module foot is below it.
 */
export function timeAxisBand(padT: number, plotH: number, dpr: number): { top: number; bottom: number } {
  const axisY = padT + plotH;
  return {
    top: axisY - TIME_LABEL_GAP_PX * dpr,
    bottom: axisY + TIME_LABEL_GAP_PX * dpr + TIME_LABEL_PX * dpr * 1.5,
  };
}
