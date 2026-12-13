import { useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Folder,
  FileCheck2,
  Cpu,
  History,
  Upload,
  ShieldCheck,
  FileText,
  Search,
} from 'lucide-react';
import { BackButton } from '../../components/ui/BackButton';
import { Button } from '../../components/ui/Button';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { Spinner } from '../../components/ui/Spinner';
import { useCase } from '../../hooks/cases/useCase';
import { useUpdateCase } from '../../hooks/cases/useUpdateCase';
import { casesApi } from '../../api/cases.api';
import { filesApi } from '../../api/files.api';
import { apiErrorMessage } from '../../utils/homePath';
import { EvidencePanel } from './EvidencePanel';
import { ForensicsPanel } from './ForensicsPanel';
import { HistoryPanel } from './HistoryPanel';
import { ReverseSearchPanel } from './ReverseSearchPanel';
import type { MatterType } from '../../types';
import styles from './CaseWorkspace.module.css';

type TabKey = 'overview' | 'evidence' | 'forensics' | 'history' | 'reverse-search';

const matterTypes: MatterType[] = ['Litigation', 'Insurance Claim', 'Criminal Defense', 'IP Dispute', 'Other'];

export const CaseWorkspace = () => {
  const { caseId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [editing, setEditing] = useState(false);
  const [editMatterType, setEditMatterType] = useState<MatterType>('Other');
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const quickUpload = useMutation({
    mutationFn: (files: File[]) => filesApi.upload(caseId, files),
    onSuccess: () => {
      toast.success('Evidence uploaded.');
      queryClient.invalidateQueries({ queryKey: ['files', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['forensics', caseId] });
      setActiveTab('evidence');
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Upload failed.')),
  });

  const { data, isLoading } = useCase(caseId);
  const updateCase = useUpdateCase(caseId);
  const currentCase = data?.data;

  const removeCase = useMutation({
    mutationFn: () => casesApi.deleteCase(caseId, confirmName),
    onSuccess: () => {
      toast.success('Closed case deleted.');
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      navigate('/cases');
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Deletion was not confirmed.')),
  });

  const handleToggleStatus = () => {
    if (!currentCase) return;
    const nextStatus = currentCase.status === 'Open' ? 'Closed' : 'Open';
    updateCase.mutate({ status: nextStatus });
  };

  if (isLoading) {
    return (
      <div style={{ padding: 'var(--space-12)', textAlign: 'center' }}>
        <Spinner size="lg" />
        <p style={{ marginTop: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Loading case workspace...
        </p>
      </div>
    );
  }

  if (!currentCase) {
    return (
      <div className={styles.emptyArea}>
        <Folder size={48} color="var(--sage-mid)" />
        <h2>Case not found</h2>
        <p>This case is unavailable.</p>
        <Link to="/cases" style={{ textDecoration: 'none' }}>
          <Button variant="primary" size="md">
            Return to Cases
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Back arrow on the same row as the sub-navigation */}
      <div className={styles.navRow}>
      <BackButton to="/cases" label="Cases" />
      <div className={styles.tabBar} role="tablist" aria-label="Case workspace sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`${styles.tab} ${activeTab === 'overview' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Folder size={16} /> Overview
        </button>

        <span className={styles.navConnector} aria-hidden="true" />

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'evidence'}
          className={`${styles.tab} ${activeTab === 'evidence' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('evidence')}
        >
          <FileCheck2 size={16} /> Evidence
          <span className={styles.tabBadge}>{currentCase.fileCount ?? 0}</span>
        </button>

        <span className={styles.navConnector} aria-hidden="true" />

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'forensics'}
          className={`${styles.tab} ${activeTab === 'forensics' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('forensics')}
        >
          <Cpu size={16} /> Reports
        </button>

        <span className={styles.navConnector} aria-hidden="true" />

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`${styles.tab} ${activeTab === 'history' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} /> History
        </button>

        <span className={styles.navConnector} aria-hidden="true" />

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reverse-search'}
          className={`${styles.tab} ${activeTab === 'reverse-search' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('reverse-search')}
        >
          <Search size={16} /> Reverse image search
        </button>
      </div>
      </div>

      {/* Case Title Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <h1 className={styles.title} style={{ fontSize: 20, margin: 0 }}>
          {currentCase.title}
        </h1>

        {activeTab !== 'reverse-search' && (
          <div className={styles.headerActions}>
            <Button variant="secondary" size="sm" onClick={() => {
              setEditMatterType(currentCase.matterType);
              setEditing(true);
            }}>
              Edit
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCloseModalOpen(true)}
            >
              {currentCase.status === 'Open' ? 'Close' : 'Reopen'}
            </Button>
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                const list = event.target.files;
                if (list && list.length > 0) {
                  quickUpload.mutate(Array.from(list));
                }
                event.target.value = '';
              }}
            />
            <Button
              variant="primary"
              size="sm"
              icon={<Upload size={14} />}
              isLoading={quickUpload.isPending}
              onClick={() => uploadInputRef.current?.click()}
            >
              Upload
            </Button>
          </div>
        )}
      </div>

      {/* Edit Case Modal */}
      {editing && (
        <div
          onClick={() => setEditing(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <form
            className={styles.infoCard}
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 560, boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.24)' }}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              updateCase.mutate(
                {
                  title: String(form.get('title') || ''),
                  clientName: String(form.get('clientName') || ''),
                  matterType: String(form.get('matterType') || 'Other') as MatterType,
                  description: String(form.get('description') || ''),
                },
                { onSuccess: () => setEditing(false) }
              );
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className={styles.cardTitle} style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)', margin: 0 }}>
                Edit Case Details
              </h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                style={{ border: 'none', background: 'transparent', fontSize: 18, color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            <div className={styles.floatingGrid}>
              <div className={styles.floatingField}>
                <input
                  id="edit-case-title"
                  name="title"
                  defaultValue={currentCase.title}
                  placeholder=" "
                  required
                  maxLength={120}
                />
                <label htmlFor="edit-case-title">Case Title *</label>
              </div>
              <div className={styles.floatingField}>
                <input
                  id="edit-case-client"
                  name="clientName"
                  defaultValue={currentCase.clientName}
                  placeholder=" "
                  required
                />
                <label htmlFor="edit-case-client">Client Name *</label>
              </div>
              <div className={styles.floatingField}>
                <input type="hidden" name="matterType" value={editMatterType} />
                <FilterSelect
                  value={editMatterType}
                  ariaLabel="Matter Type"
                  options={matterTypes.map((type) => ({ value: type, label: type }))}
                  onChange={(val) => setEditMatterType(val as MatterType)}
                />
                <label style={{ top: 0, transform: 'translateY(-50%)', fontSize: 12, fontWeight: 600, color: 'var(--color-earth)' }}>
                  Matter Type
                </label>
              </div>
              <div className={`${styles.floatingField} ${styles.floatingFull}`}>
                <textarea
                  id="edit-case-desc"
                  name="description"
                  defaultValue={currentCase.description || ''}
                  placeholder=" "
                  maxLength={1000}
                  rows={3}
                />
                <label htmlFor="edit-case-desc">Description</label>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={updateCase.isPending}>
                Save changes
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Close / Reopen Case Modal */}
      {closeModalOpen && (
        <div
          onClick={() => setCloseModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            className={styles.infoCard}
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 440, boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.24)' }}
          >
            <h3 className={styles.cardTitle} style={{ margin: 0 }}>
              {currentCase.status === 'Open' ? 'Close Case' : 'Reopen Case'}
            </h3>
            <p className={styles.muted} style={{ margin: 0 }}>
              {currentCase.status === 'Open'
                ? `Are you sure you want to close "${currentCase.title}"? You can reopen it later.`
                : `Are you sure you want to reopen "${currentCase.title}"?`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setCloseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={updateCase.isPending}
                onClick={() => {
                  handleToggleStatus();
                  setCloseModalOpen(false);
                }}
              >
                {currentCase.status === 'Open' ? 'Close Case' : 'Reopen Case'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tab Panels */}
      <div className={styles.tabContent}>
        {activeTab === 'overview' && (
          <div className={styles.tabContent}>
            <div className={styles.grid2}>
              <div className={styles.infoCard}>
                <h3 className={styles.cardTitle}>
                  <FileText size={18} color="var(--sage-dark)" /> Notes
                </h3>
                <p className={styles.acceptNote}>
                  {currentCase.description || 'No notes yet.'}
                </p>
              </div>

              <div className={styles.infoCard}>
                <h3 className={styles.cardTitle}>
                  <ShieldCheck size={18} color="var(--sage-dark)" /> Details
                </h3>
                <div className={styles.detailList}>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Client</span>
                    <span className={styles.detailValue}>{currentCase.clientName}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Type</span>
                    <span className={styles.detailValue}>{currentCase.matterType}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Status</span>
                    <span className={styles.detailValue}>{currentCase.status}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Files</span>
                    <span className={styles.detailValue}>{currentCase.fileCount ?? 0}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Created</span>
                    <span className={styles.detailValue}>
                      {new Date(currentCase.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Updated</span>
                    <span className={styles.detailValue}>
                      {currentCase.lastActivityAt ? new Date(currentCase.lastActivityAt).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {currentCase.status === 'Closed' && (
              <form
                className={styles.infoCard}
                onSubmit={(event) => {
                  event.preventDefault();
                  removeCase.mutate();
                }}
              >
                <h3 className={styles.cardTitle}>Delete closed case</h3>
                <p className={styles.muted}>Type the exact case name to confirm deletion.</p>
                <input value={confirmName} onChange={(event) => setConfirmName(event.target.value)} placeholder={currentCase.title} />
                <Button type="submit" variant="danger" size="sm" isLoading={removeCase.isPending}>Delete case</Button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'evidence' && <EvidencePanel caseId={caseId} closed={currentCase.status === 'Closed'} />}
        {activeTab === 'forensics' && <ForensicsPanel caseId={caseId} />}
        {activeTab === 'history' && <HistoryPanel caseId={caseId} />}
        {activeTab === 'reverse-search' && <ReverseSearchPanel caseId={caseId} />}
      </div>
    </div>
  );
};
