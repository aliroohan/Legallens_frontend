import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { InputField } from '../../components/ui/InputField';
import { Button } from '../../components/ui/Button';
import { useRegisterIndependent } from '../../hooks/auth/useRegister';
import styles from './AuthPages.module.css';

const independentSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
  barId: z.string().trim().min(3, 'Bar ID is required'),
});

type IndependentFormData = z.infer<typeof independentSchema>;

export const Register = () => {
  const [showPassword, setShowPassword] = useState(false);
  const registerIndependent = useRegisterIndependent();
  const form = useForm<IndependentFormData>({ resolver: zodResolver(independentSchema) });

  return (
    <AuthLayout activeTab="register">
      <div className={styles.container}>
        <h2 className={styles.title}>Create account</h2>

        <form
          onSubmit={form.handleSubmit((data) => registerIndependent.mutate(data))}
          className={styles.form}
          noValidate
        >
          <InputField
            id="ind-name"
            label="Name"
            placeholder="Adv. Sarah Jenkins"
            autoComplete="name"
            error={form.formState.errors.name?.message}
            {...form.register('name')}
          />
          <InputField
            id="ind-email"
            label="Email"
            type="email"
            placeholder="sarah@law.com"
            autoComplete="email"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <InputField
            id="ind-barId"
            label="Bar ID"
            placeholder="BC-12345/2020"
            error={form.formState.errors.barId?.message}
            {...form.register('barId')}
          />
          <InputField
            id="ind-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            error={form.formState.errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0,
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
            {...form.register('password')}
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={registerIndependent.isPending}
          >
            Create Account
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
};
