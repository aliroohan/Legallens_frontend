import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useLogout } from '../../hooks/auth/useLogout';
import styles from './Sidebar.module.css';

const lawyerNav = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Cases', path: '/cases', icon: Briefcase },
];

const orgNav = [
  { label: 'Firm', path: '/org', icon: Building2 },
  { label: 'Cases', path: '/cases', icon: Briefcase },
];

const adminNav = [
  { label: 'Platform', path: '/admin', icon: Building2 },
];

const LAUNCH_DURATION_MS = 720;

export const Sidebar = () => {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useLogout();
  const [isLaunching, setIsLaunching] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePlaneToggle = () => {
    if (isLaunching) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      toggleSidebar();
      return;
    }

    setIsLaunching(true);
    timerRef.current = window.setTimeout(() => {
      toggleSidebar();
      setIsLaunching(false);
      timerRef.current = null;
    }, LAUNCH_DURATION_MS);
  };

  const navItems =
    user?.role === 'super_admin'
      ? adminNav
      : user?.role === 'org_admin'
        ? orgNav
        : lawyerNav;

  const workspaceLabel =
    user?.role === 'super_admin'
      ? 'Platform'
      : user?.role === 'org_admin'
        ? 'Organization'
        : 'Lawyer Workspace';

  const roleLabel =
    user?.role === 'super_admin'
      ? 'Super Admin'
      : user?.role === 'org_admin'
        ? 'Org Admin'
        : 'Lawyer';

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'LL';

  return (
    <div
      className={`${styles.shell} ${sidebarCollapsed ? styles.shellCollapsed : ''}`}
    >
      <aside
        className={`${styles.sidebar} ${sidebarCollapsed ? styles.sidebarCollapsed : ''}`}
        aria-hidden={sidebarCollapsed || undefined}
      >
        {/* Subtle decorative corner glow */}
        <div className={styles.ambientGlow} aria-hidden="true" />

        <div className={styles.topSection}>
          {/* Brand Crest */}
          <div className={styles.brand}>
            <div className={styles.logoCrest}>
              <svg
                width="24"
                height="28"
                viewBox="0 0 30 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle cx="15" cy="15" r="14" stroke="currentColor" strokeWidth="2.4" />
                <circle cx="15" cy="15" r="8" stroke="currentColor" strokeWidth="1.9" />
                <line x1="15" y1="1" x2="15" y2="29" stroke="currentColor" strokeWidth="1.9" />
                <line x1="1" y1="15" x2="29" y2="15" stroke="currentColor" strokeWidth="1.9" />
                <line x1="15" y1="29" x2="15" y2="36" stroke="currentColor" strokeWidth="1.9" />
              </svg>
            </div>
            <div className={styles.brandTextGroup}>
              <span className={styles.brandName}>Legalens</span>
              <span className={styles.workspaceBadge}>{workspaceLabel}</span>
            </div>
          </div>

          {/* Practice Card */}
          <div className={styles.firmInfo}>
            <div className={styles.firmTopRow}>
              <span className={styles.firmDot} aria-hidden="true" />
              <span className={styles.firmLabel}>Practice</span>
            </div>
            <p className={styles.firmName}>
              {user?.organizationName || 'Independent Practice'}
            </p>
          </div>

          {/* Navigation */}
          <nav className={styles.nav} aria-label="Main Navigation">
            <span className={styles.navSectionLabel}>Workspace</span>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  tabIndex={sidebarCollapsed ? -1 : 0}
                  className={({ isActive }) =>
                    `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
                  }
                >
                  <span className={styles.navIconWrap}>
                    <Icon size={17} className={styles.navIcon} />
                  </span>
                  <span className={styles.navLabel}>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className={styles.bottomSection}>
          <div className={styles.userCard}>
            <div className={styles.userInfo}>
              <div className={styles.userAvatar}>{userInitials}</div>
              <div className={styles.userNameGroup}>
                <span className={styles.userName} title={user?.name}>
                  {user?.name || 'Lawyer'}
                </span>
                <span className={styles.userRole}>{roleLabel}</span>
              </div>
            </div>
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={() => logout.mutate()}
              title="Sign out"
              aria-label="Sign out"
              tabIndex={sidebarCollapsed ? -1 : 0}
              disabled={logout.isPending}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Minimal Green Paper-Plane Toggle (centered on right vertical edge) ── */}
      <button
        type="button"
        onClick={handlePlaneToggle}
        disabled={isLaunching}
        className={[
          styles.planeHandle,
          sidebarCollapsed ? styles.planeHandleCollapsed : '',
          isLaunching ? styles.planeLaunching : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
        aria-expanded={!sidebarCollapsed}
        aria-busy={isLaunching}
        title={sidebarCollapsed ? 'Open navigation' : 'Collapse navigation'}
      >
        <span className={styles.dustPuff} aria-hidden="true">
          <span className={`${styles.dustParticle} ${styles.p1}`} />
          <span className={`${styles.dustParticle} ${styles.p2}`} />
          <span className={`${styles.dustParticle} ${styles.p3}`} />
          <span className={`${styles.dustParticle} ${styles.p4}`} />
          <span className={`${styles.dustParticle} ${styles.p5}`} />
          <span className={`${styles.dustParticle} ${styles.p6}`} />
          <span className={`${styles.dustParticle} ${styles.p7}`} />
        </span>
        <span className={styles.planeWrap} aria-hidden="true">
          <svg
            className={styles.planeSvg}
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Clean solid green paper plane poised toward the upper-right */}
            <path
              d="M21.426 2.574a.85.85 0 0 0-.91-.192L2.63 9.26a.85.85 0 0 0-.044 1.568l6.736 2.887 8.43-6.645-5.862 7.79 2.717 6.535a.85.85 0 0 0 1.573-.027l5.436-17.884a.85.85 0 0 0-.19-.91Z"
              fill="currentColor"
            />
          </svg>
        </span>
      </button>
    </div>
  );
};
