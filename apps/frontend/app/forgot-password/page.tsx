'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input, Label } from '../../components/ui/input';
import { auth } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.forgotPassword(email);
      setSent(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-6 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-white">
            <LayoutGrid className="h-3.5 w-3.5" />
          </span>
          Ticket Board
        </Link>
        <h1 className="mt-6 text-2xl font-bold">Forgot your password?</h1>
        <p className="mt-2 text-sm text-slate-500">
          Enter the email tied to your account. If we find it, we&apos;ll send a reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            If <strong>{email}</strong> is registered, a reset link is on its way. Check your inbox
            (and the backend console in dev — no SMTP needed).
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
            <Button type="submit" loading={busy} className="w-full">Send reset link</Button>
          </form>
        )}
        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/login" className="font-medium text-brand hover:underline">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
