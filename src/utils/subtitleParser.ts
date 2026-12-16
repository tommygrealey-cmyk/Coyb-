import { SubtitleCue } from '../types/iptv';

function parseTimestampToSeconds(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]) || 0;
    const m = Number(parts[1]) || 0;
    const s = Number(parts[2]) || 0;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const m = Number(parts[0]) || 0;
    const s = Number(parts[1]) || 0;
    return m * 60 + s;
  }
  return Number(clean) || 0;
}

export function parseSubtitleContent(rawContent: string): SubtitleCue[] {
  const normalized = rawContent
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let idx = 1;

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    const timingLineIndex = lines.findIndex((l) => l.includes('-->'));
    if (timingLineIndex === -1) continue;

    const timingLine = lines[timingLineIndex];
    const [rawStart, rawEndPart] = timingLine.split('-->');
    if (!rawStart || !rawEndPart) continue;

    const rawEnd = rawEndPart.trim().split(/\s+/)[0];
    const startSec = parseTimestampToSeconds(rawStart);
    const endSec = parseTimestampToSeconds(rawEnd);
    if (endSec <= startSec) continue;

    const textLines = lines
      .slice(timingLineIndex + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\{\\[^}]+\}/g, '')
      .trim();

    if (!textLines) continue;

    cues.push({
      id: idx++,
      startSec,
      endSec,
      text: textLines,
    });
  }

  cues.sort((a, b) => a.startSec - b.startSec);
  return cues;
}

/**
 * Given current video playback time (in seconds), plus user sync calibration:
 * - offsetSec: positive shifts subtitles LATER; negative shifts subtitles EARLIER
 * - fpsScale: stretches timeline (e.g. 1.0427 for 23.976->25fps drift compensation)
 */
export function findActiveSubtitleCue(
  cues: SubtitleCue[],
  videoTimeSec: number,
  offsetSec: number,
  fpsScale = 1
): SubtitleCue | null {
  if (cues.length === 0) return null;
  const targetCueTime = (videoTimeSec - offsetSec) / (fpsScale || 1);

  // Binary search for fast lookup across 2,000+ cue files
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cue = cues[mid];
    if (targetCueTime < cue.startSec) {
      hi = mid - 1;
    } else if (targetCueTime > cue.endSec) {
      lo = mid + 1;
    } else {
      return cue;
    }
  }
  return null;
}

export function formatSubtitleTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
