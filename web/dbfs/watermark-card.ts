/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import { watermarkFeed, type WatermarkDetection } from '../../../src/app/watermark-feed';

/* The card of one Nielsen watermark on the loudness scope: every field of its code, as the Tap
   found it. Hover shows it, a click pins it. Styled with the NTP receipt card (ntp-receipt.css). */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

class WatermarkCard {
  private el: HTMLElement | null = null;
  private pinned = false;
  private shown: WatermarkDetection | null = null;
  private hideT: number | null = null;

  init(container: HTMLElement): void {
    let card = container.querySelector('#dbfsWatermarkCard') as HTMLElement | null;
    if (!card) {
      card = document.createElement('div');
      card.id = 'dbfsWatermarkCard';
      card.className = 'ntp-receipt-card wm-card';
      card.style.display = 'none';
      container.appendChild(card);
    }
    this.el = card;
    card.addEventListener('click', (e) => e.stopPropagation());
    card.addEventListener('pointerenter', () => { if (this.hideT) { clearTimeout(this.hideT); this.hideT = null; } });
    card.addEventListener('pointerleave', () => { if (!this.pinned) this.hideLater(); });
  }

  show(d: WatermarkDetection, clientX: number, clientY: number, wrap: DOMRect): void {
    if (!this.el) return;
    if (this.hideT) { clearTimeout(this.hideT); this.hideT = null; }
    if (this.shown !== d) this.render(d);
    this.shown = d;
    this.el.style.display = 'block';
    const w = 320;
    let left = clientX - wrap.left + 16;
    if (left + w > wrap.width - 12) left = clientX - wrap.left - w - 16;
    this.el.style.left = `${Math.max(12, Math.round(left))}px`;
    this.el.style.top = `${Math.max(12, Math.round(clientY - wrap.top + 12))}px`;
  }

  togglePin(d: WatermarkDetection, clientX: number, clientY: number, wrap: DOMRect): void {
    if (this.pinned && this.shown === d) { this.hide(true); return; }
    this.pinned = true;
    this.show(d, clientX, clientY, wrap);
  }

  hide(force = false): void {
    if (this.pinned && !force) return;
    this.pinned = false;
    this.shown = null;
    if (this.el) this.el.style.display = 'none';
  }

  hideLater(ms = 250): void {
    if (this.pinned) return;
    if (this.hideT) clearTimeout(this.hideT);
    this.hideT = window.setTimeout(() => this.hide(), ms);
  }

  private render(d: WatermarkDetection): void {
    if (!this.el) return;
    const when = new Date(watermarkFeed.localMs(d));
    const where = d.offset_s == null ? '' : (d.kind === 'id3' ? `PTS ${d.offset_s.toFixed(3)} s` : `${d.offset_s.toFixed(2)} s in`);
    const rows = (d.fields.length ? d.fields : [d.code])
      .map((f, i) => `<div class="ntp-receipt-row"><span class="ntp-lbl">${i + 1}</span><span class="ntp-val mono wm-field">${esc(f)}</span></div>`)
      .join('');
    this.el.innerHTML = `
      <div class="ntp-card-header">
        <div class="ntp-card-title-group">
          <div class="ntp-card-badge wm-badge">NIELSEN · ${esc(d.system)}</div>
          <div class="ntp-card-id">${esc(watermarkFeed.sourceName(d.watch))}</div>
        </div>
        <div class="ntp-card-actions"><button type="button" class="ntp-card-btn" data-wm="close" title="Close">✕</button></div>
      </div>
      <div class="ntp-card-body">
        <div class="ntp-receipt-row"><span class="ntp-lbl">FOUND</span><span class="ntp-val mono">${when.toLocaleTimeString()}${where ? ' · ' + where : ''}${d.confidence != null ? ` · ${(d.confidence * 100).toFixed(0)}%` : ''}</span></div>
        <div class="ntp-receipt-divider"></div>
        ${rows}
      </div>
      <div class="ntp-card-footer"><button type="button" class="ntp-action-btn" data-wm="copy">Copy JSON</button></div>`;
    this.el.querySelector('[data-wm="close"]')?.addEventListener('click', () => this.hide(true));
    const copy = this.el.querySelector('[data-wm="copy"]') as HTMLElement | null;
    copy?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(JSON.stringify(d, null, 2)); copy.textContent = 'Copied'; } catch { copy.textContent = 'Error'; }
      setTimeout(() => { copy.textContent = 'Copy JSON'; }, 1500);
    });
  }
}

export const watermarkCard = new WatermarkCard();
