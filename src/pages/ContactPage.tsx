import { useState } from 'react';
import { CheckCircle2, Clock, Globe, Mail, MessageCircle, Send } from 'lucide-react';
import { formatSupabaseError, supabase } from '../lib/supabase';

interface ContactPageProps {
  userId: string;
  userEmail: string;
}

export default function ContactPage({ userId, userEmail }: ContactPageProps) {
  const [form, setForm] = useState({
    name: '',
    email: userEmail || '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || form.message.trim().length < 10) {
      setErrorMsg('Please complete all required fields (message at least 10 characters).');
      return;
    }

    setErrorMsg('');
    setSending(true);
    try {
      const { error } = await supabase
        .from('contact_messages')
        .insert({
          user_id: userId,
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        })
        .select('id')
        .single();

      if (error) {
        setErrorMsg(formatSupabaseError('Failed to save contact message', error));
        return;
      }

      setSent(true);
    } catch (err) {
      setErrorMsg(formatSupabaseError('Contact request failed', err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 p-6 text-center sm:p-10">
        <p className="text-sm font-medium text-blue-700">Contact Us</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          We’d love to hear from you
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
          Questions about a career path, free resources, or payment screenshot verification? Send us
          a message and our team will reply promptly.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:col-span-5">
          <h2 className="font-display text-lg font-bold text-slate-900">Get in touch</h2>
          <p className="mt-1 text-sm text-slate-600">Reach us directly or through the form.</p>

          <div className="mt-5 divide-y divide-slate-100">
            <div className="flex items-start gap-3.5 py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Email</h3>
                <a
                  href="mailto:m66096986@gmail.com"
                  className="text-sm text-blue-700 hover:underline"
                >
                  m66096986@gmail.com
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Mentor Desk</h3>
                <p className="text-sm text-slate-600">Mon–Fri, 9am–6pm</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Response Time</h3>
                <p className="text-sm text-slate-600">Within one business day</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Location</h3>
                <p className="text-sm text-slate-600">Remote-first — serving learners worldwide</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:col-span-7">
          {sent ? (
            <div className="py-10 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-blue-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900">Message sent</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Thanks, {form.name.split(' ')[0] || 'friend'} — we will reply to {form.email}{' '}
                within one business day.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setForm({ name: '', email: userEmail || '', subject: '', message: '' });
                }}
                className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Send a message</h2>
                <p className="mt-1 text-sm text-slate-600">Fields marked with * are required.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Name *
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Email *
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Subject
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Question about premium roadmaps or verification"
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Message *
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="How can we help?"
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              {errorMsg && <p className="text-sm font-medium text-rose-600">{errorMsg}</p>}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
