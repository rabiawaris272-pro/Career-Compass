import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileImage,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from 'lucide-react';
import { formatSupabaseError, supabase } from '../lib/supabase';
import { CareerField, PaymentStatus, PaymentSubmission, UserProfile } from '../types';

interface PaymentPageProps {
  userId: string;
  userEmail: string;
  profile: UserProfile;
  careers: CareerField[];
  submissions: PaymentSubmission[];
  onRefreshPayments: () => Promise<void>;
  onUpdateStatus?: (id: string, status: PaymentStatus) => Promise<string | null>;
}

const PAYMENT_METHODS: PaymentSubmission['paymentMethod'][] = [
  'Bank Transfer',
  'JazzCash / EasyPaisa',
  'UPI / Wallet',
  'Card Transfer',
];

const PAYMENT_ACCOUNTS = [
  {
    method: 'Bank Transfer' as const,
    title: 'Meezan Bank / IBAN Transfer',
    accountName: 'Career Compass Education',
    accountNumber: 'PK36 MEZN 0002 8101 0458 9210',
    amount: '$49 USD / PKR 13,500',
  },
  {
    method: 'JazzCash / EasyPaisa' as const,
    title: 'Mobile Wallet (JazzCash / EasyPaisa)',
    accountName: 'Career Compass',
    accountNumber: '0300-4829104',
    amount: 'PKR 13,500',
  },
  {
    method: 'UPI / Wallet' as const,
    title: 'UPI / Instant Digital Transfer',
    accountName: 'Career Compass Edu',
    accountNumber: 'careercompass@okaxis',
    amount: '$49 USD / INR 4,100',
  },
];

function StatusLabel({ status }: { status: PaymentStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
        <XCircle className="h-3.5 w-3.5" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800">
      <Clock className="h-3.5 w-3.5" />
      Pending Review
    </span>
  );
}

export default function PaymentPage({
  userId,
  userEmail,
  profile,
  careers,
  submissions,
  onRefreshPayments,
  onUpdateStatus,
}: PaymentPageProps) {
  const premiumCareers = careers.filter((c) => c.isPremium);
  const trackNames = [
    ...(premiumCareers.length > 0 ? premiumCareers.map((c) => c.name) : careers.map((c) => c.name)),
    'All-Access Career Pass',
  ];

  const [fullName, setFullName] = useState(profile.fullName || '');
  const [email, setEmail] = useState(userEmail || '');
  const [careerTrack, setCareerTrack] = useState(trackNames[0] || 'All-Access Career Pass');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentSubmission['paymentMethod']>('Bank Transfer');
  const [transactionId, setTransactionId] = useState('');
  const [amountPaid, setAmountPaid] = useState('$49 / PKR 13,500');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<{
    track: string;
    txId: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile.fullName && !fullName) setFullName(profile.fullName);
  }, [profile.fullName, fullName]);

  useEffect(() => {
    if (trackNames.length > 0 && !trackNames.includes(careerTrack)) {
      setCareerTrack(trackNames[0]);
    }
  }, [trackNames, careerTrack]);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(label);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  const processFile = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WEBP image of your payment receipt.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Screenshot file must be smaller than 5 MB.');
      return;
    }

    setErrorMsg('');
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedRef(null);

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!transactionId.trim()) {
      setErrorMsg('Please enter the transaction or reference ID shown on your receipt.');
      return;
    }
    if (!selectedFile) {
      setErrorMsg('Please upload your payment transaction screenshot before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${userId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-screenshots')
        .upload(storagePath, selectedFile, {
          contentType: selectedFile.type,
          upsert: false,
        });

      if (uploadError) {
        setErrorMsg(formatSupabaseError('Screenshot upload failed', uploadError));
        return;
      }

      const { error: insertError } = await supabase
        .from('payment_requests')
        .insert({
          user_id: userId,
          full_name: fullName.trim(),
          email: email.trim(),
          career_track: careerTrack,
          payment_method: paymentMethod,
          transaction_id: transactionId.trim(),
          amount_paid: amountPaid.trim() || '$49',
          notes: notes.trim(),
          screenshot_path: storagePath,
          screenshot_name: selectedFile.name,
          status: 'pending',
        })
        .select('id')
        .single();

      if (insertError) {
        setErrorMsg(formatSupabaseError('Could not save payment request', insertError));
        return;
      }

      setSubmittedRef({ track: careerTrack, txId: transactionId.trim() });
      setTransactionId('');
      setNotes('');
      setSelectedFile(null);
      setPreviewDataUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onRefreshPayments();
    } catch (err) {
      setErrorMsg(formatSupabaseError('Payment submission failed', err));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTrackCareer = careers.find((c) => c.name === careerTrack);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      {/* Header */}
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 p-6 sm:p-10">
        <p className="text-sm font-medium text-blue-700">
          Premium Roadmap Verification · Supabase Storage &amp; Admin Review
        </p>
        <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Payment &amp; Transaction Screenshot Upload
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Transfer the one-time roadmap fee using any account below, then upload a clear
          screenshot of your transaction receipt to verify and activate your Premium Roadmap.
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Account Details & Selected Plan Benefits */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              01. Transfer Payment Details
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Send your one-time payment to one of the official accounts below, then capture a
              screenshot showing the Transaction ID and timestamp.
            </p>

            <div className="mt-5 space-y-3">
              {PAYMENT_ACCOUNTS.map((acc) => (
                <div
                  key={acc.method}
                  className="rounded-xl border border-blue-100 bg-blue-50/40 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-blue-700">{acc.method}</p>
                      <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900">
                        {acc.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {acc.amount}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-600">Account Title: {acc.accountName}</p>

                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-white px-3 py-2">
                    <code className="truncate font-mono text-xs font-semibold text-slate-800">
                      {acc.accountNumber}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.method, acc.accountNumber)}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      {copiedId === acc.method ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {selectedTrackCareer
                ? `${selectedTrackCareer.name} Includes`
                : 'All-Access Career Pass Includes'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {selectedTrackCareer
                ? selectedTrackCareer.description
                : 'Access mentor reviews and interview prep across every Career Compass track.'}
            </p>

            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {[
                'Mentor-reviewed portfolio projects tailored to your chosen career field',
                'Live feedback sessions and structured resume / LinkedIn optimization',
                'Mock interviews aligned with junior and mid-level hiring loops',
                'Lifetime access to updated roadmaps and curated resource libraries',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                Uploaded screenshots are stored privately and visible only to you and verified admins.
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: Payment Screenshot Upload Form */}
        <div className="lg:col-span-7">
          <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900">
              02. Upload Transaction Screenshot
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Attach your payment confirmation screenshot and transaction details below.
            </p>

            {submittedRef && (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                  <div className="text-sm">
                    <p className="font-semibold text-blue-950">
                      Payment screenshot uploaded &amp; submitted
                    </p>
                    <p className="mt-1 text-blue-800">
                      We received your screenshot for <strong>{submittedRef.track}</strong> (Ref:{' '}
                      <span className="font-mono">{submittedRef.txId}</span>). An admin will review
                      and approve your access shortly.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Full Name *
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Email Address *
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Premium Career Track *
                  <select
                    value={careerTrack}
                    onChange={(e) => setCareerTrack(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  >
                    {trackNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Payment Method Used *
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentSubmission['paymentMethod'])
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Transaction / Reference ID *
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. TXN-84920144"
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                  Amount Paid *
                  <input
                    type="text"
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="$49 or PKR 13,500"
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              {/* Screenshot Dropzone & Live Preview */}
              <div>
                <span className="block text-sm font-medium text-slate-700">
                  Transaction Screenshot * (PNG, JPG, WEBP — max 5 MB)
                </span>

                {!previewDataUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`mt-2 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                      isDragging
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-blue-200 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30'
                    }`}
                  >
                    <UploadCloud className="h-9 w-9 text-blue-600" />
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Drag and drop your payment screenshot here
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Make sure the transaction ID, amount, and date are clearly readable
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Choose Screenshot File
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="mt-2 overflow-hidden rounded-xl border border-blue-200 bg-slate-50">
                    <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-white px-4 py-2.5">
                      <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-700">
                        <FileImage className="h-4 w-4 shrink-0 text-blue-600" />
                        <span className="truncate">{selectedFile?.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            setPreviewDataUrl('');
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          aria-label="Remove screenshot"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex max-h-72 justify-center bg-slate-100 p-4">
                      <img
                        src={previewDataUrl}
                        alt="Uploaded payment transaction screenshot preview"
                        className="max-h-64 rounded-lg border border-slate-200 object-contain shadow-xs"
                      />
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Additional Notes (Optional)
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Account holder name or sender phone number if different from above"
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              {errorMsg && <p className="text-sm font-medium text-rose-600">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting
                  ? 'Uploading screenshot & saving…'
                  : 'Submit Payment Screenshot for Verification'}
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Submitted Verification History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {profile.role === 'admin'
                ? `All Payment Verification Requests (${submissions.length})`
                : `Your Submitted Transaction Screenshots (${submissions.length})`}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {profile.role === 'admin'
                ? 'Admin view: inspect uploaded receipts and approve or reject requests.'
                : 'Track your uploaded payment receipts and approval status.'}
            </p>
          </div>
        </div>

        {submissions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No payment screenshots uploaded yet. Once submitted above, your receipt record will
            appear here.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {submissions.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      item.screenshotSignedUrl && setPreviewModalUrl(item.screenshotSignedUrl)
                    }
                    className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-blue-100 bg-white"
                    title="Click to enlarge screenshot"
                  >
                    {item.screenshotSignedUrl ? (
                      <img
                        src={item.screenshotSignedUrl}
                        alt={`Receipt screenshot for ${item.transactionId}`}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-slate-400">
                        <FileImage className="h-6 w-6" />
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700">
                        {item.transactionId}
                      </span>
                      <StatusLabel status={item.status} />
                    </div>
                    <h3 className="mt-1 truncate font-display text-sm font-bold text-slate-900">
                      {item.careerTrack}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {item.paymentMethod} · {item.amountPaid}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {item.fullName} ({item.email}) · {item.submittedAt}
                    </p>
                  </div>
                </div>

                {profile.role === 'admin' && onUpdateStatus && item.status === 'pending' && (
                  <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      onClick={async () => {
                        const err = await onUpdateStatus(item.id, 'rejected');
                        if (err) setErrorMsg(err);
                      }}
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const err = await onUpdateStatus(item.id, 'approved');
                        if (err) setErrorMsg(err);
                      }}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Approve Payment
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {previewModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          onClick={() => setPreviewModalUrl(null)}
        >
          <div
            className="relative max-h-[85vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewModalUrl(null)}
              aria-label="Close receipt preview"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/90 text-slate-800 shadow-sm hover:bg-blue-50"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={previewModalUrl}
              alt="Enlarged payment transaction screenshot"
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
