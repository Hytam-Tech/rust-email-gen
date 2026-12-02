import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { useState } from 'react';

import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { GeneratedEmail } from '@/types';

interface Props {
    generatedEmails: GeneratedEmail[];
    maxEmails: number;
    domain: string;
}

export default function Dashboard({ generatedEmails, maxEmails, domain }: Props) {
    const generateForm = useForm({});
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    usePoll(15000, { only: ['generatedEmails'] });

    const isUnlimited = !maxEmails || maxEmails <= 0;
    const canGenerate = isUnlimited || generatedEmails.length < maxEmails;

    function refreshDashboard() {
        setRefreshing(true);
        router.reload({
            only: ['generatedEmails'],
            onFinish: () => setRefreshing(false),
        });
    }

    function generateEmail() {
        generateForm.post('/emails/generate', {
            preserveScroll: true,
        });
    }

    function deleteEmail(id: number) {
        if (window.confirm('Are you sure you want to deactivate this email address?')) {
            router.delete(`/emails/${id}`, {
                preserveScroll: true,
            });
        }
    }

    function copyToClipboard(email: string, id: number) {
        void navigator.clipboard.writeText(email).then(() => {
            setCopiedId(id);
            window.setTimeout(() => setCopiedId(null), 2000);
        });
    }

    function formatDate(date: string) {
        return new Date(date).toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    function timeUntilExpiry(expiresAt: string | null) {
        if (!expiresAt) return 'Permanent';
        const diff = new Date(expiresAt).getTime() - Date.now();
        if (diff <= 0) return 'Expired';
        const minutes = Math.floor(diff / 60000);
        if (minutes < 60) return `${minutes}m left`;
        const hours = Math.floor(minutes / 60);
        return `${hours}h ${minutes % 60}m left`;
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold leading-tight text-slate-800">📧 Email Generator</h2>
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-500">
                            {isUnlimited
                                ? `${generatedEmails.length} active emails (Unlimited)`
                                : `${generatedEmails.length} / ${maxEmails} active emails`}
                        </span>
                        <button
                            type="button"
                            onClick={refreshDashboard}
                            disabled={refreshing}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="py-6">
                <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="text-lg font-medium text-slate-900">Generate New Email</h3>
                                <p className="mt-1 text-sm text-slate-500">Get a temporary email address @{domain}</p>
                            </div>
                            <button
                                type="button"
                                onClick={generateEmail}
                                disabled={!canGenerate || generateForm.processing}
                                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {generateForm.processing ? 'Generating...' : '⚡ Generate Email'}
                            </button>
                        </div>
                        {!canGenerate && !isUnlimited && (
                            <p className="mt-2 text-sm text-red-600">
                                You have reached the maximum of {maxEmails} active emails.
                            </p>
                        )}
                    </div>

                    {generatedEmails.length > 0 ? (
                        <div className="space-y-3">
                            <h3 className="px-1 text-lg font-medium text-slate-900">Your Active Emails</h3>
                            {generatedEmails.map((email) => {
                                const expiryText = timeUntilExpiry(email.expires_at);
                                const unread = email.unread_count ?? 0;
                                const total = email.received_emails_count ?? 0;

                                return (
                                    <div
                                        key={email.id}
                                        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:shadow-md"
                                    >
                                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-3">
                                                    <span className="truncate font-mono text-lg font-semibold text-indigo-600">
                                                        {email.email_address}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => copyToClipboard(email.email_address, email.id)}
                                                        className="shrink-0 text-xs font-medium text-slate-500 transition hover:text-indigo-600"
                                                    >
                                                        {copiedId === email.id ? (
                                                            <span className="text-emerald-600">✓ Copied!</span>
                                                        ) : (
                                                            'Copy'
                                                        )}
                                                    </button>
                                                </div>

                                                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                                                    <span>📅 {formatDate(email.created_at)}</span>
                                                    {!email.expires_at ? (
                                                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                            ♾️ Permanent
                                                        </span>
                                                    ) : (
                                                        <span
                                                            className={
                                                                expiryText === 'Expired'
                                                                    ? 'text-red-500'
                                                                    : 'text-orange-500'
                                                            }
                                                        >
                                                            ⏱ {expiryText}
                                                        </span>
                                                    )}
                                                    {unread > 0 && (
                                                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                                                            {unread} unread
                                                        </span>
                                                    )}
                                                    <span className="text-slate-400">{total} email(s)</span>
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2">
                                                <Link
                                                    href={`/inbox/${email.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-50"
                                                >
                                                    <span>📬 Inbox</span>
                                                    {unread > 0 && (
                                                        <span className="inline-flex items-center justify-center rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                                                            {unread}
                                                        </span>
                                                    )}
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteEmail(email.id)}
                                                    className="inline-flex items-center rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
                                                    title="Deactivate this email"
                                                >
                                                    🗑
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-slate-200/80 bg-white p-12 text-center shadow-2xs">
                            <div className="mb-4 text-6xl">📭</div>
                            <h3 className="text-lg font-medium text-slate-900">No active emails yet</h3>
                            <p className="mt-2 text-slate-500">
                                Click &quot;Generate Email&quot; to get a temporary email address.
                            </p>
                        </div>
                    )}

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-6">
                        <h3 className="mb-3 text-base font-semibold text-blue-900">💡 How it works</h3>
                        <ol className="list-inside list-decimal space-y-2 text-sm text-blue-800">
                            <li>
                                Click <strong>&quot;Generate Email&quot;</strong> to get a random temporary email
                                address
                            </li>
                            <li>
                                <strong>Copy</strong> the email address and use it for sign-ups, verifications, etc.
                            </li>
                            <li>
                                Open the <strong>Inbox</strong> to receive and read incoming emails
                            </li>
                            <li>Emails auto-expire after the set duration (if configured)</li>
                        </ol>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
