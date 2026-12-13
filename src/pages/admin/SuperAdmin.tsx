import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Database, HardDrive, Users } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { auditApi } from '../../api/audit.api';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import { apiErrorMessage } from '../../utils/homePath';
import type { Organization, StorageOverview, StorageTenant } from '../../types';
import styles from './Admin.module.css';

type Tab = 'organizations' | 'storage' | 'bar' | 'quotas' | 'audit';

const TABS: { id: Tab; label: string }[] = [
  { id: 'organizations', label: 'Organizations' },
  { id: 'storage', label: 'Storage' },
  { id: 'bar', label: 'Bar IDs' },
  { id: 'quotas', label: 'Quotas' },
  { id: 'audit', label: 'Audit' },
];

function gb(bytes: number) {
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(value >= 10 ? 1 : 2);
  return `${formatted} ${units[index]}`;
}

function usagePercent(used: number, allocated: number) {
  if (!allocated) return 0;
  return Math.min(100, (used / allocated) * 100);
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function UsageBar({ used, allocated }: { used: number; allocated: number }) {
  const percent = usagePercent(used, allocated);
  const tone = percent >= 90 ? styles.usageFillDanger : percent >= 70 ? styles.usageFillWarn : '';

  return (
    <div className={styles.usageRow}>
      <div className={styles.usageTrack} aria-hidden="true">
        <div className={`${styles.usageFill} ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <div className={styles.usageRowMeta}>
        <span>{formatBytes(used)} used</span>
        <span>{percent.toFixed(percent > 0 && percent < 1 ? 2 : 0)}%</span>
      </div>
    </div>
  );
}

function StorageTable({
  rows,
  emptyLabel,
  kind,
}: {
  rows: StorageTenant[];
  emptyLabel: string;
  kind: 'organization' | 'lawyer';
}) {
  if (rows.length === 0) {
    return <div className={styles.emptyState}>{emptyLabel}</div>;
  }

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>{kind === 'organization' ? 'Firm' : 'Lawyer'}</th>
          <th>Used</th>
          <th>Allocated</th>
          <th>Remaining</th>
          <th className={styles.usageBarCell}>Usage</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.orgId || row.userId}>
            <td>
              <div className={styles.identity}>
                <span className={styles.avatar}>{initials(row.name)}</span>
                <div>
                  {row.name}
                  {row.email ? <div className={styles.cellSub}>{row.email}</div> : null}
                </div>
              </div>
            </td>
            <td>{formatBytes(row.usedStorageBytes)}</td>
            <td>{formatBytes(row.allocatedStorageBytes)}</td>
            <td>{formatBytes(row.remainingStorageBytes)}</td>
            <td className={styles.usageBarCell}>
              <UsageBar used={row.usedStorageBytes} allocated={row.allocatedStorageBytes} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StorageDashboard({ overview }: { overview: StorageOverview }) {
  const usedPercent = usagePercent(overview.totalUsedStorageBytes, overview.totalAllocatedStorageBytes);
  const tenantCount = overview.organizationsCount + overview.independentUsersCount;

  return (
    <div className={styles.stack}>
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricTitle}>Allocated</span>
            <div className={styles.metricIcon}><HardDrive size={18} /></div>
          </div>
          <span className={styles.metricValue}>{formatBytes(overview.totalAllocatedStorageBytes)}</span>
          <span className={styles.metricMeta}>Total quota</span>
        </div>
        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricTitle}>In use</span>
            <div className={styles.metricIcon}><Database size={18} /></div>
          </div>
          <span className={styles.metricValue}>{formatBytes(overview.totalUsedStorageBytes)}</span>
          <span className={styles.metricMeta}>{usedPercent.toFixed(usedPercent > 0 && usedPercent < 1 ? 2 : 0)}% of platform quota</span>
        </div>
        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricTitle}>Remaining</span>
            <div className={styles.metricIcon}><HardDrive size={18} /></div>
          </div>
          <span className={styles.metricValue}>{formatBytes(overview.remainingStorageBytes)}</span>
          <span className={styles.metricMeta}>Still free</span>
        </div>
        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricTitle}>Tenants</span>
            <div className={styles.metricIcon}><Users size={18} /></div>
          </div>
          <span className={styles.metricValue}>{tenantCount}</span>
          <span className={styles.metricMeta}>
            {overview.organizationsCount} firms · {overview.independentUsersCount} independents
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) repeat(2, minmax(0, 1fr))',
          gap: 24,
          marginBottom: 12,
        }}
      >
        <div
          className={styles.usageCard}
          style={{
            border: '1.5px solid var(--color-earth)',
            borderRadius: 16,
            padding: '18px 20px',
            boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div className={styles.usageCardHeader} style={{ marginBottom: 12 }}>
            <h2 className={styles.usageCardTitle} style={{ fontSize: 15, color: 'var(--color-primary)' }}>
              Platform storage
            </h2>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                background: 'var(--sage-light)',
                color: 'var(--color-primary)',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {Math.round(usedPercent)}% used
            </span>
          </div>
          <div className={styles.usageTrack} role="progressbar" aria-valuenow={Math.round(usedPercent)} aria-valuemin={0} aria-valuemax={100}>
            <div
              className={`${styles.usageFill} ${usedPercent >= 90 ? styles.usageFillDanger : usedPercent >= 70 ? styles.usageFillWarn : ''}`}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
          <div style={{ marginTop: 10, fontSize: 12.5, color: '#64748b' }}>
            {formatBytes(overview.totalUsedStorageBytes)} of {formatBytes(overview.totalAllocatedStorageBytes)} allocated
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b' }}>
            Organizations
          </span>
          <strong style={{ fontSize: 28, color: '#0f172a', lineHeight: 1.1 }}>
            {overview.organizations.length}
          </strong>
          <span style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 600 }}>
            Firm-level quotas
          </span>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b' }}>
            Independent Lawyers
          </span>
          <strong style={{ fontSize: 28, color: '#0f172a', lineHeight: 1.1 }}>
            {overview.independentUsers.length}
          </strong>
          <span style={{ fontSize: 12, color: 'var(--color-earth)', fontWeight: 600 }}>
            Personal allocations
          </span>
        </div>
      </div>

      <section className={styles.section} style={{ marginTop: 24 }}>
        <div>
          <h2 className={styles.sectionTitle}>Organizations</h2>
          <p className={styles.sectionHint}>Firm-level quotas only. Case files stay private to each organization.</p>
        </div>
        <StorageTable
          kind="organization"
          rows={overview.organizations}
          emptyLabel="No organizations have been registered yet."
        />
      </section>

      <section className={styles.section} style={{ marginTop: 24 }}>
        <div>
          <h2 className={styles.sectionTitle}>Independent lawyers</h2>
          <p className={styles.sectionHint}>Personal storage allocations for lawyers who are not in a firm.</p>
        </div>
        <StorageTable
          kind="lawyer"
          rows={overview.independentUsers}
          emptyLabel="No independent lawyers on the platform."
        />
      </section>
    </div>
  );
}

export const SuperAdmin = () => {
  const [tab, setTab] = useState<Tab>('organizations');
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [auditPage, setAuditPage] = useState(1);
  const AUDIT_PAGE_SIZE = 10;
  const [quotaEdit, setQuotaEdit] = useState<
    | { kind: 'org'; id: string; name: string; maxUsers: number; monthlyForensicLimit: number; storageGb: number }
    | { kind: 'user'; id: string; name: string; monthlyForensicLimit: number; storageGb: number }
    | null
  >(null);
  const queryClient = useQueryClient();

  const orgs = useQuery({ queryKey: ['admin', 'orgs'], queryFn: adminApi.listOrganizations });
  const storage = useQuery({ queryKey: ['admin', 'storage'], queryFn: adminApi.storageOverview, enabled: tab === 'storage' });
  const pending = useQuery({
    queryKey: ['admin', 'pending'],
    queryFn: () => adminApi.listUsers({ barIdStatus: 'pending' }),
    enabled: tab === 'bar',
  });
  const independents = useQuery({
    queryKey: ['admin', 'independents'],
    queryFn: () => adminApi.listUsers({ isIndependent: true }),
    enabled: tab === 'quotas',
  });
  const logs = useQuery({ queryKey: ['admin', 'audit'], queryFn: auditApi.platform, enabled: tab === 'audit' });

  const createOrg = useMutation({
    mutationFn: adminApi.createOrganization,
    onSuccess: (result) => {
      const password = result.adminCredentials?.tempPassword;
      toast.success(password ? `Organization created. Temporary password: ${password}` : 'Organization created and credentials emailed.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'orgs'] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not create the organization.')),
  });

  const updateOrg = useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: Partial<Organization> }) => adminApi.updateOrganization(orgId, payload),
    onSuccess: () => {
      toast.success('Organization updated.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'orgs'] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Update failed.')),
  });

  const verify = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'verified' | 'rejected' }) => adminApi.verifyBarId(userId, status),
    onSuccess: () => {
      toast.success('Bar ID decision saved.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending'] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update Bar ID status.')),
  });

  const quotas = useMutation({
    mutationFn: ({ userId, monthlyForensicLimit, allocatedStorageBytes }: { userId: string; monthlyForensicLimit: number; allocatedStorageBytes: number }) =>
      adminApi.updateQuotas(userId, { monthlyForensicLimit, allocatedStorageBytes }),
    onSuccess: () => {
      toast.success('Quota updated.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'independents'] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update quotas.')),
  });

  return (
    <div className={styles.stack}>
      <div className={styles.pageIntro}>
      </div>
      <div className={styles.tabs} role="tablist" aria-label="Platform sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`${styles.tab} ${tab === item.id ? styles.tabActive : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'organizations' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="button" size="sm" onClick={() => setCreateOrgOpen(true)}>
              + Create organization
            </Button>
          </div>

          {createOrgOpen && (
            <div
              onClick={() => setCreateOrgOpen(false)}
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
                className={styles.form}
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
                  const form = new FormData(event.currentTarget);
                  createOrg.mutate(
                    {
                      name: String(form.get('name') || ''),
                      adminName: String(form.get('adminName') || ''),
                      adminEmail: String(form.get('adminEmail') || ''),
                      adminPassword: String(form.get('adminPassword') || ''),
                      maxUsers: Number(form.get('maxUsers') || 5),
                      monthlyForensicLimit: Number(form.get('monthlyForensicLimit') || 50),
                    },
                    {
                      onSuccess: () => {
                        setCreateOrgOpen(false);
                      },
                    }
                  );
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h2 style={{ margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)' }}>
                    Register Organization
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCreateOrgOpen(false)}
                    style={{ border: 'none', background: 'transparent', fontSize: 18, color: '#64748b', cursor: 'pointer' }}
                  >
                    ×
                  </button>
                </div>

                <div className={styles.floatingGrid}>
                  <div className={styles.floatingField}>
                    <input id="org-name" name="name" placeholder=" " required />
                    <label htmlFor="org-name">Firm Name *</label>
                  </div>
                  <div className={styles.floatingField}>
                    <input id="org-admin-name" name="adminName" placeholder=" " required />
                    <label htmlFor="org-admin-name">Admin Name *</label>
                  </div>
                  <div className={styles.floatingField}>
                    <input id="org-admin-email" name="adminEmail" type="email" placeholder=" " required />
                    <label htmlFor="org-admin-email">Admin Email *</label>
                  </div>
                  <div className={styles.floatingField}>
                    <input id="org-admin-pass" name="adminPassword" type="password" placeholder=" " minLength={6} required />
                    <label htmlFor="org-admin-pass">Temporary Password *</label>
                  </div>
                  <div className={styles.floatingField}>
                    <input id="org-max-users" name="maxUsers" type="number" min={1} defaultValue={5} placeholder=" " />
                    <label htmlFor="org-max-users">Max Users</label>
                  </div>
                  <div className={styles.floatingField}>
                    <input id="org-forensic-limit" name="monthlyForensicLimit" type="number" min={0} defaultValue={50} placeholder=" " />
                    <label htmlFor="org-forensic-limit">Monthly Forensic Limit</label>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setCreateOrgOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" isLoading={createOrg.isPending}>
                    Create organization
                  </Button>
                </div>
              </form>
            </div>
          )}
          {orgs.isLoading ? <Spinner /> : (
            <table className={styles.table}>
              <thead>
                <tr><th>Firm</th><th>Status</th><th>Users</th><th>Storage</th><th>Forensic runs</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {(orgs.data ?? []).map((org) => (
                  <tr key={org.orgId}>
                    <td>{org.name}<div>{org.adminEmail}</div></td>
                    <td><StatusBadge label={org.status} tone={org.status === 'active' ? 'success' : 'warning'} /></td>
                    <td>{org.userCount}/{org.maxUsers}</td>
                    <td>{gb(org.usedStorageBytes)} / {gb(org.allocatedStorageBytes)}</td>
                    <td>{org.currentMonthForensicRuns}/{org.monthlyForensicLimit}</td>
                    <td>
                      <Button type="button" size="sm" variant="secondary" onClick={() => updateOrg.mutate({ orgId: org.orgId, payload: { status: org.status === 'suspended' ? 'active' : 'suspended' } })}>
                        {org.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => updateOrg.mutate({ orgId: org.orgId, payload: { status: 'deactivated' } })}>Deactivate</Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setQuotaEdit({
                            kind: 'org',
                            id: org.orgId,
                            name: org.name,
                            maxUsers: org.maxUsers,
                            monthlyForensicLimit: org.monthlyForensicLimit,
                            storageGb: Number((org.allocatedStorageBytes / (1024 ** 3)).toFixed(2)),
                          })
                        }
                      >
                        Limits
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === 'storage' && (
        storage.isLoading ? (
          <Spinner />
        ) : storage.isError ? (
          <div className={styles.errorState}>{apiErrorMessage(storage.error, 'Could not load storage overview.')}</div>
        ) : storage.data ? (
          <StorageDashboard overview={storage.data} />
        ) : (
          <div className={styles.emptyState}>No storage data is available yet.</div>
        )
      )}

      {tab === 'bar' && (
        pending.isLoading ? <Spinner /> : (
          <table className={styles.table}>
            <thead><tr><th>Lawyer</th><th>Bar ID</th><th>Decision</th></tr></thead>
            <tbody>
              {(pending.data ?? []).map((user) => (
                <tr key={user.id}>
                  <td>{user.name}<div>{user.email}</div></td>
                  <td>{user.barId}</td>
                  <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <Button type="button" size="sm" onClick={() => verify.mutate({ userId: user.id, status: 'verified' })}>Verify</Button>
                      <Button type="button" size="sm" variant="danger" onClick={() => verify.mutate({ userId: user.id, status: 'rejected' })}>Reject</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {tab === 'quotas' && (
        independents.isLoading ? <Spinner /> : (
          <table className={styles.table}>
            <thead><tr><th>Independent lawyer</th><th>Storage</th><th>Monthly runs</th><th></th></tr></thead>
            <tbody>
              {(independents.data ?? []).map((user) => (
                <tr key={user.id}>
                  <td>{user.name}<div>{user.email}</div></td>
                  <td>{gb(user.usedStorageBytes || 0)} / {gb(user.allocatedStorageBytes || 0)}</td>
                  <td>{user.currentMonthForensicRuns || 0}/{user.monthlyForensicLimit || 0}</td>
                  <td>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setQuotaEdit({
                          kind: 'user',
                          id: user.id,
                          name: user.name,
                          monthlyForensicLimit: user.monthlyForensicLimit || 15,
                          storageGb: Number(((user.allocatedStorageBytes || 0) / (1024 ** 3)).toFixed(2)),
                        })
                      }
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {tab === 'audit' && (
        logs.isLoading ? <Spinner /> : (() => {
          const allLogs = logs.data ?? [];
          const totalPages = Math.max(1, Math.ceil(allLogs.length / AUDIT_PAGE_SIZE));
          const safePage = Math.min(auditPage, totalPages);
          const pageLogs = allLogs.slice((safePage - 1) * AUDIT_PAGE_SIZE, safePage * AUDIT_PAGE_SIZE);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <table className={styles.table}>
                <thead><tr><th>When</th><th>Action</th><th>Actor</th></tr></thead>
                <tbody>
                  {pageLogs.map((log) => (
                    <tr key={log.logId}>
                      <td>{new Date(log.timestamp).toLocaleString()}</td>
                      <td>{log.action}</td>
                      <td>{log.userEmail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {allLogs.length > AUDIT_PAGE_SIZE && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 4px' }}>
                  <span style={{ fontSize: 13, color: '#64748b' }}>
                    Page {safePage} of {totalPages} ({allLogs.length} entries)
                  </span>
                  <div style={{ display: 'inline-flex', gap: 8 }}>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={safePage <= 1}
                      onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={safePage >= totalPages}
                      onClick={() => setAuditPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })()
      )}
      {quotaEdit && (
        <div
          onClick={() => setQuotaEdit(null)}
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
            className={styles.form}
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
              const monthlyForensicLimit = Number(form.get('monthlyForensicLimit'));
              const gbValue = Number(form.get('storageGb'));
              if (!Number.isFinite(monthlyForensicLimit) || !Number.isFinite(gbValue)) return;

              if (quotaEdit.kind === 'org') {
                const maxUsers = Number(form.get('maxUsers'));
                if (!Number.isFinite(maxUsers)) return;
                updateOrg.mutate(
                  {
                    orgId: quotaEdit.id,
                    payload: {
                      maxUsers,
                      monthlyForensicLimit,
                      allocatedStorageBytes: Math.round(gbValue * 1024 ** 3),
                    },
                  },
                  { onSuccess: () => setQuotaEdit(null) }
                );
              } else {
                quotas.mutate(
                  {
                    userId: quotaEdit.id,
                    monthlyForensicLimit,
                    allocatedStorageBytes: Math.round(gbValue * 1024 ** 3),
                  },
                  { onSuccess: () => setQuotaEdit(null) }
                );
              }
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 style={{ margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)' }}>
                Edit Quotas — {quotaEdit.name}
              </h2>
              <button
                type="button"
                onClick={() => setQuotaEdit(null)}
                style={{ border: 'none', background: 'transparent', fontSize: 18, color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            <div className={styles.floatingGrid}>
              {quotaEdit.kind === 'org' && (
                <div className={styles.floatingField}>
                  <input
                    id="quota-max-users"
                    name="maxUsers"
                    type="number"
                    min={1}
                    defaultValue={quotaEdit.maxUsers}
                    placeholder=" "
                    required
                  />
                  <label htmlFor="quota-max-users">User Limit *</label>
                </div>
              )}
              <div className={styles.floatingField}>
                <input
                  id="quota-forensic-limit"
                  name="monthlyForensicLimit"
                  type="number"
                  min={0}
                  defaultValue={quotaEdit.monthlyForensicLimit}
                  placeholder=" "
                  required
                />
                <label htmlFor="quota-forensic-limit">Monthly Forensic Limit *</label>
              </div>
              <div className={styles.floatingField}>
                <input
                  id="quota-storage-gb"
                  name="storageGb"
                  type="number"
                  min={0}
                  step="0.1"
                  defaultValue={quotaEdit.storageGb}
                  placeholder=" "
                  required
                />
                <label htmlFor="quota-storage-gb">Allocated Storage (GB) *</label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setQuotaEdit(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={updateOrg.isPending || quotas.isPending}>
                Save quotas
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
