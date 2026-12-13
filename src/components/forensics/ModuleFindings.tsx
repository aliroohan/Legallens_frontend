import type { ReactNode } from 'react';
import type { ModuleResult } from '../../types';
import { scoreColor } from '../../utils/forensics';

/** Bold every number (scores, counts, percentages, Q=85) so the key figures stand out. */
function emphasiseNumbers(text: string): ReactNode[] {
  return text.split(/(\d+(?:\.\d+)?%?)/g).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}

const sectionLabel = {
  margin: '12px 0 6px',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase' as const,
  color: '#64748b',
};

/** A technique's result as: verdict, what the check does, what it found, and any warning signs. */
export function ModuleFindings({ result }: { result: ModuleResult }) {
  const { summary, description, findings = [], flags = [] } = result.details ?? {};

  // Results saved before verdicts existed only have the plain explanation.
  if (!summary && findings.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
        {result.explanation || 'No additional explanation provided.'}
      </p>
    );
  }

  return (
    <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
      {summary && (
        <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            aria-hidden="true"
            style={{ width: 8, height: 8, borderRadius: 999, background: scoreColor(result.subScore), flexShrink: 0 }}
          />
          <strong style={{ color: '#0f172a' }}>{summary}</strong>
        </p>
      )}

      {description && (
        <p style={{ margin: '6px 0 0', color: '#64748b' }}>
          <em>{description}</em>
        </p>
      )}

      {findings.length > 0 && (
        <>
          <h4 style={sectionLabel}>What we found</h4>
          <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', display: 'grid', gap: 4 }}>
            {findings.map((finding, i) => (
              <li key={i}>{emphasiseNumbers(finding)}</li>
            ))}
          </ul>
        </>
      )}

      {flags.length > 0 && (
        <>
          <h4 style={{ ...sectionLabel, color: '#b45309' }}>Warning signs</h4>
          <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', display: 'grid', gap: 4, color: '#92400e' }}>
            {flags.map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
