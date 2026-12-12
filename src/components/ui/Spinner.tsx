import { Search } from 'lucide-react';
import styles from './Spinner.module.css';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

const ICON_SIZES: Record<'sm' | 'md' | 'lg', number> = {
  sm: 18,
  md: 26,
  lg: 38,
};

export const Spinner = ({ size = 'md', className = '', label = 'Loading...' }: SpinnerProps) => {
  return (
    <div
      className={[styles.spinner, styles[size], className].filter(Boolean).join(' ')}
      role="status"
      aria-label={label}
    >
      <Search
        size={ICON_SIZES[size]}
        strokeWidth={2}
        className={styles.lens}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
};

export const PageSpinner = () => (
  <div className={styles.pageSpinner}>
    <Spinner size="lg" />
  </div>
);
