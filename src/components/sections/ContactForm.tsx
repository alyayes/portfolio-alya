import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, Send } from 'lucide-react';
import { useT } from '../../context/preferences';
import { playSoftPop } from '../../utils/sound';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const inputCls =
  'w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--ink)] outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:bg-[var(--card)] focus:ring-4 focus:ring-[var(--accent)]/15';

/** Visitors write a message here; it lands in the CMS inbox (Admin → Pesan masuk). */
export function ContactForm({ soundEnabled }: { soundEnabled: boolean }) {
  const t = useT().contact;
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.error === 'invalid-email' ? t.errorEmail : body.error === 'too-many' ? t.errorTooMany : t.errorGeneric,
        );
      }
      playSoftPop(soundEnabled, 1.15);
      setStatus('sent');
      setForm({ name: '', email: '', message: '', website: '' });
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : t.errorGeneric);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--card)] p-6 text-left shadow-[var(--shadow-soft-window)] sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[var(--tone-peri-soft)] blur-3xl"
      />
      <AnimatePresence mode="wait" initial={false}>
        {status === 'sent' ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="relative flex flex-col items-center py-8 text-center"
            role="status"
          >
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tone-mint-soft)] text-[var(--tone-mint-strong)]">
              <Check className="h-7 w-7" />
            </span>
            <p className="font-display text-2xl italic text-[var(--ink)]">{t.sentTitle}</p>
            <p className="mt-2 max-w-[36ch] text-[var(--ink-muted)]">{t.sentBody}</p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-6 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--surface-soft)]"
            >
              {t.sendAnother}
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="relative space-y-4"
          >
            <div>
              <h3 className="font-display text-2xl italic text-[var(--ink)]">{t.formTitle}</h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">{t.formHint}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                  {t.name}
                </span>
                <input
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={form.name}
                  onChange={set('name')}
                  placeholder={t.namePlaceholder}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                  {t.email}
                </span>
                <input
                  required
                  type="email"
                  maxLength={200}
                  autoComplete="email"
                  value={form.email}
                  onChange={set('email')}
                  placeholder={t.emailPlaceholder}
                  className={inputCls}
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                {t.message}
              </span>
              <textarea
                required
                minLength={2}
                maxLength={5000}
                rows={4}
                value={form.message}
                onChange={set('message')}
                placeholder={t.messagePlaceholder}
                className={`${inputCls} resize-y`}
              />
            </label>
            {/* honeypot: hidden from people, bots tend to fill it */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={form.website}
              onChange={set('website')}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            {status === 'error' && (
              <p
                role="alert"
                className="rounded-xl bg-[var(--tone-pink-soft)] px-4 py-2.5 text-sm text-[var(--tone-pink-strong)]"
              >
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={status === 'sending'}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full btn-glass px-6 py-3.5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-70 sm:w-auto"
            >
              {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {status === 'sending' ? t.sending : t.send}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
