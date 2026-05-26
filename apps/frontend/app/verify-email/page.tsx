'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LayoutGrid } from 'lucide-react';
import { auth } from '../../lib/api';

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email…');

  useEffect(() => {
    if (!token) {
      setState('error');
      setMessage('Missing token. Use the link from your email.');
      return;
    }
    auth
      .verifyEmail(token)
      .then(() => {
        setState('ok');
        setMessage('Your email is verified. You can close this tab or sign in.');
      })
      .catch((err) => {
        setState('error');
        setMessage(err?.message ?? 'Verification failed.');
      });
  }, [token]);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-6 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-white">
            <LayoutGrid className="h-3.5 w-3.5" />
          </span>
          Ticket Board
        </Link>
        <h1 className="mt-6 text-2xl font-bold">Email verification</h1>
        <div
          className={
            'mt-4 rounded-md p-3 text-sm ' +
            (state === 'ok'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
              : state === 'error'
              ? 'bg-rose-50 text-rose-700'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300')
          }
        >
          {message}
        </div>
        <Link href="/login" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">
          Go to sign in
        </Link>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}
