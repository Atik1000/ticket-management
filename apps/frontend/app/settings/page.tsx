'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../../components/layout/app-shell';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Input, Label, Textarea } from '../../components/ui/input';
import { useMe } from '../../lib/hooks/queries';
import { users } from '../../lib/api';

export default function SettingsPage() {
  return (
    <AppShell>
      <Settings />
    </AppShell>
  );
}

function Settings() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [form, setForm] = useState({ username: '', displayName: '', avatarUrl: '', bio: '', timezone: '' });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; message: string } | null>(null);

  useEffect(() => {
    if (!me) return;
    setForm({
      username: me.username ?? '',
      displayName: me.profile?.displayName ?? '',
      avatarUrl: me.profile?.avatarUrl ?? '',
      bio: me.profile?.bio ?? '',
      timezone: me.profile?.timezone ?? '',
    });
  }, [me]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const payload: any = {};
      if (form.username && form.username !== me?.username) payload.username = form.username;
      if (form.displayName !== (me?.profile?.displayName ?? '')) payload.displayName = form.displayName;
      if (form.avatarUrl !== (me?.profile?.avatarUrl ?? '')) payload.avatarUrl = form.avatarUrl || undefined;
      if (form.bio !== (me?.profile?.bio ?? '')) payload.bio = form.bio;
      if (form.timezone !== (me?.profile?.timezone ?? '')) payload.timezone = form.timezone;
      await users.updateMe(payload);
      await qc.invalidateQueries({ queryKey: ['me'] });
      setStatus({ kind: 'ok', message: 'Profile saved.' });
    } catch (e: any) {
      setStatus({ kind: 'err', message: e.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">Update your profile and how teammates see you.</p>

      <form onSubmit={save} className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          <Avatar
            name={form.displayName || form.username || me?.email}
            src={form.avatarUrl}
            size="lg"
          />
          <div className="flex-1">
            <Label htmlFor="avatar">Avatar URL</Label>
            <Input
              id="avatar"
              value={form.avatarUrl}
              onChange={(e) => setForm((f) => ({ ...f, avatarUrl: e.target.value }))}
              placeholder="https://…"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.username}
              onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
              placeholder="alice"
            />
          </div>
          <div>
            <Label htmlFor="display">Display name</Label>
            <Input
              id="display"
              value={form.displayName}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              placeholder="Alice Johnson"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Optional"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="tz">Timezone</Label>
            <Input
              id="tz"
              value={form.timezone}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
              placeholder="UTC"
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={me?.email ?? ''} disabled />
          </div>
        </div>

        {status && (
          <div
            className={
              status.kind === 'ok'
                ? 'rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300'
            }
          >
            {status.message}
          </div>
        )}

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>Save changes</Button>
        </div>
      </form>
    </div>
  );
}
