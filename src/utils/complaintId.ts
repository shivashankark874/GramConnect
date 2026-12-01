import { Complaint } from '../types/gramconnect';

const SEQUENCE_STORAGE_KEY = 'gramconnect_complaint_seq_v1';

/**
 * Generates a guaranteed unique, human-readable Complaint ID such as GC-2026-00125.
 * Uses both the highest existing sequence for the current year and a persisted
 * monotonic counter so duplicate IDs cannot occur even across reloads or deletions.
 */
export function generateUniqueComplaintId(existingComplaints: Complaint[]): string {
  const year = new Date().getFullYear();
  const prefix = `GC-${year}-`;
  const existingIds = new Set(existingComplaints.map((c) => c.id.trim().toUpperCase()));

  let highestSeq = 122; // Continues cleanly after initial sample complaints (0117..0122)

  for (const complaint of existingComplaints) {
    const match = /^GC-(\d{4})-(\d+)$/i.exec(complaint.id.trim());
    if (match && Number(match[1]) === year) {
      const parsed = Number.parseInt(match[2], 10);
      if (Number.isFinite(parsed) && parsed > highestSeq) {
        highestSeq = parsed;
      }
    }
  }

  try {
    const rawStored = window.localStorage.getItem(SEQUENCE_STORAGE_KEY);
    if (rawStored) {
      const parsedStored = JSON.parse(rawStored) as { year?: number; seq?: number };
      if (
        parsedStored &&
        parsedStored.year === year &&
        typeof parsedStored.seq === 'number' &&
        Number.isFinite(parsedStored.seq) &&
        parsedStored.seq > highestSeq
      ) {
        highestSeq = parsedStored.seq;
      }
    }
  } catch {
    // Fallback cleanly to scanning existing complaints if counter storage is unreadable
  }

  let nextSeq = highestSeq + 1;
  let candidate = `${prefix}${String(nextSeq).padStart(5, '0')}`;

  while (existingIds.has(candidate.toUpperCase())) {
    nextSeq += 1;
    candidate = `${prefix}${String(nextSeq).padStart(5, '0')}`;
  }

  try {
    window.localStorage.setItem(
      SEQUENCE_STORAGE_KEY,
      JSON.stringify({ year, seq: nextSeq }),
    );
  } catch {
    // Non-fatal: primary complaint storage handles persistence verification
  }

  return candidate;
}

/**
 * Copies text to clipboard using the modern Clipboard API with a DOM textarea
 * fallback so copying still succeeds in restricted iframe contexts.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
