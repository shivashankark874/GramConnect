import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Coins, Loader2, Sparkles } from 'lucide-react';
import {
  DEFAULT_REWARD_RULES,
  ScratchCard,
  coinsToRupees,
} from '../types/cleanEarn';

interface ScratchCardWidgetProps {
  card: ScratchCard;
  onClaim: (cardId: string) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}

export const ScratchCardWidget: React.FC<ScratchCardWidgetProps> = ({ card, onClaim }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const claimedTriggeredRef = useRef(false);

  const [revealed, setRevealed] = useState(card.status === 'claimed');
  const [scratchProgress, setScratchProgress] = useState(card.status === 'claimed' ? 100 : 0);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState('');

  const rule = DEFAULT_REWARD_RULES[card.category];

  useEffect(() => {
    if (card.status === 'claimed') {
      setRevealed(true);
      setScratchProgress(100);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Metallic smart-village emerald/navy foil surface
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#10243E');
    grad.addColorStop(0.5, '#173756');
    grad.addColorStop(1, '#0D3331');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric diagonal sheen lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
      ctx.stroke();
    }

    // Center prompt copy on foil
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch to Reveal Verified Reward', w / 2, h / 2 - 6);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillText(card.reportId, w / 2, h / 2 + 18);
  }, [card.id, card.reportId, card.status]);

  const triggerClaim = async () => {
    if (card.status === 'claimed' || claiming || claimedTriggeredRef.current) return;
    claimedTriggeredRef.current = true;
    setClaiming(true);
    setClaimError('');
    try {
      const res = await onClaim(card.id);
      if (!res.ok) {
        claimedTriggeredRef.current = false;
        setClaimError(res.error ?? 'Unable to claim reward.');
      } else {
        setRevealed(true);
        setScratchProgress(100);
      }
    } finally {
      setClaiming(false);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed || card.status === 'claimed') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    // Sample alpha channel sparsely to estimate scratch coverage
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const stride = 32;
    const totalSamples = Math.floor(pixels.length / (4 * stride));
    for (let i = 3; i < pixels.length; i += 4 * stride) {
      if (pixels[i] === 0) cleared += 1;
    }
    const pct = Math.min(100, Math.round((cleared / Math.max(1, totalSamples)) * 100));
    setScratchProgress(pct);

    if (pct >= 42) {
      setRevealed(true);
      void triggerClaim();
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D8E2EE] bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
      {/* Header metadata */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E5EDF5] px-5 py-3.5 dark:border-[#1E3250]">
        <div className="min-w-0">
          <div className="font-mono text-xs font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
            {card.id}
          </div>
          <div className="truncate text-xs text-[#64748B] dark:text-[#8A9BB2]">
            Report {card.reportId} · {rule.label}
          </div>
        </div>
        <span
          className={`text-xs font-semibold whitespace-nowrap ${
            card.status === 'claimed'
              ? 'text-[#0E9F6E] dark:text-[#19C37D]'
              : 'text-[#0284C7] dark:text-[#38BDF8]'
          }`}
        >
          {card.status === 'claimed' ? 'Redeemed' : 'Ready to Scratch'}
        </span>
      </div>

      {/* Interactive Scratch Viewport */}
      <div className="p-5">
        <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[#0E9F6E]/30 bg-gradient-to-br from-[#ECFDF5] via-[#F0F9FF] to-white dark:border-[#19C37D]/35 dark:from-[#0B2220] dark:via-[#0D1E32] dark:to-[#101B2D]">
          {/* Underlying Verified Reward Layer */}
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
              <Coins className="h-4 w-4" />
              Verified {rule.label} Reward
            </div>
            <div className="mt-2 font-mono text-4xl font-bold tracking-tight text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
              +{card.rewardCoins}{' '}
              <span className="text-lg font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
                Coins
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-[#475569] tabular-nums dark:text-[#A7B3C5]">
              Prototype Value: ₹{coinsToRupees(card.rewardCoins)} equivalent (10 coins = ₹1)
            </div>
            {card.status === 'claimed' && card.claimedAt && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Credited to Wallet · One-time claim complete
              </div>
            )}
          </div>

          {/* Scratchable Metallic Foil Canvas */}
          {!revealed && card.status !== 'claimed' && (
            <canvas
              ref={canvasRef}
              width={420}
              height={176}
              onPointerDown={(e) => {
                isDrawingRef.current = true;
                (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!isDrawingRef.current) return;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                isDrawingRef.current = false;
              }}
              onPointerCancel={() => {
                isDrawingRef.current = false;
              }}
              className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
              aria-label={`Scratch card ${card.id} for report ${card.reportId}`}
            />
          )}
        </div>

        {/* Accessible Controls & Claim Status */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {card.status === 'claimed' ? (
            <span className="text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
              Approved by {card.issuedBy}
            </span>
          ) : (
            <>
              <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                Scratched: {scratchProgress}%
              </span>
              <button
                type="button"
                disabled={claiming}
                onClick={() => void triggerClaim()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
              >
                {claiming ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Crediting Wallet...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Reveal & Claim +{card.rewardCoins} Coins
                  </>
                )}
              </button>
            </>
          )}
        </div>

        {claimError && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-red-300">
            {claimError}
          </p>
        )}
      </div>
    </div>
  );
};
