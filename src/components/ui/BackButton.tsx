import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './BackButton.module.css';

interface BackButtonProps {
  to: string;
  label?: string;
  className?: string;
}

export const BackButton = ({ to, label = 'Back', className = '' }: BackButtonProps) => (
  <Link
    to={to}
    aria-label={label}
    className={[styles.backBtn, className].filter(Boolean).join(' ')}
  >
    <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
  </Link>
);
