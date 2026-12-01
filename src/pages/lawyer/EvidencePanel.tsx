import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';
import { filesApi } from '../../api/files.api';
import { forensicsApi } from '../../api/forensics.api';
import { FilePreviewDialog } from '../../components/files/FilePreviewDialog';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import type { EvidenceFile, FileCategory, ForensicResult, ModuleResult } from '../../types';
import { apiErrorMessage } from '../../utils/homePath';
import { LABEL_MEANING, MODULE_TITLES } from '../../utils/forensics';
import styles from './CaseWorkspace.module.css';

const MODULE_KEYS = ['exif', 'ela', 'copyMove', 'noise', 'lighting', 'deepfake'] as const;

const CATEGORIES: Array<{
  id: FileCategory;
  label: string;
  accept: string;
  extensions: string[];
  maxLabel: string;
  maxBytes: number;
}> = [
  { id: 'image', label: 'Images', accept: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp', extensions: ['jpg', 'jpeg', 'png', 'webp'], maxLabel: '5 MB', maxBytes: 5 * 1024 * 1024 },
  { id: 'document', label: 'Documents', accept: '.pdf,.docx,.doc,.txt,application/pdf,text/plain', extensions: ['pdf', 'docx', 'doc', 'txt'], maxLabel: '25 MB', maxBytes: 25 * 1024 * 1024 },
  { id: 'audio', label: 'Audio', accept: '.wav,.mp3,.m4a,.aac,.flac,.amr,audio/*', extensions: ['wav', 'mp3', 'm4a', 'aac', 'flac', 'amr'], maxLabel: '5 MB', maxBytes: 5 * 1024 * 1024 },
  { id: 'video', label: 'Video', accept: '.mp4,.mov,.avi,.mkv,.mpeg,.mpg,.3gp,.webm,video/*', extensions: ['mp4', 'mov', 'avi', 'mkv', 'mpeg', 'mpg', '3gp', 'webm'], maxLabel: '100 MB', maxBytes: 100 * 1024 * 1024 },
];

function formatBytes(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function toneFor(label: ForensicResult['authenticityLabel']) {
  if (label === 'Authentic') return 'success' as const;
  if (label === 'Highly Manipulated') return 'danger' as const;
  if (label === 'Suspicious') return 'warning' as const;
  return 'neutral' as const;
}

export const EvidencePanel = ({ caseId, closed }: { caseId: string; closed: boolean }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [categoryId, setCategoryId] = useState<FileCategory>('image');
  const [preview, setPreview] = useState<{ name: string; url: string; type: string } | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const category = CATEGORIES.find((item) => item.id === categoryId) ?? CATEGORIES[0];

  const filesQuery = useQuery({
    queryKey: ['files', caseId],
    queryFn: () => filesApi.list(caseId),
    refetchInterval: (query) => {
      const files = query.state.data ?? [];
      return files.some((file) => file.processingStatus === 'Pending' || file.processingStatus === 'Processing')
        ? 4000
        : false;
    },
  });

  const forensicsQuery = useQuery({
    queryKey: ['forensics', caseId],
    queryFn: () => forensicsApi.listForCase(caseId),
    refetchInterval: 8000,
  });

  const upload = useMutation({
    mutationFn: (selected: File[]) => filesApi.upload(caseId, selected),
    onSuccess: () => {
      toast.success('Evidence uploaded.');
      queryClient.invalidateQueries({ queryKey: ['files', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['forensics', caseId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Upload failed.')),
  });

  const remove = useMutation({
    mutationFn: (fileId: string) => filesApi.remove(fileId),
    onSuccess: () => {
      toast.success('File removed from the case view. The audit copy is retained.');
      queryClient.invalidateQueries({ queryKey: ['files', caseId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not delete the file.')),
  });

  const onFiles = (list: FileList | null) => {
    if (!list || closed) return;
    const selected = Array.from(list);
    const rejected: string[] = [];
    const accepted = selected.filter((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!category.extensions.includes(ext)) {
        rejected.push(`${file.name}: use ${category.extensions.join(', ').toUpperCase()}`);
        return false;
      }
      if (file.size > category.maxBytes) {
        rejected.push(`${file.name}: exceeds ${category.maxLabel}`);
        return false;
      }
      return true;
    });
    if (rejected.length) toast.error(rejected.join(' '));
    if (accepted.length) upload.mutate(accepted);
  };

  const openPreview = async (file: EvidenceFile) => {
    try {
      const url = await filesApi.previewUrl(file.id);
      setPreview({ name: file.originalName, url, type: file.mimeType || '' });
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Preview is unavailable.'));
    }
  };

  const closePreview = () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const files = filesQuery.data ?? [];
  const results = new Map((forensicsQuery.data ?? []).map((result) => [result.fileId, result]));

  return (
    <div className={styles.tabContent}>
      {!closed && (
        <div className={styles.infoCard}>
          <h3 className={styles.cardTitle}>Upload evidence</h3>
          <div className={styles.categoryRow} role="tablist" aria-label="Evidence type">
            {CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.categoryButton} ${item.id === category.id ? styles.categoryButtonActive : ''}`}
                onClick={() => setCategoryId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className={styles.acceptNote}>
            Accepted {category.label.toLowerCase()}: {category.extensions.join(', ').toUpperCase()}. Maximum size {category.maxLabel}.
          </p>
          <div
            className={styles.dropzone}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              onFiles(event.dataTransfer.files);
            }}
          >
            <Upload size={28} color="var(--sage-dark)" />
            <p>Drop {category.label.toLowerCase()} here, or choose files.</p>
            <Button type="button" variant="primary" size="sm" isLoading={upload.isPending} onClick={() => inputRef.current?.click()}>
              Choose {category.label.toLowerCase()}
            </Button>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              accept={category.accept}
              onChange={(event) => {
                onFiles(event.target.files);
                event.target.value = '';
              }}
            />
          </div>
        </div>
      )}

      {filesQuery.isLoading ? (
        <div className={styles.emptyArea}><Spinner /></div>
      ) : files.length === 0 ? (
        <div className={styles.emptyArea}>
          <h3>No evidence yet</h3>
          <p>Upload images, documents, video, or audio for this case.</p>
        </div>
      ) : (
        <div className={styles.fileList}>
          {files.map((file) => {
            const result = file.fileCategory === 'image' ? results.get(file.id) : undefined;
            return (
              <div key={file.id} className={styles.fileRow}>
                <div className={styles.fileMain}>
                  <div className={styles.fileName}>{file.originalName}</div>
                  <div className={styles.fileMeta}>
                    <span className={styles.muted}>{file.fileCategory} · {formatBytes(file.size)} · {file.sha256Hash.slice(0, 12)}…</span>
                    <span className={styles.muted}>{new Date(file.createdAt).toLocaleString()}</span>
                    {file.fileCategory === 'image' && file.processingStatus !== 'N/A' && (
                      <StatusBadge
                        label={file.processingStatus}
                        tone={file.processingStatus === 'Completed' ? 'success' : file.processingStatus === 'Failed' ? 'danger' : 'warning'}
                        hint={
                          file.processingStatus === 'Completed'
                            ? 'Forensic analysis finished for this image.'
                            : file.processingStatus === 'Failed'
                              ? 'Forensic analysis did not finish.'
                              : file.processingStatus === 'Processing'
                                ? 'Forensic analysis is still running.'
                                : 'Forensic analysis has not started yet.'
                        }
                      />
                    )}
                  </div>
                  {file.fileCategory === 'image' && (
                    <div className={styles.fileMeta}>
                      {result?.authenticityLabel ? (
                        <StatusBadge label={result.authenticityLabel} tone={toneFor(result.authenticityLabel)} />
                      ) : (
                        <span className={styles.muted}>{result ? result.status : 'Analysis not stored yet'}</span>
                      )}
                      {result?.fusionScore !== null && result?.fusionScore !== undefined && (
                        <span className={styles.scoreChip}>
                          <span className={styles.scoreChipValue}>{result.fusionScore.toFixed(2)}</span>
                          <span className={styles.scoreChipLabel}>score</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className={styles.actions}>
                  {file.fileCategory === 'image' && result && (
                    <Button type="button" variant="secondary" size="sm" onClick={() => setDetailsId((current) => current === file.id ? null : file.id)}>
                      {detailsId === file.id ? 'Hide details' : 'Forensic details'}
                    </Button>
                  )}
                  <Button type="button" variant="secondary" size="sm" onClick={() => openPreview(file)}>Preview</Button>
                  <Button type="button" variant="ghost" size="sm" disabled={closed || remove.isPending} onClick={() => remove.mutate(file.id)}>
                    Delete
                  </Button>
                </div>
                {detailsId === file.id && result && <ForensicDetails result={result} />}
              </div>
            );
          })}
        </div>
      )}

      <div className={styles.infoCard}>
        <h3 className={styles.cardTitle}>What the image results mean</h3>
        <div className={styles.legend}>
          <p><strong>Authentic.</strong> {LABEL_MEANING.Authentic}</p>
          <p><strong>Suspicious.</strong> {LABEL_MEANING.Suspicious}</p>
          <p><strong>Highly Manipulated.</strong> {LABEL_MEANING['Highly Manipulated']}</p>
          <p>The fusion score runs from 0 to 1. A higher score means more signs of manipulation. Documents, audio, and video are stored with their hash, and they are not scored.</p>
        </div>
      </div>

      {preview && <FilePreviewDialog file={preview} onClose={closePreview} />}
    </div>
  );
};

function ForensicDetails({ result }: { result: ForensicResult }) {
  return (
    <div className={styles.forensicDetails}>
      <div className={styles.moduleGrid}>
        {MODULE_KEYS.map((key) => {
          const moduleResult = result.modules[key];
          if (!moduleResult) return null;
          return <ModuleDetail key={key} moduleKey={key} result={moduleResult} />;
        })}
      </div>
    </div>
  );
}

function ModuleDetail({ moduleKey, result }: { moduleKey: string; result: ModuleResult }) {
  const title = MODULE_TITLES[moduleKey] || result.details?.sourceName || 'Check';
  return (
    <div className={styles.moduleDetail}>
      <div className={styles.detailRow}>
        <h3 className={styles.cardTitle}>{title}</h3>
        <span className={styles.scoreChip}>
          <span className={styles.scoreChipValue}>{result.subScore === null ? '—' : result.subScore.toFixed(2)}</span>
          <span className={styles.scoreChipLabel}>score</span>
        </span>
      </div>
      <p className={styles.muted}>{result.explanation}</p>
      {result.heatmapBase64 && (
        <img className={styles.heatmap} alt={`${title} visualization`} src={`data:image/png;base64,${result.heatmapBase64}`} />
      )}
    </div>
  );
}
