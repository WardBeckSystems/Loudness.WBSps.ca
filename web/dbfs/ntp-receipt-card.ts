/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The NTP receipt card on the scope: a hover shows it, a click pins it.
 *
 * Why: the card is a DOM element with its own state, separate from the canvas drawing (ntp-dots.ts).
 * Used by: init-canvas.ts, pointer-input.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { NtpReceipt } from '../../../src/time/ntp-types';
import { ntpService } from '../../../src/time/ntp-service';

/**
 * Controls the NTP receipt card on the scope (floating or pinned).
 *
 * Why: a click on a maple leaf must show the full receipt: the server, its source and status, the offset and, for an
 * HTTP check, its time stamps.
 */
export class NtpReceiptCardController {
  private el: HTMLElement | null = null;
  private currentReceipt: NtpReceipt | null = null;
  private isPinned: boolean = false;
  private hideTimeout: any = null;

  /** Makes the card element in the container (once) and connects its events. Why: initCanvas calls it once. */
  public init(container: HTMLElement): void {
    let card = container.querySelector('#dbfsNtpReceiptCard') as HTMLElement | null;
    if (!card) {
      card = document.createElement('div');
      card.id = 'dbfsNtpReceiptCard';
      card.className = 'ntp-receipt-card';
      card.style.display = 'none';
      container.appendChild(card);
    }
    this.el = card;
    this.bindEvents();
  }

  /** Stops clicks in the card, and hides the card after the pointer leaves it. Why: the card must stay while the pointer is on it. */
  private bindEvents(): void {
    if (!this.el) return;

    // Prevent clicks inside card from bubbling to canvas
    this.el.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    this.el.addEventListener('pointerenter', () => {
      if (this.hideTimeout) {
        clearTimeout(this.hideTimeout);
        this.hideTimeout = null;
      }
    });

    this.el.addEventListener('pointerleave', () => {
      if (!this.isPinned) {
        this.hideWithDelay(250);
      }
    });
  }

  /** Shows the receipt beside the pointer, kept in the wrapper. Why: a hover on a maple leaf shows it. */
  public showReceipt(receipt: NtpReceipt, clientX: number, clientY: number, wrapperRect: DOMRect): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
    if (!this.el) return;

    this.currentReceipt = receipt;
    this.renderContent(receipt);

    this.el.style.display = 'block';

    // Put the card beside the pointer, in the wrapper.
    const cardW = 340;
    const cardH = 340;
    let left = clientX - wrapperRect.left + 16;
    let top = clientY - wrapperRect.top - cardH / 2;

    if (left + cardW > wrapperRect.width - 12) {
      left = clientX - wrapperRect.left - cardW - 16;
    }
    if (left < 12) left = 12;

    if (top + cardH > wrapperRect.height - 12) {
      top = wrapperRect.height - cardH - 12;
    }
    if (top < 12) top = 12;

    this.el.style.left = `${Math.round(left)}px`;
    this.el.style.top = `${Math.round(top)}px`;
  }

  /** Hides the card. A pinned card hides only with force. Why: the close key forces it. */
  public hide(force: boolean = false): void {
    if (this.isPinned && !force) return;
    if (this.hideTimeout) clearTimeout(this.hideTimeout);
    if (this.el) {
      this.el.style.display = 'none';
    }
    this.isPinned = false;
  }

  /** Hides the card after delayMs, if it is not pinned. Why: the pointer can move from the leaf to the card. */
  public hideWithDelay(delayMs: number = 200): void {
    if (this.isPinned) return;
    if (this.hideTimeout) clearTimeout(this.hideTimeout);
    this.hideTimeout = setTimeout(() => {
      this.hide();
    }, delayMs);
  }

  /** Pins the card of a receipt, or unpins it when it is already pinned. Why: a click on a maple leaf calls it. */
  public togglePin(receipt: NtpReceipt, clientX: number, clientY: number, wrapperRect: DOMRect): void {
    if (this.isPinned && this.currentReceipt?.id === receipt.id) {
      this.isPinned = false;
      this.hide(true);
    } else {
      this.isPinned = true;
      this.showReceipt(receipt, clientX, clientY, wrapperRect);
      const pinBtn = this.el?.querySelector('#btnPinNtpReceipt');
      if (pinBtn) pinBtn.classList.add('active');
    }
  }

  /** Writes the receipt into the card and connects its keys (close, pin, copy, sync, clock). Why: showReceipt and Sync Now call it. */
  private renderContent(r: NtpReceipt): void {
    if (!this.el) return;

    const off = r.offsetMs;
    const offsetText = off === null ? '—' : `${off >= 0 ? '+' : ''}${off.toFixed(3)} ms`;
    const offsetClass = off === null ? '' : Math.abs(off) < 1.0 ? 'good' : (Math.abs(off) < 10.0 ? 'warn' : 'bad');
    const badge = r.syncSource === 'tap' ? (r.nrc ? 'NRC-CNRC NTP RECEIPT' : 'NTP RECEIPT') : 'HTTP DATE CHECK';
    const stratum = r.stratum === null ? '' : `STRATUM ${r.stratum}${r.referenceId ? ` (${r.referenceId})` : ''} · `;
    const ms = (v: number | null, digits: number) => v === null ? '—' : `${v.toFixed(digits)} ms`;
    const iso = (t: number) => new Date(t).toISOString().slice(11, 23);
    // An HTTP check has its own time stamps; a Tap receipt has only chrony's values.
    const ledger = r.ledger ? `
        <div class="ntp-receipt-divider"></div>

        <div class="ntp-ledger-section">
          <div class="ntp-ledger-title">TIME STAMPS</div>
          <div class="ntp-ledger-grid">
            <div class="ntp-ledger-cell"><span class="k">T1 (page sent):</span> <span class="v mono">${iso(r.ledger.t1ClientTx)}</span></div>
            <div class="ntp-ledger-cell"><span class="k">Date header:</span> <span class="v mono">${iso(r.ledger.t2ServerRx)}</span></div>
            <div class="ntp-ledger-cell"><span class="k">T4 (page got):</span> <span class="v mono">${iso(r.ledger.t4ClientRx)}</span></div>
          </div>
        </div>` : '';

    this.el.innerHTML = `
      <div class="ntp-card-header">
        <div class="ntp-card-title-group">
          <div class="ntp-card-badge">${badge}</div>
          <div class="ntp-card-id">${r.status}</div>
        </div>
        <div class="ntp-card-actions">
          <button type="button" class="ntp-card-btn ${this.isPinned ? 'active' : ''}" id="btnPinNtpReceipt" title="${this.isPinned ? 'Unpin Card' : 'Pin Card Open'}">📌</button>
          <button type="button" class="ntp-card-btn" id="btnCloseNtpReceipt" title="Close">✕</button>
        </div>
      </div>

      <div class="ntp-card-body">
        <div class="ntp-receipt-row">
          <span class="ntp-lbl">TIME SERVER:</span>
          <span class="ntp-val mono ntp-srv">${r.server}</span>
        </div>
        <div class="ntp-receipt-row">
          <span class="ntp-lbl">SOURCE:</span>
          <span class="ntp-val ntp-muted">${r.serverName === r.server ? '' : `${r.serverName} · `}${stratum}${r.protocol}</span>
        </div>
        <div class="ntp-receipt-row">
          <span class="ntp-lbl">UTC TIME:</span>
          <span class="ntp-val mono text-cyan">${r.isoUtc.replace('T', ' ').replace('Z', ' UTC')}</span>
        </div>
        <div class="ntp-receipt-row">
          <span class="ntp-lbl">LOCAL TIME:</span>
          <span class="ntp-val mono text-yellow">${new Date(r.timestamp).toLocaleTimeString()}</span>
        </div>

        <div class="ntp-receipt-divider"></div>

        <div class="ntp-grid-stats">
          <div class="ntp-stat-box">
            <div class="ntp-stat-lbl">CLOCK OFFSET (θ)</div>
            <div class="ntp-stat-val mono ${offsetClass}">${offsetText}</div>
          </div>
          <div class="ntp-stat-box">
            <div class="ntp-stat-lbl">ROUND-TRIP (δ)</div>
            <div class="ntp-stat-val mono">${ms(r.roundTripDelayMs, 2)}</div>
          </div>
          <div class="ntp-stat-box">
            <div class="ntp-stat-lbl">JITTER (σ)</div>
            <div class="ntp-stat-val mono">${r.jitterMs === null ? '—' : `±${r.jitterMs.toFixed(3)} ms`}</div>
          </div>
          <div class="ntp-stat-box">
            <div class="ntp-stat-lbl">PRECISION</div>
            <div class="ntp-stat-val mono">${r.precision}</div>
          </div>
        </div>
${ledger}
      </div>

      <div class="ntp-card-footer">
        <button type="button" class="ntp-action-btn" id="btnCopyNtpReceipt">📋 Copy JSON</button>
        <button type="button" class="ntp-action-btn" id="btnSyncAnotherNtp">🔄 Sync Now</button>
        <button type="button" class="ntp-action-btn ntp-clock-btn" id="btnOpenClockFromReceipt">⏱ Master Clock</button>
      </div>
    `;

    // Connect the keys.
    const btnClose = this.el.querySelector('#btnCloseNtpReceipt');
    if (btnClose) {
      btnClose.addEventListener('click', () => {
        this.hide(true);
      });
    }

    const btnPin = this.el.querySelector('#btnPinNtpReceipt');
    if (btnPin) {
      btnPin.addEventListener('click', () => {
        this.isPinned = !this.isPinned;
        btnPin.classList.toggle('active', this.isPinned);
      });
    }

    const btnCopy = this.el.querySelector('#btnCopyNtpReceipt');
    if (btnCopy) {
      btnCopy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(r, null, 2));
          btnCopy.textContent = '✓ Copied!';
          setTimeout(() => { if (btnCopy) btnCopy.textContent = '📋 Copy JSON'; }, 1800);
        } catch {
          btnCopy.textContent = 'Error';
        }
      });
    }

    const btnSync = this.el.querySelector('#btnSyncAnotherNtp');
    if (btnSync) {
      btnSync.addEventListener('click', async () => {
        btnSync.textContent = '⏳ Syncing...';
        const newReceipt = await ntpService.syncNow();
        // No answer (no Tap, no web server): keep the card and say so.
        btnSync.textContent = newReceipt ? '✓ Synced!' : 'No answer';
        if (newReceipt) this.renderContent(newReceipt);
        setTimeout(() => { if (btnSync) btnSync.textContent = '🔄 Sync Now'; }, 1500);
      });
    }

    const btnClock = this.el.querySelector('#btnOpenClockFromReceipt');
    if (btnClock) {
      btnClock.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('xtm:open-clock'));
      });
    }
  }
}

/** The one NTP receipt card of the scope. Why: init-canvas.ts and pointer-input.ts use the same card. */
export const ntpReceiptCard = new NtpReceiptCardController();
