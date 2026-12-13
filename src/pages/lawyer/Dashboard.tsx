import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  FolderOpen,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import { useAuthStore } from '../../store/authStore';
import { useCases } from '../../hooks/cases/useCases';
import styles from './Dashboard.module.css';

import type { Case } from '../../types';

const HERO_PANELS = [46, 0, 70, 18, 92, 30, 60] as const;

const TOPIC_PILLS = ['Cases', 'Evidence', 'Judgement', 'Forensics'];

function formatStorage(bytes?: number) {
  if (bytes === undefined || bytes === null) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value >= 10 || unit === 0 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

function percent(used?: number, limit?: number) {
  if (!limit || limit <= 0 || used === undefined || used === null) return 0;
  return Math.max(0, Math.min(100, (used / limit) * 100));
}

export const Dashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement | null>(null);
  const metricsRef = useRef<HTMLDivElement | null>(null);
  const [metricsVisible, setMetricsVisible] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const el = metricsRef.current;
    if (!el || metricsVisible) return;

    let hasScrolled = false;
    let isInView = false;

    const tryReveal = () => {
      if (hasScrolled && isInView) {
        setMetricsVisible(true);
        observer.disconnect();
        document.removeEventListener('scroll', onScroll, { capture: true });
      }
    };

    const onScroll = () => {
      hasScrolled = true;
      tryReveal();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        tryReveal();
      },
      { threshold: 0.15 },
    );

    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [metricsVisible]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      heroRef.current?.style.setProperty('--sp', '0');
      return;
    }

    let rafId = 0;
    const updateScrollProgress = () => {
      rafId = 0;
      const el = heroRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom >= 0) {
          const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
          el.style.setProperty('--sp', progress.toFixed(4));
        }
      }

      const mEl = metricsRef.current;
      if (mEl) {
        const mRect = mEl.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const branchProgress = Math.min(
          1,
          Math.max(0, (vh * 0.98 - mRect.top) / Math.max(1, vh * 0.25)),
        );
        mEl.style.setProperty('--branch-p', branchProgress.toFixed(4));
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollProgress);
      }
    };

    updateScrollProgress();
    document.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('scroll', scheduleUpdate, { capture: true });
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Counsel';

  const { data: casesData, isLoading } = useCases({ limit: 100, sort: '-updatedAt' });
  const { data: openCasesData } = useCases({ status: 'Open' });

  const cases: Case[] = casesData?.data?.items || casesData?.data?.data || [];
  const totalOpen = openCasesData?.data?.total ?? cases.filter((c: Case) => c.status === 'Open').length;
  const totalEvidence = cases.reduce((acc: number, c: Case) => acc + (c.fileCount || 0), 0);
  const usedStorage = formatStorage(user?.usedStorageBytes);
  const storageLimit = formatStorage(user?.allocatedStorageBytes);
  const analysisUsed = user?.currentMonthForensicRuns ?? 0;
  const analysisLimit = user?.monthlyForensicLimit;
  const analysisPct = percent(analysisUsed, analysisLimit);
  const storagePct = percent(user?.usedStorageBytes, user?.allocatedStorageBytes);

  return (
    <div className={styles.container}>
      <section ref={heroRef} className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className={styles.heroTitle}>
            <span>{greeting},</span>{' '}
            <em>{firstName}.</em>
          </h1>
          <div className={styles.heroMeta}>
            <p className={styles.heroLead}>
              A quiet read of the matters on your desk. Open cases, evidence on file, and the work already in motion.
            </p>
            <ul className={styles.pills}>
              {TOPIC_PILLS.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.filmstrip} aria-hidden="true">
          {HERO_PANELS.map((offsetTop, index) => (
            <div
              key={index}
              className={styles.frame}
              style={
                {
                  '--i': index,
                  '--t': `${offsetTop}px`,
                  '--delay': `${180 + index * 65}ms`,
                } as CSSProperties
              }
            >
              <img
                src="/hero.jpg"
                alt=""
                draggable={false}
                decoding="async"
                className={styles.frameImage}
              />
            </div>
          ))}
        </div>
      </section>

      <div
        ref={metricsRef}
        className={`${styles.metricsSection} ${metricsVisible ? styles.metricsVisible : ''}`}
      >
        <svg
          className={styles.branchSvg}
          viewBox="0 0 1200 64"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 600 0 L 600 22" className={styles.branchLine} pathLength={1} />
          <path d="M 600 22 L 162 22 Q 150 22 150 34 L 150 62" className={styles.branchLine} pathLength={1} />
          <path d="M 600 22 L 462 22 Q 450 22 450 34 L 450 62" className={styles.branchLine} pathLength={1} />
          <path d="M 600 22 L 738 22 Q 750 22 750 34 L 750 62" className={styles.branchLine} pathLength={1} />
          <path d="M 600 22 L 1038 22 Q 1050 22 1050 34 L 1050 62" className={styles.branchLine} pathLength={1} />
          <circle cx="150" cy="60" r="4" className={styles.branchDot} />
          <circle cx="450" cy="60" r="4" className={styles.branchDot} />
          <circle cx="750" cy="60" r="4" className={styles.branchDot} />
          <circle cx="1050" cy="60" r="4" className={styles.branchDot} />
        </svg>

        <div className={styles.metricsGrid}>
        {/* Card 1: Open Cases — Ice-blue Bento Ring */}
        <article className={`${styles.metricCard} ${styles.bentoIce}`}>
          <div className={styles.bentoHead}>
            <span className={styles.bentoTitle}>Open cases</span>
          </div>
          <div className={styles.ringWrap}>
            <svg viewBox="0 0 110 110" className={styles.ringSvg} aria-hidden="true">
              {/* Outer glass bezel */}
              <circle cx="55" cy="55" r="50" fill="none" stroke="rgba(46, 125, 99, 0.2)" strokeWidth="2.5" />
              <circle cx="55" cy="55" r="46" fill="none" stroke="rgba(82, 183, 136, 0.28)" strokeWidth="1" />
              {/* 4 cardinal ticks */}
              <line x1="55" y1="3" x2="55" y2="12" stroke="var(--color-secondary)" strokeWidth="2" strokeLinecap="round" />
              <line x1="55" y1="98" x2="55" y2="107" stroke="var(--color-secondary)" strokeWidth="2" strokeLinecap="round" />
              <line x1="3" y1="55" x2="12" y2="55" stroke="var(--color-secondary)" strokeWidth="2" strokeLinecap="round" />
              <line x1="98" y1="55" x2="107" y2="55" stroke="var(--color-secondary)" strokeWidth="2" strokeLinecap="round" />
              {/* Fine dotted inner rings */}
              <circle cx="55" cy="55" r="39" fill="none" stroke="rgba(27, 77, 62, 0.22)" strokeWidth="1" strokeDasharray="1.5 4.5" />
              <circle cx="55" cy="55" r="28" fill="none" stroke="rgba(46, 125, 99, 0.2)" strokeWidth="1" strokeDasharray="1 4" />
              {/* Active progress arc */}
              <circle
                cx="55"
                cy="55"
                r="34"
                fill="none"
                stroke="var(--sage-dark)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="214"
                strokeDashoffset={Math.max(24, 214 - Math.min(totalOpen, 20) * 9)}
                transform="rotate(-90 55 55)"
              />
            </svg>
            <span className={styles.ringValue}>{totalOpen}</span>
          </div>
          <div className={styles.bentoLegend}>
            <span className={styles.legendItem}>
              <i className={styles.dotNavy} /> Active matters
            </span>
            <span className={styles.legendVal}>{totalOpen}</span>
          </div>
        </article>

        {/* Card 2: Files — Slate Pattern */}
        <article className={`${styles.metricCard} ${styles.bentoPattern}`}>
          <div className={styles.bentoHead}>
            <span className={styles.bentoTitle}>Files</span>
          </div>
          <div className={styles.bentoBody}>
            <span className={styles.bentoValue}>{totalEvidence}</span>
            <span className={styles.bentoMeta}>Evidence across all cases</span>
          </div>
        </article>

        {/* Card 3: Analyses — Sparkline */}
        <article className={`${styles.metricCard} ${styles.bentoDark}`}>
          <div className={styles.bentoHead}>
            <span className={styles.bentoTitleLight}>Analyses</span>
          </div>
          <div className={styles.bentoBody}>
            <span className={styles.bentoValueLight}>{analysisUsed}</span>
            <span className={styles.bentoMetaLight}>
              of {analysisLimit ?? '—'} this month ({Math.round(analysisPct)}%)
            </span>
          </div>
          <svg viewBox="0 0 180 42" className={styles.sparkSvg} aria-hidden="true">
            <path
              d="M4 34 C 28 34, 34 18, 56 22 C 78 26, 86 10, 112 16 C 134 22, 148 8, 172 10"
              fill="none"
              stroke="var(--sage-soft)"
              strokeWidth="2"
            />
            <path
              d="M4 34 C 28 34, 34 18, 56 22 C 78 26, 86 10, 112 16 C 134 22, 148 8, 172 10"
              fill="none"
              stroke="var(--blue-sky)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="172" cy="10" r="4" fill="var(--blue-sky)" />
            <circle cx="172" cy="10" r="8" fill="var(--sage-soft)" />
          </svg>
        </article>

        {/* Card 4: Storage — Deep Navy + Mini Bar Chart */}
        <article className={`${styles.metricCard} ${styles.bentoDark}`}>
          <div className={styles.bentoHead}>
            <span className={styles.bentoTitleLight}>Storage</span>
            <span className={styles.bentoChip}>{Math.round(storagePct)}%</span>
          </div>
          <div className={styles.bentoBody}>
            <span className={styles.bentoValueLight}>{usedStorage}</span>
            <span className={styles.bentoMetaLight}>of {storageLimit}</span>
          </div>
          <div className={styles.miniBars} aria-hidden="true">
            <span className={styles.miniBar} style={{ height: '42%' }} />
            <span className={`${styles.miniBar} ${styles.miniBarActive}`} style={{ height: `${Math.max(28, Math.round(storagePct))}%` }} />
            <span className={styles.miniBar} style={{ height: '58%' }} />
            <span className={styles.miniBar} style={{ height: '34%' }} />
          </div>
        </article>
        </div>
      </div>

      <div className={styles.createRow} style={{ display: 'flex', justifyContent: 'flex-end', margin: '24px 0' }}>
        <Button
          variant="primary"
          size="lg"
          icon={<Plus size={16} />}
          onClick={() => navigate('/cases/new')}
        >
          Create case
        </Button>
      </div>

      <div>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>Recent Cases</h3>
          <Link to="/cases" className={styles.viewAllLink}>
            View all cases <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.tableCard}>
          {isLoading ? (
            <div className={styles.emptyState}>
              <Spinner size="md" />
              <p>Loading recent cases...</p>
            </div>
          ) : cases.length === 0 ? (
            <div className={styles.emptyState}>
              <FolderOpen size={40} color="var(--sage-mid)" />
              <p style={{ fontWeight: 'var(--fw-medium)', color: 'var(--text-primary)' }}>
                No cases yet
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => navigate('/cases/new')}
                style={{ marginTop: 'var(--space-2)' }}
              >
                Create Case
              </Button>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Case #</th>
                  <th>Title</th>
                  <th>Client</th>
                  <th>Matter Type</th>
                  <th>Evidence</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={styles.caseNumber}>{c.caseNumber || c.id.slice(0, 8)}</span>
                    </td>
                    <td>
                      <Link to={`/cases/${c.id}`} className={styles.caseTitle}>
                        {c.title}
                      </Link>
                    </td>
                    <td>{c.clientName}</td>
                    <td>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                        {c.matterType}
                      </span>
                    </td>
                    <td>{c.fileCount ?? 0} files</td>
                    <td>
                      <StatusBadge
                        label={c.status}
                        tone={c.status === 'Open' ? 'success' : 'neutral'}
                      />
                    </td>
                    <td>
                      <Link
                        to={`/cases/${c.id}`}
                        style={{
                          fontSize: 'var(--text-xs)',
                          color: 'var(--sage-dark)',
                          fontWeight: 'var(--fw-semibold)',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                        }}
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
