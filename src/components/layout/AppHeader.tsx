import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { notificationsApi } from '../../api/notifications.api';
import styles from './AppHeader.module.css';

export const AppHeader = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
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
  const items = [...(notifications.data ?? [])].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const unread = items.filter((item) => !item.read).length;

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'LL';

  return (
    <header className={styles.header}>
      {/* Search Bar */}
      <div className={styles.searchWrapper}>
        <Search size={16} color="var(--text-secondary)" />
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search cases, files, or reports..."
          aria-label="Global search"
        />
      </div>

      {/* Right Actions */}
      <div className={styles.actions}>
        <div className={styles.noticeWrap}>
          <button
            type="button"
            className={styles.iconBtn}
            title="Notifications"
            aria-label={unread ? `${unread} unread notifications` : 'Notifications'}
            onClick={() => setOpen((value) => !value)}
          >
            <Bell size={18} />
            {unread > 0 && <span className={styles.badgeCount}>{unread > 9 ? '9+' : unread}</span>}
          </button>
          {open && (
            <div className={styles.noticePanel}>
              <div className={styles.noticeHead}>
                <div>
                  <div className={styles.noticeTitle}>Notifications</div>
                  <div className={styles.noticeMeta}>{unread ? `${unread} unread` : 'All caught up'}</div>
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
                      if (item.caseId && user?.role !== 'super_admin') navigate(`/cases/${item.caseId}`);
                      setOpen(false);
                    }}
                  >
                    <span className={styles.noticeRow}>
                      <span className={item.read ? styles.readDot : styles.unreadDot} aria-hidden="true" />
                      <span className={styles.noticeItemTitle}>{item.title}</span>
                      <span className={styles.readLabel}>{item.read ? 'Read' : 'Unread'}</span>
                    </span>
                    <span className={styles.noticeMessage}>{item.message}</span>
                    <span className={styles.noticeTime}>{new Date(item.createdAt).toLocaleString()}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={styles.divider} />

        <div className={styles.userBadge}>
          <div className={styles.userAvatar}>{userInitials}</div>
          <span className={styles.userTitle}>{user?.name?.split(' ')[0] || 'Counsel'}</span>
        </div>
      </div>
    </header>
  );
};
