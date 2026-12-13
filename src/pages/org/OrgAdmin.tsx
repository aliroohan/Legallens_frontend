import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Filter,
  HardDrive,
  KeyRound,
  Pencil,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { apiErrorMessage } from '../../utils/homePath';
import { useAuthStore } from '../../store/authStore';
import type { BarIdStatus, User } from '../../types';
import styles from './OrgAdmin.module.css';
// Same floating-field form styles as Super Admin's "Register Organization" form, for a consistent look.
import formStyles from '../admin/Admin.module.css';

type StatusFilter = 'all' | BarIdStatus;
type SortOption = 'pending_first' | 'name_asc' | 'verified_first';

interface IssuedCredential {
  name: string;
  email: string;
  tempPassword: string;
}

function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '0.00 GB';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  if (idx < 2) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  const val = bytes / 1024 ** idx;
  return `${val.toFixed(val >= 10 ? 1 : 2)} ${units[idx]}`;
}

function usageRatio(used?: number, limit?: number): number {
  if (!limit || limit <= 0 || !used || used <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'LC'
  );
}

const STATUS_META: Record<
  BarIdStatus,
  { label: string; accessLabel: string; className: string }
> = {
  verified: {
    label: 'Verified',
    accessLabel: 'Full Case & Forensic Access',
    className: styles.statusVerified,
  },
  pending: {
    label: 'Pending Review',
    accessLabel: 'Awaiting Bar Verification',
    className: styles.statusPending,
  },
  rejected: {
    label: 'Rejected',
    accessLabel: 'Workspace Access Restricted',
    className: styles.statusRejected,
  },
};

const SORT_LABELS: Record<SortOption, string> = {
  pending_first: 'Pending Review First',
  name_asc: 'Name (A–Z)',
  verified_first: 'Verified First',
};

export const OrgAdmin = () => {
  const queryClient = useQueryClient();
  const pageRef = useRef<HTMLDivElement | null>(null);

  // Directory filters & active custom dropdown ID ('filter' | 'sort' | `row-${id}` | null)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('pending_first');
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Modals & issued credential state
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [editingCounsel, setEditingCounsel] = useState<User | null>(null);
  const [selectedCounsel, setSelectedCounsel] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editBarId, setEditBarId] = useState('');
  const [editStorageGb, setEditStorageGb] = useState('0');
  const [editRuns, setEditRuns] = useState('0');
  const [removingCounsel, setRemovingCounsel] = useState<User | null>(null);
  const [issuedCred, setIssuedCred] = useState<IssuedCredential | null>(null);

  // Form fields for Onboard Counsel modal
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newBarId, setNewBarId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newStorageGb, setNewStorageGb] = useState('0');
  const [newRuns, setNewRuns] = useState('0');
  const [myLimitsOpen, setMyLimitsOpen] = useState(false);

  const org = useQuery({ queryKey: ['org', 'me'], queryFn: adminApi.myOrg });
  const lawyersQuery = useQuery({
    queryKey: ['org', 'lawyers'],
    queryFn: adminApi.listLawyers,
  });

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-dropdown-root]')) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setOnboardOpen(false);
        setMyLimitsOpen(false);
        setEditingCounsel(null);
        setRemovingCounsel(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const addMutation = useMutation({
    mutationFn: adminApi.addLawyer,
    onSuccess: (result) => {
      if (result.tempPassword) {
        setIssuedCred({
          name: result.lawyer.name,
          email: result.lawyer.email,
          tempPassword: result.tempPassword,
        });
        toast.success(`Counsel onboarded. Temporary credentials generated.`);
      } else {
        toast.success(`${result.lawyer.name} has been enrolled in your practice.`);
      }
      setNewName('');
      setNewEmail('');
      setNewBarId('');
      setNewPassword('');
      setNewStorageGb('0');
      setNewRuns('0');
      setOnboardOpen(false);
      queryClient.invalidateQueries({ queryKey: ['org', 'lawyers'] });
      queryClient.invalidateQueries({ queryKey: ['org', 'me'] });
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Unable to onboard counsel member.')),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: 'verified' | 'rejected';
    }) => adminApi.verifyBarId(userId, status),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.status === 'verified'
          ? 'Bar Council credential verified.'
          : 'Bar Council credential marked as rejected.'
      );
      queryClient.invalidateQueries({ queryKey: ['org', 'lawyers'] });
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Unable to update Bar credential status.')),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      userId,
      name,
      barId,
      allocatedStorageBytes,
      monthlyForensicLimit,
    }: {
      userId: string;
      name: string;
      barId: string;
      allocatedStorageBytes: number;
      monthlyForensicLimit: number;
    }) => adminApi.updateLawyer(userId, { name, barId, allocatedStorageBytes, monthlyForensicLimit }),
    onSuccess: () => {
      toast.success('Counsel profile updated.');
      setEditingCounsel(null);
      queryClient.invalidateQueries({ queryKey: ['org', 'lawyers'] });
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Unable to update counsel details.')),
  });

  const resetMutation = useMutation({
    mutationFn: (counsel: User) =>
      adminApi.resetLawyerPassword(counsel.id).then((res) => ({ res, counsel })),
    onSuccess: ({ res, counsel }) => {
      if (res.tempPassword) {
        setIssuedCred({
          name: counsel.name,
          email: counsel.email,
          tempPassword: res.tempPassword,
        });
        toast.success(`Temporary password issued for ${counsel.name}.`);
      } else {
        toast.success(res.message || 'Password reset email dispatched.');
      }
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Unable to reset counsel password.')),
  });

  const removeMutation = useMutation({
    mutationFn: adminApi.removeLawyer,
    onSuccess: () => {
      toast.success('Counsel member removed from practice.');
      setRemovingCounsel(null);
      queryClient.invalidateQueries({ queryKey: ['org', 'lawyers'] });
      queryClient.invalidateQueries({ queryKey: ['org', 'me'] });
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Unable to remove counsel member.')),
  });

  const authUserId = useAuthStore((state) => state.user?.id);
  // The lawyers endpoint returns every active org user; the admin's own row carries their personal limits.
  const me = (lawyersQuery.data ?? []).find((member) => member.id === authUserId);

  const myLimitsMutation = useMutation({
    mutationFn: (payload: { allocatedStorageBytes: number; monthlyForensicLimit: number }) =>
      adminApi.updateLawyer(me!.id, payload),
    onSuccess: () => {
      toast.success('Your limits were updated.');
      setMyLimitsOpen(false);
      queryClient.invalidateQueries({ queryKey: ['org', 'lawyers'] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Unable to update your limits.')),
  });

  const allCounsel = useMemo(
    () => (lawyersQuery.data ?? []).filter((member) => member.role === 'lawyer'),
    [lawyersQuery.data]
  );

  const counts = useMemo(() => {
    return {
      all: allCounsel.length,
      verified: allCounsel.filter((u) => u.barIdStatus === 'verified').length,
      pending: allCounsel.filter((u) => u.barIdStatus === 'pending').length,
      rejected: allCounsel.filter((u) => u.barIdStatus === 'rejected').length,
    };
  }, [allCounsel]);

  const filteredCounsel = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = allCounsel.filter((member) => {
      if (statusFilter !== 'all' && member.barIdStatus !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        (member.barId || '').toLowerCase().includes(query)
      );
    });

    const rankPending: Record<BarIdStatus, number> = {
      pending: 0,
      verified: 1,
      rejected: 2,
    };
    const rankVerified: Record<BarIdStatus, number> = {
      verified: 0,
      pending: 1,
      rejected: 2,
    };

    return [...filtered].sort((a, b) => {
      if (sortBy === 'pending_first') {
        const diff = rankPending[a.barIdStatus] - rankPending[b.barIdStatus];
        if (diff !== 0) return diff;
      } else if (sortBy === 'verified_first') {
        const diff = rankVerified[a.barIdStatus] - rankVerified[b.barIdStatus];
        if (diff !== 0) return diff;
      }
      return a.name.localeCompare(b.name);
    });
  }, [allCounsel, search, statusFilter, sortBy]);

  if (org.isLoading) {
    return (
      <div className={styles.loadingWrap}>
        <Spinner />
      </div>
    );
  }

  const orgData = org.data;
  const seatPct = usageRatio(orgData?.userCount, orgData?.maxUsers);
  const storagePct = usageRatio(
    orgData?.usedStorageBytes,
    orgData?.allocatedStorageBytes
  );
  const forensicPct = usageRatio(
    orgData?.currentMonthForensicRuns,
    orgData?.monthlyForensicLimit
  );

  const seatsRemaining = Math.max(
    0,
    (orgData?.maxUsers || 0) - (orgData?.userCount || 0)
  );
  const forensicRemaining = Math.max(
    0,
    (orgData?.monthlyForensicLimit || 0) - (orgData?.currentMonthForensicRuns || 0)
  );
  const storageRemaining = Math.max(
    0,
    (orgData?.allocatedStorageBytes || 0) - (orgData?.usedStorageBytes || 0)
  );

  const progressTone = (pct: number) =>
    pct >= 90 ? styles.progressDanger : pct >= 75 ? styles.progressWarn : '';

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard.`);
    } catch {
      toast.error('Clipboard access unavailable.');
    }
  };

  const openEditModal = (member: User) => {
    setOpenMenu(null);
    setEditingCounsel(member);
    setEditName(member.name);
    setEditBarId(member.barId || '');
    setEditStorageGb(String(+((member.allocatedStorageBytes || 0) / 1024 ** 3).toFixed(2)));
    setEditRuns(String(member.monthlyForensicLimit || 0));
  };

  return (
    <div ref={pageRef} className={styles.page}>
      {/* ── Undertone Night-Slate × Botanical Green Hero Banner ── */}


      {/* ── Persistent Issued Credentials Callout (never lost in a fleeting toast) ── */}
      {issuedCred && (
        <div className={styles.credBanner} role="status">
          <div className={styles.credInfo}>
            <div className={styles.credIcon}>
              <KeyRound size={17} />
            </div>
            <div className={styles.credTextGroup}>
              <span className={styles.credTitle}>
                Temporary Access Credentials Issued for {issuedCred.name}
              </span>
              <div className={styles.credSub}>
                <span>{issuedCred.email}</span>
                <span>&middot;</span>
                <span>Temporary Password:</span>
                <code className={styles.monoCode}>{issuedCred.tempPassword}</code>
              </div>
            </div>
          </div>
          <div className={styles.credActions}>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Copy size={14} />}
              onClick={() =>
                copyText(
                  `Email: ${issuedCred.email}\nTemporary Password: ${issuedCred.tempPassword}`,
                  'Credentials'
                )
              }
            >
              Copy Credentials
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setIssuedCred(null)}
              aria-label="Dismiss credential notice"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* ── Hero Section: Left Blurred Image + Right Bento Cards ── */}
      <section className={styles.heroSection} aria-label="Practice overview">
        <div className={styles.heroInner}>
          <div className={styles.heroImageWrap} aria-hidden="true">
            {[0, 38, 14, 52, 24].map((offsetTop, index) => (
              <div
                key={index}
                className={styles.heroCut}
                style={
                  {
                    '--i': index,
                    '--t': `${offsetTop}px`,
                    '--delay': `${index * 160}ms`,
                  } as React.CSSProperties
                }
              >
                <img
                  src="/admin_hero.jpg"
                  alt=""
                  draggable={false}
                  className={styles.heroCutImage}
                />
              </div>
            ))}
          </div>

          <div className={styles.heroRight}>
            <svg
              className={styles.cardLoopSvg}
              viewBox="0 0 600 360"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <ellipse
                cx="300"
                cy="218"
                rx="185"
                ry="115"
                className={styles.cardLoopPath}
              />
            </svg>
            <div className={`${styles.metricCard} ${styles.heroTopCard}`}>
              <div className={styles.metricTop}>
                <span className={styles.metricLabel}>Counsel</span>
                <div className={styles.metricIconBox}>
                  <Users size={17} />
                </div>
              </div>
              <div className={styles.metricNumbers}>
                <div>
                  <span className={styles.metricPrimary}>{orgData?.userCount ?? 0}</span>
                  <span className={styles.metricLimit}>
                    {' '}
                    / {orgData?.maxUsers ?? 0} seats
                  </span>
                </div>
                <span className={styles.metricPercentPill}>{seatPct}%</span>
              </div>
              <div className={styles.progressTrack} aria-hidden="true">
                <div
                  className={`${styles.progressFill} ${progressTone(seatPct)}`}
                  style={{ width: `${seatPct}%` }}
                />
              </div>
              <div className={styles.metricFoot}>
                <span>{seatsRemaining} open</span>
                <span>{counts.pending} pending review</span>
              </div>
            </div>

            <div className={styles.metricsGrid} aria-label="Practice resource utilization">
              <div className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span className={styles.metricLabel}>Storage</span>
                  <div className={styles.metricIconBox}>
                    <HardDrive size={17} />
                  </div>
                </div>
                <div className={styles.metricNumbers}>
                  <div>
                    <span className={styles.metricPrimary}>
                      {formatBytes(orgData?.usedStorageBytes)}
                    </span>
                    <span className={styles.metricLimit}>
                      {' '}
                      of {formatBytes(orgData?.allocatedStorageBytes)}
                    </span>
                  </div>
                  <span className={styles.metricPercentPill}>{storagePct}%</span>
                </div>
                <div className={styles.progressTrack} aria-hidden="true">
                  <div
                    className={`${styles.progressFill} ${progressTone(storagePct)}`}
                    style={{ width: `${storagePct}%` }}
                  />
                </div>
                <div className={styles.metricFoot}>
                  <span>{formatBytes(storageRemaining)} available</span>
                  <span>Vault</span>
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span className={styles.metricLabel}>Analyses</span>
                  <div className={styles.metricIconBox}>
                    <Cpu size={17} />
                  </div>
                </div>
                <div className={styles.metricNumbers}>
                  <div>
                    <span className={styles.metricPrimary}>
                      {orgData?.currentMonthForensicRuns ?? 0}
                    </span>
                    <span className={styles.metricLimit}>
                      {' '}
                      / {orgData?.monthlyForensicLimit ?? 0} runs
                    </span>
                  </div>
                  <span className={styles.metricPercentPill}>{forensicPct}%</span>
                </div>
                <div className={styles.progressTrack} aria-hidden="true">
                  <div
                    className={`${styles.progressFill} ${progressTone(forensicPct)}`}
                    style={{ width: `${forensicPct}%` }}
                  />
                </div>
                <div className={styles.metricFoot}>
                  <span>{forensicRemaining} left</span>
                  <span>Resets monthly</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── The org admin's own personal limits ── */}
      {me && (
        <section
          className={styles.directoryCard}
          aria-labelledby="my-limits-title"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 32, padding: '18px 24px', flexWrap: 'wrap', marginBottom: 20 }}
        >
          <h2 id="my-limits-title" className={styles.directoryTitle} style={{ marginRight: 'auto' }}>
            My limits
          </h2>
          <div>
            <span className={styles.metricLabel}>Storage</span>
            <div>
              {formatBytes(me.usedStorageBytes)} of{' '}
              {me.allocatedStorageBytes ? formatBytes(me.allocatedStorageBytes) : 'shared pool'}
            </div>
          </div>
          <div>
            <span className={styles.metricLabel}>Analyses this month</span>
            <div>
              {me.currentMonthForensicRuns ?? 0} / {me.monthlyForensicLimit || 'shared pool'}
            </div>
          </div>
          <Button type="button" variant="secondary" size="sm" icon={<Pencil size={14} />} onClick={() => setMyLimitsOpen(true)}>
            Edit
          </Button>
        </section>
      )}

      {/* ── Counsel Roster & Modern Table + Side Detail Panel ── */}
      <div
        className={`${styles.directoryLayout} ${
          selectedCounsel ? styles.directoryWithDetail : ''
        }`}
      >
      <section className={styles.directoryCard}>
        <div className={styles.directoryHeader}>
          <div className={styles.directoryTitleGroup}>
            <div className={styles.directoryTitleRow}>
              <h2 className={styles.directoryTitle}>Counsel</h2>
              <span className={styles.countBadge}>{allCounsel.length}</span>
            </div>
          </div>

          <div className={styles.toolbar}>
            {/* Search Box */}
            <div className={styles.searchField}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search counsel"
                className={styles.searchInput}
                aria-label="Filter counsel roster"
              />
              {search && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Modern Custom Status Filter Dropdown */}
            <div className={styles.dropdown} data-dropdown-root>
              <button
                type="button"
                className={`${styles.dropdownTrigger} ${
                  openMenu === 'filter' ? styles.dropdownTriggerOpen : ''
                }`}
                aria-expanded={openMenu === 'filter'}
                onClick={() =>
                  setOpenMenu((prev) => (prev === 'filter' ? null : 'filter'))
                }
              >
                <Filter size={14} />
                <span>
                  {statusFilter === 'all'
                    ? `All Statuses (${counts.all})`
                    : `${STATUS_META[statusFilter].label} (${counts[statusFilter]})`}
                </span>
                <ChevronDown
                  size={14}
                  className={`${styles.dropdownChevron} ${
                    openMenu === 'filter' ? styles.dropdownChevronOpen : ''
                  }`}
                />
              </button>

              {openMenu === 'filter' && (
                <div className={styles.dropdownMenu} role="menu">
                  {(
                    [
                      { id: 'all', label: `All Statuses (${counts.all})` },
                      { id: 'verified', label: `Verified (${counts.verified})` },
                      { id: 'pending', label: `Pending Review (${counts.pending})` },
                      { id: 'rejected', label: `Rejected (${counts.rejected})` },
                    ] as { id: StatusFilter; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitem"
                      className={`${styles.dropdownItem} ${
                        statusFilter === opt.id ? styles.dropdownItemActive : ''
                      }`}
                      onClick={() => {
                        setStatusFilter(opt.id);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{opt.label}</span>
                      {statusFilter === opt.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Modern Custom Sort Dropdown */}
            <div className={styles.dropdown} data-dropdown-root>
              <button
                type="button"
                className={`${styles.dropdownTrigger} ${
                  openMenu === 'sort' ? styles.dropdownTriggerOpen : ''
                }`}
                aria-expanded={openMenu === 'sort'}
                onClick={() =>
                  setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))
                }
              >
                <ArrowUpDown size={14} />
                <span>{SORT_LABELS[sortBy]}</span>
                <ChevronDown
                  size={14}
                  className={`${styles.dropdownChevron} ${
                    openMenu === 'sort' ? styles.dropdownChevronOpen : ''
                  }`}
                />
              </button>

              {openMenu === 'sort' && (
                <div className={styles.dropdownMenu} role="menu">
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="menuitem"
                      className={`${styles.dropdownItem} ${
                        sortBy === key ? styles.dropdownItemActive : ''
                      }`}
                      onClick={() => {
                        setSortBy(key);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{SORT_LABELS[key]}</span>
                      {sortBy === key && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<UserPlus size={15} />}
              onClick={() => setOnboardOpen(true)}
              disabled={seatsRemaining <= 0}
              title={seatsRemaining <= 0 ? 'User limit reached. Ask the Super Admin to raise it.' : undefined}
            >
              Add Member
            </Button>
          </div>
        </div>

        {/* Table Content */}
        {lawyersQuery.isLoading ? (
          <div className={styles.loadingWrap}>
            <Spinner />
          </div>
        ) : allCounsel.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Users size={22} />
            </div>
            <h3 className={styles.emptyTitle}>No Counsel Enrolled Yet</h3>
            <p className={styles.emptyText}>
              Onboard attorneys in your firm to grant them access to shared forensic
              allocations and case workspaces.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              icon={<UserPlus size={16} />}
              onClick={() => setOnboardOpen(true)}
            >
              Onboard First Counsel
            </Button>
          </div>
        ) : filteredCounsel.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Search size={20} />
            </div>
            <h3 className={styles.emptyTitle}>No Matching Counsel Found</h3>
            <p className={styles.emptyText}>
              No enrolled counsel match your current search query or status filter.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Counsel Member</th>
                  <th>Bar Council ID</th>
                  <th>Credential Status</th>
                  <th>Workspace Access</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCounsel.map((member) => {
                  const meta = STATUS_META[member.barIdStatus] || STATUS_META.pending;
                  const menuId = `row-${member.id}`;
                  const isMenuOpen = openMenu === menuId;

                  return (
                    <tr
                      key={member.id}
                      className={`${styles.counselRow} ${
                        selectedCounsel?.id === member.id ? styles.counselRowActive : ''
                      }`}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button, a')) return;
                        setSelectedCounsel((prev) =>
                          prev?.id === member.id ? null : member,
                        );
                      }}
                    >
                      <td>
                        <div className={styles.counselCell}>
                          <div className={styles.counselAvatar}>
                            {getInitials(member.name)}
                          </div>
                          <div className={styles.counselMeta}>
                            <span className={styles.counselName}>{member.name}</span>
                            <span className={styles.counselEmail}>{member.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className={styles.barIdChip}>
                          <span>{member.barId || '—'}</span>
                          {member.barId && (
                            <button
                              type="button"
                              className={styles.copyTinyBtn}
                              title="Copy Bar Council ID"
                              aria-label={`Copy Bar ID ${member.barId}`}
                              onClick={() => copyText(member.barId!, 'Bar Council ID')}
                            >
                              <Copy size={12} />
                            </button>
                          )}
                        </span>
                      </td>

                      <td>
                        <span className={`${styles.statusPill} ${meta.className}`}>
                          <span className={styles.statusDot} aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </td>

                      <td>
                        <span className={styles.accessNote}>{meta.accessLabel}</span>
                      </td>

                      <td>
                        <div className={styles.actionsCell}>
                          {member.barIdStatus !== 'verified' && (
                            <button
                              type="button"
                              className={styles.approveQuickBtn}
                              disabled={verifyMutation.isPending}
                              onClick={() =>
                                verifyMutation.mutate({
                                  userId: member.id,
                                  status: 'verified',
                                })
                              }
                            >
                              <ShieldCheck size={14} />
                              <span>Verify</span>
                            </button>
                          )}

                          <div className={styles.dropdown} data-dropdown-root>
                            <button
                              type="button"
                              className={`${styles.manageBtn} ${
                                isMenuOpen ? styles.manageBtnOpen : ''
                              }`}
                              aria-expanded={isMenuOpen}
                              aria-haspopup="menu"
                              onClick={() =>
                                setOpenMenu((prev) =>
                                  prev === menuId ? null : menuId
                                )
                              }
                            >
                              <span>Manage</span>
                              <ChevronDown
                                size={13}
                                className={`${styles.dropdownChevron} ${
                                  isMenuOpen ? styles.dropdownChevronOpen : ''
                                }`}
                              />
                            </button>

                            {isMenuOpen && (
                              <div
                                className={`${styles.dropdownMenu} ${styles.dropdownMenuWide}`}
                                role="menu"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={styles.dropdownItem}
                                  onClick={() => openEditModal(member)}
                                >
                                  <span className={styles.dropdownItemLeft}>
                                    <Pencil size={14} />
                                    <span>Edit Profile &amp; Bar ID</span>
                                  </span>
                                </button>

                                {member.barIdStatus !== 'verified' && (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className={styles.dropdownItem}
                                    disabled={verifyMutation.isPending}
                                    onClick={() => {
                                      setOpenMenu(null);
                                      verifyMutation.mutate({
                                        userId: member.id,
                                        status: 'verified',
                                      });
                                    }}
                                  >
                                    <span className={styles.dropdownItemLeft}>
                                      <ShieldCheck size={14} />
                                      <span>Approve Bar Credential</span>
                                    </span>
                                  </button>
                                )}

                                {member.barIdStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className={styles.dropdownItem}
                                    disabled={verifyMutation.isPending}
                                    onClick={() => {
                                      setOpenMenu(null);
                                      verifyMutation.mutate({
                                        userId: member.id,
                                        status: 'rejected',
                                      });
                                    }}
                                  >
                                    <span className={styles.dropdownItemLeft}>
                                      <ShieldAlert size={14} />
                                      <span>Reject Bar Credential</span>
                                    </span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  role="menuitem"
                                  className={styles.dropdownItem}
                                  disabled={resetMutation.isPending}
                                  onClick={() => {
                                    setOpenMenu(null);
                                    resetMutation.mutate(member);
                                  }}
                                >
                                  <span className={styles.dropdownItemLeft}>
                                    <KeyRound size={14} />
                                    <span>Reset Temporary Password</span>
                                  </span>
                                </button>

                                <div className={styles.dropdownDivider} />

                                <button
                                  type="button"
                                  role="menuitem"
                                  className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
                                  onClick={() => {
                                    setOpenMenu(null);
                                    setRemovingCounsel(member);
                                  }}
                                >
                                  <span className={styles.dropdownItemLeft}>
                                    <Trash2 size={14} />
                                    <span>Remove from Practice</span>
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedCounsel && (
        <aside className={styles.detailPanel} aria-label="Counsel details">
          <div className={styles.detailHead}>
            <span className={styles.detailHeadTitle}>{selectedCounsel.name}</span>
            <button
              type="button"
              className={styles.detailCloseBtn}
              onClick={() => setSelectedCounsel(null)}
              aria-label="Close details"
            >
              <X size={16} />
            </button>
          </div>

          <div className={styles.detailProfile}>
            <div className={styles.detailAvatar}>
              {getInitials(selectedCounsel.name)}
            </div>
            <div>
              <div className={styles.detailName}>{selectedCounsel.name}</div>
              <div className={styles.detailRole}>
                {selectedCounsel.barIdStatus === 'verified'
                  ? 'Verified Counsel'
                  : selectedCounsel.barIdStatus === 'rejected'
                  ? 'Rejected'
                  : 'Pending Review'}
              </div>
            </div>
          </div>

          <div className={styles.detailList}>
            <div className={styles.detailRow}>
              <span className={styles.detailKey}>Email</span>
              <span className={styles.detailVal}>{selectedCounsel.email}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailKey}>Bar ID</span>
              <span className={styles.detailVal}>{selectedCounsel.barId || '—'}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailKey}>Storage</span>
              <span className={styles.detailVal}>
                {formatBytes(selectedCounsel.usedStorageBytes)} /{' '}
                {formatBytes(selectedCounsel.allocatedStorageBytes)}
              </span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailKey}>Analyses</span>
              <span className={styles.detailVal}>
                {selectedCounsel.currentMonthForensicRuns ?? 0} /{' '}
                {selectedCounsel.monthlyForensicLimit ?? 0}
              </span>
            </div>
          </div>

          <div className={styles.detailActions}>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditingCounsel(selectedCounsel);
                setEditName(selectedCounsel.name);
                setEditBarId(selectedCounsel.barId || '');
                setEditStorageGb(String(+((selectedCounsel.allocatedStorageBytes || 0) / 1024 ** 3).toFixed(2)));
                setEditRuns(String(selectedCounsel.monthlyForensicLimit || 0));
              }}
            >
              Edit
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setRemovingCounsel(selectedCounsel)}
            >
              Remove
            </Button>
          </div>
        </aside>
      )}
      </div>

      {/* ── Modal 1: Onboard New Counsel (matches Super Admin "Register Organization") ── */}
      {onboardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboard-modal-title"
          onClick={() => !addMutation.isPending && setOnboardOpen(false)}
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
            className={formStyles.form}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 560,
              background: '#ffffff',
              borderRadius: 16,
              padding: 24,
              boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.24)',
            }}
            onSubmit={(event) => {
              event.preventDefault();
              addMutation.mutate({
                name: newName.trim(),
                email: newEmail.trim(),
                barId: newBarId.trim(),
                password: newPassword.trim() || undefined,
                allocatedStorageBytes: Math.round((Number(newStorageGb) || 0) * 1024 ** 3),
                monthlyForensicLimit: Number(newRuns) || 0,
              });
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2
                id="onboard-modal-title"
                style={{ margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)' }}
              >
                Add Member
              </h2>
              <button
                type="button"
                onClick={() => setOnboardOpen(false)}
                aria-label="Close"
                style={{ border: 'none', background: 'transparent', fontSize: 18, color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            <div className={formStyles.floatingGrid}>
              <div className={formStyles.floatingField}>
                <input id="onboard-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder=" " required autoFocus />
                <label htmlFor="onboard-name">Full Name *</label>
              </div>
              <div className={formStyles.floatingField}>
                <input id="onboard-email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder=" " required />
                <label htmlFor="onboard-email">Email *</label>
              </div>
              <div className={formStyles.floatingField}>
                <input id="onboard-barid" value={newBarId} onChange={(e) => setNewBarId(e.target.value)} placeholder=" " required />
                <label htmlFor="onboard-barid">Bar Council ID *</label>
              </div>
              <div className={formStyles.floatingField}>
                <input
                  id="onboard-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder=" "
                  minLength={6}
                />
                <label htmlFor="onboard-password">Temporary Password</label>
              </div>
              <div className={formStyles.floatingField}>
                <input
                  id="onboard-storage"
                  type="number"
                  min={0}
                  step="0.1"
                  value={newStorageGb}
                  onChange={(e) => setNewStorageGb(e.target.value)}
                  placeholder=" "
                  aria-describedby="onboard-hint"
                />
                <label htmlFor="onboard-storage">Allocated Storage (GB)</label>
              </div>
              <div className={formStyles.floatingField}>
                <input
                  id="onboard-runs"
                  type="number"
                  min={0}
                  step={1}
                  value={newRuns}
                  onChange={(e) => setNewRuns(e.target.value)}
                  placeholder=" "
                  aria-describedby="onboard-hint"
                />
                <label htmlFor="onboard-runs">Monthly Forensic Limit</label>
              </div>
            </div>

            <p id="onboard-hint" style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
              {seatsRemaining} seat{seatsRemaining === 1 ? '' : 's'} remaining. Leave the password blank to generate one.
              Set a limit to 0 to share the organization's remaining pool.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setOnboardOpen(false)} disabled={addMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={addMutation.isPending}>
                Add member
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ── Modal: Edit my own limits (same look as Add Member) ── */}
      {myLimitsOpen && me && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="my-limits-modal-title"
          onClick={() => !myLimitsMutation.isPending && setMyLimitsOpen(false)}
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
            className={formStyles.form}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 480,
              background: '#ffffff',
              borderRadius: 16,
              padding: 24,
              boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.24)',
            }}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              myLimitsMutation.mutate({
                allocatedStorageBytes: Math.round((Number(form.get('storageGb')) || 0) * 1024 ** 3),
                monthlyForensicLimit: Number(form.get('runs')) || 0,
              });
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2
                id="my-limits-modal-title"
                style={{ margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)' }}
              >
                Edit My Limits
              </h2>
              <button
                type="button"
                onClick={() => setMyLimitsOpen(false)}
                aria-label="Close"
                style={{ border: 'none', background: 'transparent', fontSize: 18, color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            <div className={formStyles.floatingGrid}>
              <div className={formStyles.floatingField}>
                <input
                  id="my-storage"
                  name="storageGb"
                  type="number"
                  min={0}
                  step="0.1"
                  defaultValue={+((me.allocatedStorageBytes || 0) / 1024 ** 3).toFixed(2)}
                  placeholder=" "
                  aria-describedby="my-limits-hint"
                  required
                  autoFocus
                />
                <label htmlFor="my-storage">Allocated Storage (GB) *</label>
              </div>
              <div className={formStyles.floatingField}>
                <input
                  id="my-runs"
                  name="runs"
                  type="number"
                  min={0}
                  step={1}
                  defaultValue={me.monthlyForensicLimit || 0}
                  placeholder=" "
                  aria-describedby="my-limits-hint"
                  required
                />
                <label htmlFor="my-runs">Monthly Forensic Limit *</label>
              </div>
            </div>

            <p id="my-limits-hint" style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
              Taken from your organization's total, like any member's limits. Set 0 to share the organization's
              remaining pool.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setMyLimitsOpen(false)} disabled={myLimitsMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={myLimitsMutation.isPending}>
                Save limits
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ── Modal 2: Edit Counsel Details ── */}
      {editingCounsel && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-counsel-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !updateMutation.isPending) {
              setEditingCounsel(null);
            }
          }}
        >
          <form
            className={styles.modalCard}
            onSubmit={(event) => {
              event.preventDefault();
              updateMutation.mutate({
                userId: editingCounsel.id,
                name: editName.trim(),
                barId: editBarId.trim(),
                allocatedStorageBytes: Math.round(Number(editStorageGb) * 1024 ** 3),
                monthlyForensicLimit: Number(editRuns),
              });
            }}
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="edit-counsel-title" className={styles.modalTitle}>
                  Update Counsel Profile
                </h3>
                <p className={styles.modalSubtitle}>{editingCounsel.email}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setEditingCounsel(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.fieldGroup}>
                <label htmlFor="edit-counsel-name" className={styles.fieldLabel}>
                  Full Legal Name
                </label>
                <input
                  id="edit-counsel-name"
                  className={styles.fieldInput}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="edit-counsel-barid" className={styles.fieldLabel}>
                  Bar Council License ID
                </label>
                <input
                  id="edit-counsel-barid"
                  className={styles.fieldInput}
                  value={editBarId}
                  onChange={(e) => setEditBarId(e.target.value)}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="edit-counsel-storage" className={styles.fieldLabel}>
                  Storage limit (GB)
                </label>
                <input
                  id="edit-counsel-storage"
                  className={styles.fieldInput}
                  type="number"
                  min={0}
                  step={0.01}
                  value={editStorageGb}
                  onChange={(e) => setEditStorageGb(e.target.value)}
                  aria-describedby="edit-counsel-limits-hint"
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="edit-counsel-runs" className={styles.fieldLabel}>
                  Monthly analysis runs
                </label>
                <input
                  id="edit-counsel-runs"
                  className={styles.fieldInput}
                  type="number"
                  min={0}
                  step={1}
                  value={editRuns}
                  onChange={(e) => setEditRuns(e.target.value)}
                  aria-describedby="edit-counsel-limits-hint"
                  required
                />
                <p id="edit-counsel-limits-hint" className={styles.modalSubtitle}>
                  Set 0 to let this member share the organization's remaining pool. Limits are taken from your
                  organization's total.
                </p>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setEditingCounsel(null)}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={updateMutation.isPending}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ── Modal 3: Safe Removal Confirmation ── */}
      {removingCounsel && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-counsel-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !removeMutation.isPending) {
              setRemovingCounsel(null);
            }
          }}
        >
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div>
                <h3 id="remove-counsel-title" className={styles.modalTitle}>
                  Remove Counsel from Practice
                </h3>
                <p className={styles.modalSubtitle}>
                  Revoke organization membership for {removingCounsel.name}
                </p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setRemovingCounsel(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.warningBox}>
                Are you sure you want to remove <strong>{removingCounsel.name}</strong> (
                {removingCounsel.email}) from{' '}
                <strong>{orgData?.name || 'your organization'}</strong>? Their seat will
                be released immediately and their workspace access will be deactivated.
              </div>
            </div>

            <div className={styles.modalFooter}>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setRemovingCounsel(null)}
                disabled={removeMutation.isPending}
              >
                Keep Counsel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                isLoading={removeMutation.isPending}
                onClick={() => removeMutation.mutate(removingCounsel.id)}
              >
                Remove Counsel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
