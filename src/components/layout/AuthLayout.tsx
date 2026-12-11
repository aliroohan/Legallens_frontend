import { useEffect, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  FileText,
  Globe,
  Hash,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react';
import styles from './AuthLayout.module.css';

interface AuthLayoutProps {
  children?: ReactNode;
  activeTab?: 'signin' | 'register';
  closable?: boolean;
}

const NAV_LINKS = [
  { label: 'Forensics', target: '/auth/signin' },
  { label: 'Vault', target: '/auth/signin' },
  { label: 'Security', target: '/auth/signin' },
];

const CAPABILITY_BADGES = [
  { icon: Camera, label: 'Error Level Analysis' },
  { icon: ScanSearch, label: 'Noise Forensics' },
  { icon: Globe, label: 'Reverse Search' },
  { icon: FileText, label: 'Evidence Vault' },
  { icon: Hash, label: 'SHA-256 Hash' },
  { icon: ShieldCheck, label: 'Audit Trail' },
];

/**
 * AuthLayout — Minimalist editorial LegalLens landing hero with animated
 * dark-to-light sage green architectural bars and a blurred-backdrop auth card.
 */
export const AuthLayout = ({
  children,
  activeTab,
  closable = true,
}: AuthLayoutProps) => {
  const navigate = useNavigate();
  const isModalOpen = Boolean(children);

  useEffect(() => {
    if (!isModalOpen || !closable) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, closable, navigate]);

  const handleClose = () => {
    if (closable) {
      navigate('/');
    }
  };

  return (
    <div className={styles.root}>
      {/* ── Background Hero Stage (blurs when modal card is open) ── */}
      <div
        className={`${styles.stage} ${isModalOpen ? styles.stageBlurred : ''}`}
        aria-hidden={isModalOpen || undefined}
      >
        {/* Animated dark-to-light green architectural bars moving toward the middle */}
        <div className={styles.leftColumns} aria-hidden="true">
          <div className={`${styles.col} ${styles.bar1}`} />
          <div className={`${styles.col} ${styles.bar2}`} />
          <div className={`${styles.col} ${styles.bar3}`} />
          <div className={`${styles.col} ${styles.bar4}`} />
          <div className={`${styles.col} ${styles.bar5}`} />
          <div className={`${styles.col} ${styles.bar6}`} />
        </div>
        <div className={styles.rightColumns} aria-hidden="true">
          <div className={`${styles.col} ${styles.bar6}`} />
          <div className={`${styles.col} ${styles.bar5}`} />
          <div className={`${styles.col} ${styles.bar4}`} />
          <div className={`${styles.col} ${styles.bar3}`} />
          <div className={`${styles.col} ${styles.bar2}`} />
          <div className={`${styles.col} ${styles.bar1}`} />
        </div>

        {/* Top Navbar */}
        <header className={styles.navbar}>
          <Link to="/" className={styles.brand}>
            <span className={styles.logoMark}>
              <svg
                width="28"
                height="34"
                viewBox="0 0 30 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle cx="15" cy="15" r="14" stroke="#2F4F2F" strokeWidth="2" />
                <circle cx="15" cy="15" r="8" stroke="#2F4F2F" strokeWidth="1.5" />
                <line x1="15" y1="1" x2="15" y2="29" stroke="#2F4F2F" strokeWidth="1.5" />
                <line x1="1" y1="15" x2="29" y2="15" stroke="#2F4F2F" strokeWidth="1.5" />
                <line x1="15" y1="29" x2="15" y2="36" stroke="#2F4F2F" strokeWidth="1.5" />
              </svg>
            </span>
            <span className={styles.brandWordmark}>Legalens</span>
          </Link>

          <nav className={styles.navLinks} aria-label="Primary">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={styles.navLink}
                onClick={() => navigate(item.target)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className={styles.navActions}>
            <button
              type="button"
              className={styles.navCta}
              onClick={() => navigate('/auth/signin')}
            >
              Get started
            </button>
          </div>
        </header>

        {/* Minimalist Editorial Hero */}
        <main className={styles.hero}>
          <span className={styles.eyebrow}>Digital Forensics</span>

          <h1 className={styles.headline}>
            Evidence,
            <br />
            <span className={styles.headlineAccent}>Beyond Doubt.</span>
          </h1>

          <p className={styles.subtitle}>Forensic clarity for modern counsel.</p>

          <div className={styles.ctaRow}>
            <button
              type="button"
              className={styles.primaryCta}
              onClick={() => navigate('/auth/register')}
            >
              Get started
            </button>
            <button
              type="button"
              className={styles.secondaryCta}
              onClick={() => navigate('/auth/signin')}
            >
              Sign in
            </button>
          </div>
        </main>

        {/* Minimal Bottom Icon Strip */}
        <footer className={styles.footerStrip}>
          <div className={styles.badgeRow}>
            {CAPABILITY_BADGES.map(({ icon: Icon, label }) => (
              <div key={label} className={styles.capabilityTile} title={label} aria-label={label}>
                <Icon size={16} />
              </div>
            ))}
          </div>
        </footer>
      </div>

      {/* ── Blurred Backdrop & Centered Auth Modal Card ── */}
      {isModalOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleClose();
            }
          }}
        >
          <div className={styles.modalCard}>
            <div className={styles.modalTopBar}>
              <div className={styles.modalBrand}>
                <svg
                  width="22"
                  height="26"
                  viewBox="0 0 30 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <circle cx="15" cy="15" r="14" stroke="#2F4F2F" strokeWidth="2" />
                  <circle cx="15" cy="15" r="8" stroke="#2F4F2F" strokeWidth="1.5" />
                  <line x1="15" y1="1" x2="15" y2="29" stroke="#2F4F2F" strokeWidth="1.5" />
                  <line x1="1" y1="15" x2="29" y2="15" stroke="#2F4F2F" strokeWidth="1.5" />
                  <line x1="15" y1="29" x2="15" y2="36" stroke="#2F4F2F" strokeWidth="1.5" />
                </svg>
                <span className={styles.modalBrandText}>Legalens</span>
              </div>

              {closable && (
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={handleClose}
                  aria-label="Close authentication dialog"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {activeTab && (
              <div className={styles.tabSwitcher} role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'signin'}
                  className={`${styles.tabBtn} ${activeTab === 'signin' ? styles.tabBtnActive : ''}`}
                  onClick={() => navigate('/auth/signin')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'register'}
                  className={`${styles.tabBtn} ${activeTab === 'register' ? styles.tabBtnActive : ''}`}
                  onClick={() => navigate('/auth/register')}
                >
                  Register
                </button>
              </div>
            )}

            <div className={styles.modalBody}>{children}</div>
          </div>
        </div>
      )}
    </div>
  );
};
