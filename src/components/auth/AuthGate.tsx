import { useEffect, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Session } from '@supabase/supabase-js';
import { supabaseEnabled } from '@/lib/supabase';
import { getCurrentSession, onAuthStateChange } from '@/lib/auth';
import { setCurrentUser } from '@/lib/storage';
import { LoginScreen } from './LoginScreen';

/**
 * Gates the app behind a Supabase auth session. If Supabase isn't configured
 * (env vars missing) we skip auth entirely — the app falls back to local-only
 * mode so it stays usable without any setup.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabaseEnabled) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    getCurrentSession().then((s) => {
      if (cancelled) return;
      setSession(s);
      setCurrentUser(s?.user?.id ?? null);
      setLoading(false);
    });

    const unsub = onAuthStateChange((s) => {
      setSession(s);
      setCurrentUser(s?.user?.id ?? null);
    });

    return () => { cancelled = true; unsub(); };
  }, []);

  if (loading) {
    return (
      <div className="fixed inset-0 grid place-items-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-2 text-ink-300 text-sm"
        >
          <Loader2 size={14} className="animate-spin" />
          Loading…
        </motion.div>
      </div>
    );
  }

  // Local-only mode (no Supabase configured) — render the app directly.
  if (!supabaseEnabled) return <>{children}</>;

  if (!session) return <LoginScreen />;

  return <>{children}</>;
}
