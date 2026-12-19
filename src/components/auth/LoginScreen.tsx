import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { signIn, signUp } from '@/lib/auth';
import { cn } from '@/lib/utils';

type Mode = 'signin' | 'signup';

export function LoginScreen() {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email || !password) {
      setError('Enter both your email and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await signIn(email.trim(), password);
        if (error) throw error;
      } else {
        const { data, error } = await signUp(email.trim(), password);
        if (error) throw error;
        if (data.session) {
          // Confirm email off → already signed in. AuthGate handles transition.
        } else {
          setInfo('Account created. You can sign in now.');
          setMode('signin');
          setPassword('');
        }
      }
    } catch (err: any) {
      setError(err?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 grid place-items-center px-4">
      {/* Ambient background blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 size-[480px] rounded-full bg-accent-600/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 size-[520px] rounded-full bg-accent-500/10 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-[420px]"
      >
        <div className="card p-7 md:p-8">
          {/* Brand */}
          <div className="flex items-center gap-2 mb-7">
            <div className="size-9 rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 grid place-items-center shadow-glow">
              <Sparkles size={17} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">Life OS</div>
              <div className="text-[11px] text-ink-400">Personal Calendar</div>
            </div>
          </div>

          <h1 className="text-2xl md:text-[28px] font-serif tracking-tight mb-1">
            {mode === 'signin' ? 'Welcome back.' : 'Create your account.'}
          </h1>
          <p className="text-sm text-ink-300 mb-6">
            {mode === 'signin'
              ? 'Sign in to access your private life workspace.'
              : 'One account — sync across every device, forever.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="input pl-9"
                disabled={submitting}
              />
            </div>
            <div className="relative">
              <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Choose a password (6+ chars)' : 'Your password'}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="input pl-9"
                disabled={submitting}
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="text-[12px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {error}
                  </div>
                </motion.div>
              )}
              {info && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="text-[12px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                    {info}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={submitting}
              className={cn('btn-primary w-full justify-center mt-1', submitting && 'opacity-70 cursor-wait')}
            >
              {submitting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <>
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-ink-400">
            {mode === 'signin' ? (
              <>
                New here?{' '}
                <button
                  onClick={() => { setMode('signup'); setError(null); setInfo(null); }}
                  className="text-accent-300 hover:text-accent-200 underline-offset-4 hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have one?{' '}
                <button
                  onClick={() => { setMode('signin'); setError(null); setInfo(null); }}
                  className="text-accent-300 hover:text-accent-200 underline-offset-4 hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-ink-400">
          Private to you · end-to-end account-scoped · synced across devices.
        </p>
      </motion.div>
    </div>
  );
}
