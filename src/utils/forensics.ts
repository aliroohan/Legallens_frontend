import type { AuthenticityLabel, ForensicResult } from '../types';

export const LABEL_MEANING: Record<AuthenticityLabel, string> = {
  Authentic: 'The checks did not find strong signs of manipulation.',
  Suspicious: 'Some checks disagree. Review the module details before relying on this file.',
  'Highly Manipulated': 'Several checks found strong signs the image was altered.',
};

// Every forensic module the UI renders, in display order. Shared by the Evidence and Forensics
// panels so a new module only has to be added here.
export const MODULE_KEYS = ['exif', 'ela', 'copyMove', 'noise', 'lighting', 'deepfake', 'lightingShadow'] as const;

export const MODULE_TITLES: Record<string, string> = {
  exif: 'Metadata',
  ela: 'Error-level analysis',
  copyMove: 'Copy-move',
  noise: 'Noise',
  lighting: 'Image splicing',
  splicing: 'Splicing',
  deepfake: 'Compression artifacts',
  lightingShadow: 'Lighting & shadow',
};

export function fusionLine(score: number | null): string {
  if (score === null) return 'Fusion score is not ready yet.';
  return `Fusion score ${score.toFixed(2)} of 1. A higher score means more signs of manipulation.`;
}

export function summarizeResults(results: ForensicResult[]) {
  const summary = {
    authentic: 0,
    suspicious: 0,
    manipulated: 0,
    running: 0,
    failed: 0,
  };

  for (const result of results) {
    if (result.status === 'pending' || result.status === 'processing') {
      summary.running += 1;
    } else if (result.status === 'failed') {
      summary.failed += 1;
    } else if (result.authenticityLabel === 'Authentic') {
      summary.authentic += 1;
    } else if (result.authenticityLabel === 'Suspicious') {
      summary.suspicious += 1;
    } else if (result.authenticityLabel === 'Highly Manipulated') {
      summary.manipulated += 1;
    }
  }

  return summary;
}

/** Score colour: green below 0.35, amber below 0.7, red above. Matches the backend's verdict wording. */
export function scoreColor(score: number | null): string {
  if (score === null) return '#94a3b8';
  if (score < 0.35) return '#10b981';
  if (score < 0.7) return '#f59e0b';
  return '#ef4444';
}
