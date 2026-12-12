import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Palette,
  Search,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useLogout } from '../../hooks/auth/useLogout';
import { notificationsApi } from '../../api/notifications.api';
import { homePath } from '../../utils/homePath';
import styles from './AppHeader.module.css';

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

type ActivePopover = 'none' | 'notifications' | 'account';

export const AppHeader = () => {
  const { user } = useAuthStore();
  const logout = useLogout();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  const [popover, setPopover] = useState<ActivePopover>('none');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'blue' | 'purple' | 'green'>(() => {
    const saved = localStorage.getItem('legallens_theme');
    return saved === 'purple' || saved === 'green' ? saved : 'blue';
  });

  useEffect(() => {
    if (theme === 'blue') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
    localStorage.setItem('legallens_theme', theme);
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'blue' ? 'purple' : prev === 'purple' ? 'green' : 'blue'));
  };
  const [scrolled, setScrolled] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const notifications = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    refetchInterval: 15000,
  });

  const markRead = useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setPopover('none');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPopover('none');
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const items = [...(notifications.data ?? [])].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const unread = items.filter((item) => !item.read).length;

  const navItems =
    user?.role === 'super_admin'
      ? adminNav
      : user?.role === 'org_admin'
        ? orgNav
        : lawyerNav;

  const roleLabel =
    user?.role === 'super_admin'
      ? 'Super Admin'
      : user?.role === 'org_admin'
        ? 'Org Admin'
        : 'Lawyer';

  const workspaceLabel =
    user?.role === 'super_admin'
      ? 'Platform'
      : user?.organizationName || 'Independent Practice';

  const userInitials = user?.name
    ? user.name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
    : 'LL';

  const firstName = user?.name?.split(' ')[0] || 'Counsel';

  const hasDarkHero = pathname === '/dashboard' || pathname === '/org';
  const isLightHeader = scrolled || !hasDarkHero;

  return (
    <header
      ref={headerRef}
      className={`${styles.headerShell} ${isLightHeader ? styles.headerScrolled : ''}`}
    >
      <div className={styles.pill}>
        {/* ── Zone 1: Brand & Practice Context ── */}
        <div className={styles.brandGroup}>
          <Link to={homePath(user)} className={styles.brand}>
            <svg
              width="22"
              height="26"
              viewBox="0 0 30 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="15" cy="15" r="14" stroke="currentColor" strokeWidth="2.3" />
              <circle cx="15" cy="15" r="8" stroke="currentColor" strokeWidth="1.8" />
              <line x1="15" y1="1" x2="15" y2="29" stroke="currentColor" strokeWidth="1.8" />
              <line x1="1" y1="15" x2="29" y2="15" stroke="currentColor" strokeWidth="1.8" />
              <line x1="15" y1="29" x2="15" y2="36" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <span className={styles.brandName}>Legalens</span>
          </Link>

          <span className={styles.brandDivider} aria-hidden="true" />
          <span className={styles.practicePill} title={workspaceLabel}>
            {workspaceLabel}
          </span>
        </div>

        {/* ── Zone 2: Core Role Navigation ── */}
        <nav className={styles.nav} aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
                }
              >
                <Icon size={15} className={styles.navIcon} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* ── Zone 3: Search, Notifications & Luminous Account Pill ── */}
        <div className={styles.actions}>
          {/* Theme Switcher */}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={cycleTheme}
            title={`Theme: ${theme === 'blue' ? 'Blue' : theme === 'purple' ? 'Purple' : 'Green'} (click to switch)`}
            aria-label="Switch website theme"
            style={{ width: 'auto', padding: '0 10px', gap: 6, fontSize: 12, fontWeight: 600 }}
          >
            <Palette size={15} />
            <span>{theme === 'blue' ? 'Blue' : theme === 'purple' ? 'Purple' : 'Green'}</span>
          </button>

          {/* Expandable Search */}
          <div className={`${styles.searchBox} ${searchOpen ? styles.searchBoxOpen : ''}`}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? 'Close search' : 'Search cases, files, or reports'}
              title="Search"
            >
              <Search size={16} />
            </button>
            {searchOpen && (
              <>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.searchInput}
                  placeholder="Search"
                  aria-label="Global search"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Notifications Bell + Popover */}
          <div className={styles.popoverAnchor}>
            <button
              type="button"
              className={`${styles.iconBtn} ${popover === 'notifications' ? styles.iconBtnActive : ''}`}
              title="Notifications"
              aria-label={unread ? `${unread} unread notifications` : 'Notifications'}
              aria-expanded={popover === 'notifications'}
              onClick={() =>
                setPopover((prev) => (prev === 'notifications' ? 'none' : 'notifications'))
              }
            >
              <Bell size={16} />
              {unread > 0 && (
                <span className={styles.badgeCount}>{unread > 9 ? '9+' : unread}</span>
              )}
            </button>

            {popover === 'notifications' && (
              <div className={styles.noticePanel} role="region" aria-label="Notifications">
                <div className={styles.noticeHead}>
                  <div>
                    <div className={styles.noticeTitle}>Notifications</div>
                    <div className={styles.noticeMeta}>
                      {unread ? `${unread} unread` : 'All caught up'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.markAll}
                    disabled={unread === 0 || markAllRead.isPending}
                    onClick={() => markAllRead.mutate()}
                  >
                    Mark all read
                  </button>
                </div>
                <div className={styles.noticeList}>
                  {items.length === 0 && <p className={styles.noticeEmpty}>No notifications.</p>}
                  {items.map((item) => (
                    <button
                      key={item.notificationId}
                      type="button"
                      className={item.read ? styles.noticeItemRead : styles.noticeItem}
                      onClick={() => {
                        if (!item.read) markRead.mutate(item.notificationId);
                        if (item.caseId && user?.role !== 'super_admin') {
                          navigate(`/cases/${item.caseId}`);
                        }
                        setPopover('none');
                      }}
                    >
                      <span className={styles.noticeRow}>
                        <span
                          className={item.read ? styles.readDot : styles.unreadDot}
                          aria-hidden="true"
                        />
                        <span className={styles.noticeItemTitle}>{item.title}</span>
                        <span className={styles.readLabel}>{item.read ? 'Read' : 'Unread'}</span>
                      </span>
                      <span className={styles.noticeMessage}>{item.message}</span>
                      <span className={styles.noticeTime}>
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right End-Cap White Pill: Account Menu (Avatar + Name + Dropdown w/ Sign Out) */}
          <div className={styles.popoverAnchor}>
            <button
              type="button"
              className={styles.accountPill}
              aria-expanded={popover === 'account'}
              aria-haspopup="menu"
              onClick={() => setPopover((prev) => (prev === 'account' ? 'none' : 'account'))}
            >
              <span className={styles.userAvatar}>{userInitials}</span>
              <span className={styles.userTitle}>{firstName}</span>
              <ChevronDown
                size={14}
                className={`${styles.chevron} ${popover === 'account' ? styles.chevronOpen : ''}`}
                aria-hidden="true"
              />
            </button>

            {popover === 'account' && (
              <div className={styles.accountPanel} role="menu">
                <div className={styles.accountHeader}>
                  <div className={styles.accountAvatarLg}>{userInitials}</div>
                  <div className={styles.accountDetails}>
                    <span className={styles.accountName}>{user?.name || 'Lawyer'}</span>
                    {user?.email && <span className={styles.accountEmail}>{user.email}</span>}
                  </div>
                </div>

                <div className={styles.accountMeta}>
                  <div className={styles.accountMetaRow}>
                    <span className={styles.metaKey}>Role</span>
                    <span className={styles.metaBadge}>{roleLabel}</span>
                  </div>
                  <div className={styles.accountMetaRow}>
                    <span className={styles.metaKey}>Practice</span>
                    <span className={styles.metaVal} title={workspaceLabel}>
                      {workspaceLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  className={styles.signOutBtn}
                  onClick={() => {
                    setPopover('none');
                    logout.mutate();
                  }}
                  disabled={logout.isPending}
                >
                  <LogOut size={15} />
                  <span>{logout.isPending ? 'Signing out...' : 'Sign out'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
