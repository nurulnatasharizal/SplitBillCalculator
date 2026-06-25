import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { toBlob } from 'html-to-image';
import { formatRM } from '../lib/calc';
import { avatarFor } from '../lib/cosmetics';
import { AnimatedRM, RollingMoney } from './parts';
import type { Bill } from '../hooks/useBill';

type ShareStatus = 'idle' | 'copied' | 'saved' | 'error';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fireConfetti() {
  if (prefersReducedMotion()) return;
  const colors = ['#c6f24e', '#ff5d73', '#57c4ff', '#ffd23f', '#b69cff'];
  const burst = (x: number) =>
    confetti({ particleCount: 70, spread: 70, startVelocity: 45, origin: { x, y: 0.5 }, colors, scalar: 1.1 });
  burst(0.25);
  burst(0.75);
}

export function Receipt({ bill }: { bill: Bill }) {
  const { summary, perPerson, people, personIndex, mode, payerId, charges } = bill;
  const receiptRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<ShareStatus>('idle');
  const [busy, setBusy] = useState(false);

  const payerName = payerId ? people.find((p) => p.id === payerId)?.name ?? null : null;
  const servicePct = Math.round((charges.serviceChargeRate ?? 0.1) * 1000) / 10;
  const reduce = useReducedMotion();

  // Order number + timestamp are generated once on mount (kept out of render to
  // stay pure — Math.random()/new Date() are side effects).
  const [meta, setMeta] = useState({ orderNo: 0, stamp: '' });
  useEffect(() => {
    // One-time cosmetic init on mount (random receipt no. + timestamp).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMeta({
      orderNo: Math.floor(1000 + Math.random() * 9000),
      stamp: new Date().toLocaleString('en-MY', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(fireConfetti, 250);
    return () => clearTimeout(t);
  }, []);

  // ── Capture the visible receipt to a PNG ──
  async function renderBlob(): Promise<Blob | null> {
    if (!receiptRef.current) return null;
    // skipFonts avoids a noisy (harmless) cross-origin read of Google Fonts CSS;
    // the browser still rasterises with the already-loaded Space Mono.
    return toBlob(receiptRef.current, {
      pixelRatio: 2,
      backgroundColor: '#fffdf8',
      cacheBust: true,
      skipFonts: true,
    });
  }

  async function copyImage() {
    setBusy(true);
    try {
      const blob = await renderBlob();
      if (!blob) throw new Error('render failed');
      const canCopy =
        typeof ClipboardItem !== 'undefined' && !!navigator.clipboard && 'write' in navigator.clipboard;
      if (canCopy) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setStatus('copied');
      } else {
        downloadBlob(blob, 'splitzy-receipt.png');
        setStatus('saved');
      }
    } catch {
      setStatus('error');
    } finally {
      setBusy(false);
      setTimeout(() => setStatus('idle'), 2600);
    }
  }

  async function saveImage() {
    setBusy(true);
    try {
      const blob = await renderBlob();
      if (!blob) throw new Error('render failed');
      downloadBlob(blob, 'splitzy-receipt.png');
      setStatus('saved');
    } catch {
      setStatus('error');
    } finally {
      setBusy(false);
      setTimeout(() => setStatus('idle'), 2600);
    }
  }

  const primaryLabel =
    status === 'copied'
      ? '✅ Copied! Paste in the chat'
      : status === 'saved'
        ? '✅ Saved to device'
        : status === 'error'
          ? '⚠️ Try “Save image”'
          : busy
            ? '⏳ Snapping…'
            : '📸 Copy receipt';

  return (
    <div className="flex flex-col items-center">
      {/* The printed receipt (visible + captured to image) */}
      <motion.div
        ref={receiptRef}
        initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)', y: -10 }}
        animate={{ clipPath: 'inset(0 0 0% 0)', y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="receipt-paper w-full max-w-sm px-6 py-7 font-mono text-ink"
      >
        <div className="text-center">
          <p className="text-2xl font-extrabold tracking-tight">SPLITZY</p>
          <p className="text-[11px] tracking-[0.3em] text-ink/60">GROUP RECEIPT</p>
          <p className="mt-1 text-[11px] text-ink/60">
            #{meta.orderNo} · {meta.stamp}
          </p>
        </div>

        <Divider />

        <dl className="space-y-1 text-sm">
          <Row label="Subtotal" value={formatRM(summary.subtotal)} />
          {charges.serviceCharge && (
            <Row label={`Service charge ${servicePct}%`} value={formatRM(summary.serviceCharge)} />
          )}
          {charges.sst && <Row label="SST 6%" value={formatRM(summary.sst)} />}
          {!charges.serviceCharge && !charges.sst && (
            <Row label="No service charge / SST" value="—" />
          )}
        </dl>

        <Divider />

        <div className="flex items-baseline justify-between">
          <span className="text-base font-extrabold">TOTAL</span>
          <span className="text-2xl font-extrabold tabular-nums">
            <RollingMoney value={summary.total} />
          </span>
        </div>

        <Divider />

        <p className="mb-2 text-[11px] tracking-[0.3em] text-ink/60">
          {payerName ? `SETTLE UP WITH ${payerName.toUpperCase()}` : 'EVERYONE PAYS'}
        </p>
        <ul className="space-y-1.5 text-sm">
          {perPerson.map((p) => {
            const isPayer = p.personId === payerId;
            return (
              <li key={p.personId} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span aria-hidden>{avatarFor(personIndex(p.personId))}</span>
                  <span className="truncate font-bold">{p.name}</span>
                  {payerName && !isPayer && (
                    <span className="text-[11px] text-ink/50">owes {payerName}</span>
                  )}
                  {isPayer && <span className="text-[11px] text-ink/50">paid the bill</span>}
                </span>
                <span className="font-extrabold tabular-nums">
                  <AnimatedRM value={isPayer ? summary.total : p.total} />
                </span>
              </li>
            );
          })}
          {people.length === 0 && (
            <li className="py-2 text-center text-ink/50">Add people to see the split</li>
          )}
        </ul>

        <Divider />

        <p className="text-center text-[11px] text-ink/60">THANK YOU · MAKAN AGAIN SOON ✌️</p>
        <div className="barcode mt-3" aria-hidden />
        <p className="mt-1 text-center text-[10px] tracking-[0.3em] text-ink/50">
          {payerName
            ? `PAID BY ${payerName.toUpperCase()}`
            : mode === 'items'
              ? 'PAID BY ITEM'
              : 'SPLIT EVENLY'}
        </p>
      </motion.div>

      {/* Share */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <motion.button
          type="button"
          onClick={copyImage}
          disabled={busy}
          whileTap={{ scale: 0.95 }}
          aria-live="polite"
          className="brutal brutal-press rounded-2xl bg-coral px-6 py-3 font-extrabold text-white disabled:opacity-60"
        >
          {primaryLabel}
        </motion.button>
        <motion.button
          type="button"
          onClick={saveImage}
          disabled={busy}
          whileTap={{ scale: 0.95 }}
          className="brutal brutal-press rounded-2xl bg-surface px-5 py-3 font-extrabold disabled:opacity-60"
        >
          ⬇️ Save image
        </motion.button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink/70">{label}</dt>
      <dd className="font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function Divider() {
  return <div className="my-3 border-t-2 border-dashed border-ink/30" />;
}
