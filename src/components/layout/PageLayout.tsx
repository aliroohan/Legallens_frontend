import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import styles from './PageLayout.module.css';

interface PageLayoutProps {
  children?: ReactNode;
}

export const PageLayout = ({ children }: PageLayoutProps) => {
  return (
    <div className={styles.layout}>
      <AppHeader />
      <main className={styles.content}>
        {children || <Outlet />}
      </main>
    </div>
  );
};
