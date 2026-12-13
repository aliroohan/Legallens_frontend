import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ChevronDown, ChevronUp, FileDown, RefreshCw } from 'lucide-react';
import { filesApi } from '../../api/files.api';
import { forensicsApi } from '../../api/forensics.api';
import { reportsApi } from '../../api/reports.api';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import type { ForensicResult, ModuleResult } from '../../types';
import { MODULE_TITLES, fusionLine, MODULE_KEYS, scoreColor } from '../../utils/forensics';
import { ModuleFindings } from '../../components/forensics/ModuleFindings';
import { apiErrorMessage } from '../../utils/homePath';
import styles from './CaseWorkspace.module.css';


export const ForensicsPanel = ({ caseId }: { caseId: string }) => {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState('');
  const [activeModule, setActiveModule] = useState<string>('');
  const [reportsOpen, setReportsOpen] = useState(false);
  const [imageMenuOpen, setImageMenuOpen] = useState(false);

  const filesQuery = useQuery({ queryKey: ['files', caseId], queryFn: () => filesApi.list(caseId) });
  const resultsQuery = useQuery({
    queryKey: ['forensics-case', caseId],
    queryFn: () => forensicsApi.listForCase(caseId),
  });
  const reportsQuery = useQuery({ queryKey: ['reports', caseId], queryFn: () => reportsApi.list(caseId) });

  const images = useMemo(
    () => (filesQuery.data ?? []).filter((f) => f.fileCategory === 'image'),
    [filesQuery.data]
  );

  const activeId = selectedId || images[0]?.fileId || '';
  const activeImage = images.find((img) => img.fileId === activeId);
  const originalUrl =
    (activeImage as { workingCopyPath?: string; storagePath?: string } | undefined)?.workingCopyPath ||
    (activeImage as { storagePath?: string } | undefined)?.storagePath ||
    '';

  const latestByFile = useMemo(() => {
    const map = new Map<string, ForensicResult>();
    for (const item of resultsQuery.data ?? []) {
      const prev = map.get(item.fileId);
      const itemTime = new Date((item as { analyzedAt?: string; createdAt?: string }).analyzedAt || (item as { createdAt?: string }).createdAt || 0).getTime();
      const prevTime = prev ? new Date((prev as { analyzedAt?: string; createdAt?: string }).analyzedAt || (prev as { createdAt?: string }).createdAt || 0).getTime() : -1;
      if (!prev || itemTime > prevTime) {
        map.set(item.fileId, item);
      }
    }
    return map;
  }, [resultsQuery.data]);

  const latest = activeId ? latestByFile.get(activeId) : undefined;

  const analyze = useMutation({
    mutationFn: () => forensicsApi.analyze(activeId),
    onSuccess: () => {
      toast.success('Forensic analysis completed.');
      queryClient.invalidateQueries({ queryKey: ['forensics-case', caseId] });
      queryClient.invalidateQueries({ queryKey: ['files', caseId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Analysis failed.')),
  });

  const exportReport = useMutation({
    // Report on the image selected in the Evidence picker, not the whole case.
    mutationFn: () => reportsApi.exportCase(caseId, activeId),
    onSuccess: async (report) => {
      toast.success('Report exported.');
      queryClient.invalidateQueries({ queryKey: ['reports', caseId] });
      if (report.reportId) {
        try {
          await reportsApi.download(caseId, report.reportId);
        } catch (err) {
          toast.error(apiErrorMessage(err, 'Report exported, but download failed.'));
        }
      }
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to export report.')),
  });

  const downloadReport = async (reportId: string) => {
    try {
      await reportsApi.download(caseId, reportId);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Unable to download report.'));
    }
  };

  if (filesQuery.isLoading || resultsQuery.isLoading) return <Spinner />;

  if (images.length === 0) {
    return (
      <div className={styles.emptyArea}>
        <h3>No image evidence</h3>
        <p>Upload an image in Evidence to run forensic analysis.</p>
      </div>
    );
  }

  const availableModules = latest
    ? MODULE_KEYS.filter((k) => Boolean(latest.modules[k]))
    : [];
  const selectedModKey =
    (activeModule && availableModules.includes(activeModule as (typeof MODULE_KEYS)[number])
      ? activeModule
      : availableModules[0]) || '';
  const selectedMod: ModuleResult | undefined =
    latest && selectedModKey ? latest.modules[selectedModKey as (typeof MODULE_KEYS)[number]] : undefined;

  const fusionScore = latest?.fusionScore ?? null;
  const fusionPct = fusionScore === null ? 0 : Math.min(100, Math.max(0, Math.round(fusionScore * 100)));
  const fusionRingColor = scoreColor(fusionScore);
  const verdictTone =
    latest?.authenticityLabel === 'Authentic'
      ? 'success'
      : latest?.authenticityLabel === 'Highly Manipulated'
        ? 'danger'
        : 'warning';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Top Slim Command Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          padding: '12px 16px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.05)',
        }}
      >
        {/* Left: Custom Evidence Dropdown */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Evidence</span>
          <button
            type="button"
            onClick={() => setImageMenuOpen((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '7px 12px',
              borderRadius: 11,
              border: imageMenuOpen ? '1.5px solid var(--color-earth)' : '1.5px solid var(--color-earth)',
              background: '#f8fafc',
              fontSize: 13,
              fontWeight: 600,
              color: '#0f172a',
              maxWidth: 260,
              cursor: 'pointer',
              boxShadow: imageMenuOpen ? '0 0 0 3px var(--color-earth-soft)' : 'none',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeImage?.originalName || 'Select image'}
            </span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {imageMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 62,
                minWidth: 240,
                maxWidth: 320,
                padding: 6,
                borderRadius: 14,
                background: '#ffffff',
                border: '1px solid var(--color-earth)',
                boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.14)',
                zIndex: 30,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {images.map((img) => {
                const isSelected = img.fileId === activeId;
                return (
                  <button
                    key={img.fileId}
                    type="button"
                    onClick={() => {
                      setSelectedId(img.fileId || '');
                      setActiveModule('');
                      setImageMenuOpen(false);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '8px 11px',
                      borderRadius: 9,
                      border: 'none',
                      background: isSelected ? 'var(--sage-light)' : 'transparent',
                      color: isSelected ? 'var(--color-primary)' : '#0f172a',
                      fontSize: 13,
                      fontWeight: isSelected ? 600 : 500,
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {img.originalName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Center: Compact Fusion Gauge + Verdict */}
        {latest && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="44" height="44" viewBox="0 0 44 44" style={{ flexShrink: 0 }}>
              <circle cx="22" cy="22" r="18" fill="none" stroke="#e2e8f0" strokeWidth="4" />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke={fusionRingColor}
                strokeWidth="4"
                strokeDasharray={`${(fusionPct / 100) * 113.1} 113.1`}
                strokeLinecap="round"
                transform="rotate(-90 22 22)"
              />
              <text
                x="22"
                y="26"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#0f172a"
              >
                {fusionScore === null ? '—' : `${fusionPct}%`}
              </text>
            </svg>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Fusion Score</span>
                <StatusBadge
                  label={latest.authenticityLabel || latest.status}
                  tone={latest.authenticityLabel ? verdictTone : 'neutral'}
                />
              </div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                {fusionLine(latest.fusionScore)}
              </div>
            </div>
          </div>
        )}

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Button
            type="button"
            size="sm"
            icon={<RefreshCw size={14} />}
            isLoading={analyze.isPending}
            disabled={!activeId}
            onClick={() => analyze.mutate()}
          >
            Reanalyze
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={<FileDown size={14} />}
            isLoading={exportReport.isPending}
            disabled={!activeId}
            onClick={() => exportReport.mutate()}
          >
            Export PDF
          </Button>
        </div>
      </div>

      {/* Main 2-Column Forensic Workbench */}
      {!latest ? (
        <div className={styles.emptyArea}>
          <h3>Analysis not stored yet</h3>
          <p>Image uploads start analysis automatically, or click Reanalyze above.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28, marginTop: 8 }}>
          {/* Centered Technique Pills above the image */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            {availableModules.map((key) => {
              const isActive = key === selectedModKey;
              const label = MODULE_TITLES[key] || key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveModule(key)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: isActive ? '1px solid var(--sage-dark)' : '1px solid #cbd5e1',
                    background: isActive ? 'var(--sage-dark)' : '#ffffff',
                    color: isActive ? '#ffffff' : '#0f172a',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 4px 12px -2px var(--sage-soft)' : 'none',
                    transition: 'all 150ms ease',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.8fr) minmax(280px, 1fr)',
              gap: 18,
              alignItems: 'start',
            }}
          >
            {/* Left: Interactive DIP Image Canvas */}
            <div
              style={{
                background: '#0f172a',
                borderRadius: 16,
                border: '1px solid #1e293b',
                overflow: 'hidden',
                color: '#f8fafc',
              }}
            >
              {/* Canvas Toolbar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '10px 14px',
                  borderBottom: '1px solid #1e293b',
                  background: '#0b1220',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>
                  {MODULE_TITLES[selectedModKey] || selectedModKey}
                </span>
            </div>

            {/* Canvas Viewport */}
            <div style={{ padding: 16 }}>
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 380,
                  borderRadius: 10,
                  overflow: 'hidden',
                  background: '#020617',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {selectedModKey === 'exif' ? (
                  <MetadataTable data={selectedMod?.details?.data} />
                ) : selectedMod?.heatmapBase64 ? (
                  <img
                    src={`data:image/png;base64,${selectedMod.heatmapBase64}`}
                    alt={`${MODULE_TITLES[selectedModKey] || selectedModKey} heatmap`}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                ) : originalUrl ? (
                  <img
                    src={originalUrl}
                    alt="Original evidence"
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                ) : null}
              </div>
              {!selectedMod?.heatmapBase64 && selectedModKey !== 'exif' && (
                <p style={{ margin: '10px 0 0', fontSize: 12, color: '#94a3b8' }}>
                  No visual heatmap for this technique — inspect findings on the right.
                </p>
              )}
            </div>
          </div>

          {/* Right: Signal & Score Inspector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28, marginTop: 8 }}>
            {/* Signal Breakdown */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 14,
                padding: 14,
              }}
            >
              <h3 className={styles.cardTitle} style={{ margin: '0 0 10px', fontSize: 14 }}>
                Signal Breakdown
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {availableModules.map((key) => {
                  const mod = latest.modules[key]!;
                  const isSelected = key === selectedModKey;
                  const pct = mod.subScore === null ? 0 : Math.min(100, Math.round(mod.subScore * 100));
                  const barColor = scoreColor(mod.subScore);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveModule(key)}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: isSelected ? '1px solid var(--sage-dark)' : '1px solid #e2e8f0',
                        background: isSelected ? 'var(--sage-light)' : '#f8fafc',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
                        <span>{MODULE_TITLES[key] || key}</span>
                        <span style={{ fontFamily: 'monospace' }}>
                          {mod.subScore === null ? 'n/a' : mod.subScore.toFixed(2)}
                        </span>
                      </div>
                      <div style={{ height: 5, borderRadius: 999, background: '#e2e8f0', marginTop: 6, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: 999 }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Technique Findings */}
            {selectedMod && (
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  padding: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <h3 className={styles.cardTitle} style={{ margin: 0, fontSize: 14 }}>
                    {MODULE_TITLES[selectedModKey] || selectedModKey}
                  </h3>
                  <StatusBadge
                    label={selectedMod.details?.inconclusive ? 'inconclusive' : selectedMod.status.replace('_', ' ')}
                    tone={selectedMod.status === 'success' ? 'success' : selectedMod.status === 'failed' ? 'danger' : 'neutral'}
                  />
                </div>
                <ModuleFindings result={selectedMod} />
              </div>
            )}
          </div>
        </div>
        </div>
      )}

      {/* Bottom Collapsible Saved Reports Drawer */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        <button
          type="button"
          onClick={() => setReportsOpen((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            background: '#f8fafc',
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            color: '#0f172a',
          }}
        >
          <span>Saved Reports ({(reportsQuery.data ?? []).length})</span>
          {reportsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {reportsOpen && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0' }}>
            {(reportsQuery.data ?? []).length === 0 ? (
              <p className={styles.muted} style={{ margin: 0 }}>
                No reports exported yet.
              </p>
            ) : (
              <div className={styles.fileList}>
                {(reportsQuery.data ?? []).map((report) => (
                  <div key={report.reportId} className={styles.reportRow}>
                    <div>
                      <div className={styles.fileName}>{report.title}</div>
                      <div className={styles.muted}>
                        {report.createdAt ? new Date(report.createdAt).toLocaleString() : 'Date unavailable'}
                      </div>
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => downloadReport(report.reportId)}>
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/** Metadata (EXIF) fields as a two-column table; nested values such as GPS are shown as "key: value" pairs. */
function MetadataTable({ data }: { data?: Record<string, unknown> }) {
  const rows = Object.entries(data ?? {});
  if (rows.length === 0) {
    return <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>No metadata fields were extracted from this image.</p>;
  }
  const show = (value: unknown) =>
    value && typeof value === 'object'
      ? Object.entries(value as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`).join(', ')
      : String(value ?? '—');
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'auto', alignSelf: 'stretch' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: '#e2e8f0' }}>
        <caption style={{ textAlign: 'left', padding: '0 12px 10px', color: '#94a3b8', fontSize: 12 }}>
          {rows.length} metadata field{rows.length === 1 ? '' : 's'} extracted
        </caption>
        <thead>
          <tr style={{ position: 'sticky', top: 0, background: '#0b1220' }}>
            <th scope="col" style={{ textAlign: 'left', padding: '10px 12px', color: '#94a3b8', fontWeight: 600, width: '40%' }}>
              Field
            </th>
            <th scope="col" style={{ textAlign: 'left', padding: '10px 12px', color: '#94a3b8', fontWeight: 600 }}>
              Value
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([field, value]) => (
            <tr key={field} style={{ borderTop: '1px solid #1e293b' }}>
              <th scope="row" style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 500, color: '#cbd5e1' }}>
                {field}
              </th>
              <td style={{ padding: '10px 12px', fontFamily: 'ui-monospace, monospace', wordBreak: 'break-word' }}>{show(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
