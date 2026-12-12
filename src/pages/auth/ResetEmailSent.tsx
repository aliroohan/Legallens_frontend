import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import styles from './AuthPages.module.css';

export const ResetEmailSent = () => {
  return (
    <AuthLayout>
      <div className={styles.stateCard}>
        <div className={`${styles.iconCircle} ${styles.iconSuccess}`}>
          <MailCheck size={32} />
        </div>

        <div className={styles.header}>
          <h2 className={styles.title}>
            Check Your Inbox
          </h2>
          <p className={styles.subtitle}>
            The reset link expires in one hour.
          </p>
        </div>

        <div className={styles.infoBox} style={{ width: '100%', textAlign: 'left' }}>
          <span>
            Check spam if it doesn’t arrive.
          </span>
        </div>

        <Link to="/auth/signin" style={{ width: '100%', textDecoration: 'none' }}>
          <Button variant="primary" size="lg" fullWidth>
            Sign in
          </Button>
        </Link>
      </div>
    </AuthLayout>
  );
};
