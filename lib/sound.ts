// Web Audio API notification chimes (zero external audio file dependencies)
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockNotificationAudio(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return true;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.28
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Crisp double-chime for incoming Delivery / QR / Takeaway orders on Cashier POS */
export function playNewOrderChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.18, "triangle", 0.35);
  playTone(ctx, 1174.66, 0.14, 0.28, "triangle", 0.35);
  playTone(ctx, 1567.98, 0.28, 0.36, "sine", 0.28);
}

/** Attention-grabbing bell for Kitchen KDS tickets */
export function playKitchenBell() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 1046.5, 0, 0.22, "triangle", 0.38);
  playTone(ctx, 1318.5, 0.18, 0.32, "triangle", 0.38);
  playTone(ctx, 1046.5, 0.42, 0.22, "triangle", 0.32);
  playTone(ctx, 1567.98, 0.60, 0.42, "sine", 0.36);
}

/** Warm ready chime for Waiter tablet when dishes finish cooking */
export function playReadyChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 659.25, 0, 0.18, "sine", 0.30);
  playTone(ctx, 987.77, 0.16, 0.32, "sine", 0.32);
}

/** Urgent check-request chime when a dining table taps Request Bill */
export function playBillRequestChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 1318.5, 0, 0.16, "triangle", 0.32);
  playTone(ctx, 1318.5, 0.20, 0.28, "triangle", 0.32);
}
