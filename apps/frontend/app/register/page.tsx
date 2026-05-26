'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input, Label } from '../../components/ui/input';
import { auth, tokens } from '../../lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '', username: '', displayName: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload: any = { email: form.email, password: form.password };
      if (form.username) payload.username = form.username;
      if (form.displayName) payload.displayName = form.displayName;
      const res = await auth.register(payload);
      tokens.set(res);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-brand p-10 text-white md:flex">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
            <LayoutGrid className="h-4 w-4" />
          </span>
          Ticket Board
        </Link>
        <div>
          <p className="text-3xl font-semibold leading-snug">Free, forever — for small teams.</p>
          <p className="mt-3 max-w-md text-white/80">
            Sign up in seconds, invite teammates by username or email, and start tracking work today.
          </p>
        </div>
        <p className="text-xs text-white/70">© Ticket Board</p>
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-bold">Create account</h1>
          <p className="mt-2 text-sm text-slate-500">
            Already have one? <Link href="/login" className="font-medium text-brand">Sign in</Link>.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />
              <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="username">Username</Label>
                <Input id="username" value={form.username} onChange={(e) => set('username', e.target.value)} placeholder="optional" />
              </div>
              <div>
                <Label htmlFor="displayName">Display name</Label>
                <Input id="displayName" value={form.displayName} onChange={(e) => set('displayName', e.target.value)} placeholder="optional" />
              </div>
            </div>
            {error && <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
            <Button type="submit" loading={busy} className="w-full">Create account</Button>
          </form>
        </div>
      </section>
    </main>
  );
}
