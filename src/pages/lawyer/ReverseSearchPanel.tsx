import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, ExternalLink, Globe, Image as ImageIcon, Search } from 'lucide-react';
import { filesApi } from '../../api/files.api';
import { forensicsApi } from '../../api/forensics.api';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { apiErrorMessage } from '../../utils/homePath';
import styles from './CaseWorkspace.module.css';

export const ReverseSearchPanel = ({ caseId }: { caseId: string }) => {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>('');

  const filesQuery = useQuery({
    queryKey: ['files', caseId],
    queryFn: () => filesApi.list(caseId),
  });

  const images = (filesQuery.data ?? []).filter((f) => f.fileCategory === 'image');
  const activeId = selectedId || images[0]?.fileId || '';
  const activeImage = images.find((img) => img.fileId === activeId);

  const resultsQuery = useQuery({
    queryKey: ['reverse-search', activeId],
    queryFn: () => forensicsApi.getReverseSearch(activeId),
    enabled: Boolean(activeId),
  });

  const searchMutation = useMutation({
    mutationFn: () => forensicsApi.reverseSearch(activeId),
    onSuccess: (data) => {
      queryClient.setQueryData(['reverse-search', activeId], data);
      if (data.results && data.results.length > 0) {
        toast.success(data.message || `Found ${data.results.length} matching webpages.`);
      } else {
        toast.success(data.message || 'Reverse search finished with no external matches.');
      }
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Reverse search failed.')),
  });

  if (filesQuery.isLoading) return <Spinner />;

  if (images.length === 0) {
    return (
      <div className={styles.emptyArea}>
        <h3>No image evidence</h3>
        <p>Upload an image in Evidence to run reverse image search.</p>
      </div>
    );
  }

  const record = searchMutation.data ?? resultsQuery.data;
  const results = record?.results ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Evidence Images Table */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.06)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 18px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}
        >
          <h3 className={styles.cardTitle} style={{ margin: 0 }}>
            Evidence Images ({images.length})
          </h3>
          <Button
            type="button"
            size="sm"
            icon={<Search size={14} />}
            isLoading={searchMutation.isPending}
            disabled={!activeId}
            onClick={() => searchMutation.mutate()}
          >
            Search
          </Button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff', fontSize: 12, color: '#64748b' }}>
                <th style={{ padding: '10px 18px', fontWeight: 600 }}>Preview</th>
                <th style={{ padding: '10px 18px', fontWeight: 600 }}>File Name</th>
                <th style={{ padding: '10px 18px', fontWeight: 600 }}>Uploaded</th>
                <th style={{ padding: '10px 18px', fontWeight: 600, textAlign: 'right' }}>Selection</th>
              </tr>
            </thead>
            <tbody>
              {images.map((image) => {
                const id = image.fileId || '';
                const previewUrl =
                  (image as { workingCopyPath?: string; storagePath?: string }).workingCopyPath ||
                  (image as { storagePath?: string }).storagePath ||
                  '';
                const isSelected = id === activeId;
                return (
                  <tr
                    key={id}
                    onClick={() => {
                      setSelectedId(id);
                      searchMutation.reset();
                    }}
                    style={{
                      cursor: 'pointer',
                      borderBottom: '1px solid #f1f5f9',
                      background: isSelected ? 'rgba(37, 99, 235, 0.06)' : '#ffffff',
                      transition: 'background 150ms ease',
                    }}
                  >
                    <td style={{ padding: '12px 18px', width: 72 }}>
                      {/^https?:\/\//i.test(previewUrl) ? (
                        <img
                          src={previewUrl}
                          alt={image.originalName}
                          style={{
                            width: 44,
                            height: 44,
                            objectFit: 'cover',
                            borderRadius: 10,
                            border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 10,
                            background: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#64748b',
                          }}
                        >
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <strong style={{ color: '#0f172a', fontSize: 14 }}>{image.originalName}</strong>
                    </td>
                    <td style={{ padding: '12px 18px', color: '#64748b', fontSize: 13 }}>
                      {image.uploadedAt ? new Date(image.uploadedAt).toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      {isSelected ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: '#dbeafe',
                            color: '#1d4ed8',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          <CheckCircle2 size={13} />
                          Selected
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: 12 }}>Click to select</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Results Section */}
      {resultsQuery.isLoading ? (
        <Spinner />
      ) : record ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: 18,
            boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={18} color="#2563eb" />
              <h3 className={styles.cardTitle} style={{ margin: 0 }}>
                Matching Webpages {activeImage ? `for ${activeImage.originalName}` : ''}
              </h3>
            </div>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                background: results.length > 0 ? '#dcfce7' : '#f1f5f9',
                color: results.length > 0 ? '#166534' : '#475569',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {results.length} {results.length === 1 ? 'match' : 'matches'}
            </span>
          </div>

          {results.length === 0 ? (
            <p className={styles.muted} style={{ margin: 0 }}>
              {record.message || 'No matching or visually similar external images were found.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {results.map((item, idx) => {
                const matchImageUrl = (item as { matchImageUrl?: string }).matchImageUrl;
                return (
                  <div
                    key={`${item.sourceUrl}-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      {matchImageUrl && (
                        <img
                          src={matchImageUrl}
                          alt={item.title}
                          style={{
                            width: 56,
                            height: 56,
                            objectFit: 'cover',
                            borderRadius: 10,
                            border: '1px solid #e2e8f0',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <strong
                          style={{
                            display: 'block',
                            color: '#0f172a',
                            fontSize: 14,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.title || 'Matching External Webpage'}
                        </strong>
                        {item.sourceUrl && (
                          <span
                            style={{
                              display: 'block',
                              marginTop: 2,
                              fontSize: 12,
                              color: '#64748b',
                            }}
                          >
                            {(() => {
                              try {
                                return new URL(item.sourceUrl).hostname.replace(/^www\./, '');
                              } catch {
                                return item.sourceUrl;
                              }
                            })()}
                          </span>
                        )}
                      </div>
                    </div>

                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 12px',
                          borderRadius: 9,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          color: '#1d4ed8',
                          fontSize: 13,
                          fontWeight: 600,
                          textDecoration: 'none',
                          flexShrink: 0,
                        }}
                      >
                        <span>Visit</span>
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
