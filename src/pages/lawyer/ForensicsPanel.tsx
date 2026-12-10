import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { filesApi } from '../../api/files.api';
import { forensicsApi } from '../../api/forensics.api';
import { reportsApi } from '../../api/reports.api';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import type { ForensicResult, ModuleResult } from '../../types';
import { LABEL_MEANING, MODULE_TITLES, fusionLine, summarizeResults, MODULE_KEYS } from '../../utils/forensics';
import { apiErrorMessage } from '../../utils/homePath';
import styles from './CaseWorkspace.module.css';


function ModuleCard({ moduleKey, result }: { moduleKey: string; result: ModuleResult }) {
  const title = MODULE_TITLES[moduleKey] || result.details?.sourceName || 'Module';
  const inconclusive = result.details?.inconclusive === true;
  const badgeLabel = inconclusive ? 'inconclusive' : result.status.replace('_', ' ');
  return (
    <div className={styles.infoCard}>
      <div className={styles.detailRow}>
        <h3 className={styles.cardTitle}>{title}</h3>
        <StatusBadge label={badgeLabel} tone={result.status === 'success' ? 'success' : result.status === 'failed' ? 'danger' : 'neutral'} />
      </div>
      <p className={styles.muted}>
        {inconclusive
          ? 'Inconclusive: not enough evidence'
          : `Score ${result.subScore === null ? 'n/a' : result.subScore.toFixed(2)}`}
      </p>
      <p>{result.explanation}</p>
      {result.heatmapBase64 && (
        <img className={styles.heatmap} alt={`${title} visualization`} src={`data:image/png;base64,${result.heatmapBase64}`} />
      )}
    </div>
  );
}

export const ForensicsPanel = ({ caseId }: { caseId: string }) => {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');

  const filesQuery = useQuery({ queryKey: ['files', caseId], queryFn: () => filesApi.list(caseId) });
  const resultsQuery = useQuery({
    queryKey: ['forensics', caseId],
    queryFn: () => forensicsApi.listForCase(caseId),
    refetchInterval: 8000,
  });
  const reportsQuery = useQuery({ queryKey: ['reports', caseId], queryFn: () => reportsApi.list(caseId) });

  const images = (filesQuery.data ?? []).filter((file) => file.fileCategory === 'image');
  const results = resultsQuery.data ?? [];
  const summary = useMemo(() => summarizeResults(results), [results]);
  const resultByFile = useMemo(() => new Map(results.map((result) => [result.fileId, result])), [results]);

  const visibleImages = images.filter((image) => image.originalName.toLowerCase().includes(search.trim().toLowerCase()));
  const activeId = selectedId || visibleImages[0]?.id || images[0]?.id || '';
  const latest = resultByFile.get(activeId);

  const analyze = useMutation({
    mutationFn: () => forensicsApi.analyze(activeId),
    onSuccess: () => {
      toast.success('Analysis finished.');
      queryClient.invalidateQueries({ queryKey: ['forensics', caseId] });
      queryClient.invalidateQueries({ queryKey: ['files', caseId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Analysis could not be completed.')),
  });

  const reverse = useMutation({
    mutationFn: () => forensicsApi.reverseSearch(activeId),
    onSuccess: (data) => toast.success(data.message || 'Reverse search finished with no external matches.'),
    onError: (error) => toast.error(apiErrorMessage(error, 'Reverse search failed.')),
  });

  const exportReport = useMutation({
    mutationFn: () => reportsApi.exportCase(caseId),
    onSuccess: async (report) => {
      toast.success('Report generated.');
      queryClient.invalidateQueries({ queryKey: ['reports', caseId] });
      try {
        await reportsApi.download(caseId, report.reportId);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'The report was saved, but the download failed.');
      }
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not export the report.')),
  });

  const downloadReport = async (reportId: string) => {
    try {
      await reportsApi.download(caseId, reportId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not download the report.');
    }
  };

  if (filesQuery.isLoading || resultsQuery.isLoading) {
    return <div className={styles.emptyArea}><Spinner /></div>;
  }

  return (
    <div className={styles.tabContent}>
      <div className={styles.infoCard}>
        <h3 className={styles.cardTitle}>Case outcome</h3>
        <div className={styles.summaryGrid}>
          <Stat label="Authentic" value={summary.authentic} />
          <Stat label="Suspicious" value={summary.suspicious} />
          <Stat label="Highly manipulated" value={summary.manipulated} />
          <Stat label="Still running" value={summary.running} />
          <Stat label="Failed" value={summary.failed} />
        </div>
        <div className={styles.legend}>
          <p>The fusion score runs from 0 to 1. A higher score means more signs of manipulation.</p>
          <p><strong>Authentic.</strong> {LABEL_MEANING.Authentic}</p>
          <p><strong>Suspicious.</strong> {LABEL_MEANING.Suspicious}</p>
          <p><strong>Highly Manipulated.</strong> {LABEL_MEANING['Highly Manipulated']}</p>
        </div>
      </div>

      {images.length === 0 ? (
        <div className={styles.emptyArea}>
          <h3>No images to analyze</h3>
          <p>Upload an image on the Evidence Files tab. Documents, video, and audio stay in the vault without image analysis.</p>
        </div>
      ) : (
        <>
          <div className={styles.infoCard}>
            <label className={styles.detailLabel} htmlFor="forensic-search">Find an image</label>
            <input
              id="forensic-search"
              className={styles.searchInput}
              value={search}
              placeholder="Search by file name"
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className={styles.resultList}>
              {visibleImages.length === 0 ? (
                <p className={styles.muted}>No images match that search.</p>
              ) : visibleImages.map((image) => {
                const result = resultByFile.get(image.id);
                return (
                  <button
                    key={image.id}
                    type="button"
                    className={`${styles.resultButton} ${image.id === activeId ? styles.resultButtonActive : ''}`}
                    onClick={() => setSelectedId(image.id)}
                  >
                    <span>
                      <span className={styles.fileName}>{image.originalName}</span>
                      <span className={styles.muted}> · {new Date(image.createdAt).toLocaleString()}</span>
                    </span>
                    <span className={styles.fileMeta}>
                      <StatusBadge
                        label={result?.authenticityLabel || image.processingStatus}
                        tone={result?.authenticityLabel === 'Authentic' ? 'success' : result?.authenticityLabel === 'Highly Manipulated' ? 'danger' : result?.authenticityLabel === 'Suspicious' ? 'warning' : 'neutral'}
                      />
                      <span className={styles.muted}>{result?.fusionScore === null || result?.fusionScore === undefined ? 'No score' : result.fusionScore.toFixed(2)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className={styles.actions}>
              <Button type="button" size="sm" isLoading={analyze.isPending} disabled={!activeId} onClick={() => analyze.mutate()}>Reanalyze</Button>
              <Button type="button" variant="secondary" size="sm" isLoading={reverse.isPending} disabled={!activeId} onClick={() => reverse.mutate()}>Reverse search</Button>
              <Button type="button" variant="secondary" size="sm" isLoading={exportReport.isPending} onClick={() => exportReport.mutate()}>Export PDF</Button>
            </div>
            {reverse.data && (
              <p className={styles.muted}>
                {reverse.data.message || (reverse.data.matchesCount ? `${reverse.data.matchesCount} matches` : 'No matching images were found.')}
              </p>
            )}
          </div>

          {latest ? <ResultView result={latest} /> : (
            <div className={styles.emptyArea}>
              <h3>Analysis not stored yet</h3>
              <p>Image uploads start analysis automatically. You can also run it from here.</p>
            </div>
          )}
        </>
      )}

      <div className={styles.infoCard}>
        <h3 className={styles.cardTitle}>Saved reports</h3>
        {(reportsQuery.data ?? []).length === 0 ? <p className={styles.muted}>No reports exported yet.</p> : (
          <div className={styles.fileList}>
            {(reportsQuery.data ?? []).map((report) => (
              <div key={report.reportId} className={styles.reportRow}>
                <div>
                  <div className={styles.fileName}>{report.title}</div>
                  <div className={styles.muted}>{report.createdAt ? new Date(report.createdAt).toLocaleString() : 'Date unavailable'}</div>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => downloadReport(report.reportId)}>Download</Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.summaryStat}>
      <span className={styles.summaryValue}>{value}</span>
      <span className={styles.muted}>{label}</span>
    </div>
  );
}

function ResultView({ result }: { result: ForensicResult }) {
  const tone = result.authenticityLabel === 'Authentic' ? 'success' : result.authenticityLabel === 'Highly Manipulated' ? 'danger' : 'warning';
  return (
    <>
      <div className={styles.infoCard}>
        <div className={styles.detailRow}>
          <div>
            <div className={styles.muted}>Fusion score</div>
            <div className={styles.score}>{result.fusionScore === null ? '—' : result.fusionScore.toFixed(2)}</div>
            <p className={styles.muted}>{fusionLine(result.fusionScore)}</p>
            {result.authenticityLabel && <p className={styles.muted}>{LABEL_MEANING[result.authenticityLabel]}</p>}
          </div>
          <StatusBadge label={result.authenticityLabel || result.status} tone={result.authenticityLabel ? tone : 'neutral'} />
        </div>
        {result.errorMessage && <p>{result.errorMessage}</p>}
      </div>
      <div className={styles.moduleGrid}>
        {MODULE_KEYS.map((key) => {
          const mod = result.modules[key];
          return mod ? <ModuleCard key={key} moduleKey={key} result={mod} /> : null;
        })}
      </div>
    </>
  );
}
