import { useCallback, useEffect, useState } from 'react';
import { Inbox as InboxIcon, Loader2, Mail, MailOpen, RefreshCw, Reply, Trash2 } from 'lucide-react';
import { api, type InboxMessage } from './api';

type Notify = (message: string, kind?: 'ok' | 'error') => void;

const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Messages that visitors sent through the contact form on the website. */
export function Inbox({ notify, onUnread }: { notify: Notify; onUnread: (n: number) => void }) {
  const [items, setItems] = useState<InboxMessage[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const list = await api.messages();
      setItems(list);
      onUnread(list.filter((m) => !m.read).length);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat pesan.', 'error');
    } finally {
      setBusy(false);
    }
  }, [notify, onUnread]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (next: InboxMessage[]) => {
    setItems(next);
    onUnread(next.filter((m) => !m.read).length);
  };

  const toggleRead = async (m: InboxMessage) => {
    try {
      await api.markMessage(m.id, !m.read);
      update(items!.map((x) => (x.id === m.id ? { ...x, read: !m.read } : x)));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const remove = async (m: InboxMessage) => {
    if (!confirm(`Hapus pesan dari ${m.name}? Pesan yang dihapus tidak bisa dikembalikan.`)) return;
    try {
      await api.deleteMessage(m.id);
      update(items!.filter((x) => x.id !== m.id));
      notify('Pesan dihapus.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    }
  };

  if (!items)
    return (
      <div className="flex items-center gap-2 text-sm text-[#52527A]">
        <Loader2 className="h-4 w-4 animate-spin" /> Memuat pesan…
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#52527A]">
          {items.length} pesan · {items.filter((m) => !m.read).length} belum dibaca
        </p>
        <button
          type="button"
          onClick={load}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#52527A] shadow-sm transition hover:bg-[#F0ECFC] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} /> Muat ulang
        </button>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-[#D9D1F7] bg-white/60 px-6 py-14 text-center text-sm text-[#52527A]">
          <InboxIcon className="h-8 w-8 text-[#B9AEEA]" />
          Belum ada pesan. Pesan dari form "Kirim pesan" di website akan muncul di sini.
        </div>
      ) : (
        items.map((m) => (
          <article
            key={m.id}
            className={`rounded-[20px] border bg-white p-5 shadow-sm transition ${
              m.read ? 'border-[#EAE4FC]' : 'border-[#3B7BF5]/40 ring-4 ring-[#3B7BF5]/5'
            }`}
          >
            <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-bold text-[#1B1B3A]">
                  {!m.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#3B7BF5]" aria-label="Belum dibaca" />}
                  {m.name}
                </p>
                <a href={`mailto:${m.email}`} className="break-all text-sm text-[#3B7BF5] hover:underline">
                  {m.email}
                </a>
              </div>
              <time className="text-xs text-[#52527A]">{fmt.format(new Date(m.createdAt))}</time>
            </header>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#33335A]">{m.message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`mailto:${m.email}?subject=${encodeURIComponent('Re: pesan dari portfolio')}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B7BF5] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#2F6AE0]"
              >
                <Reply className="h-4 w-4" /> Balas via email
              </a>
              <button
                type="button"
                onClick={() => toggleRead(m)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF3FF] px-3 py-2 text-sm font-semibold text-[#2B46A3] transition hover:bg-[#DDE7FF]"
              >
                {m.read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
                {m.read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
              </button>
              <button
                type="button"
                onClick={() => remove(m)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#C0396B] transition hover:bg-[#FFE5F1]"
              >
                <Trash2 className="h-4 w-4" /> Hapus
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
