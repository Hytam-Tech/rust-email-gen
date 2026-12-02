import { Head, Link, router, usePoll } from '@inertiajs/react';
import { useState } from 'react';

import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { GeneratedEmail, Paginator, ReceivedEmail } from '@/types';

interface Props {
    generatedEmail: GeneratedEmail;
    receivedEmails: Paginator<ReceivedEmail>;
}

export default function Inbox({ generatedEmail, receivedEmails }: Props) {
    const [loading, setLoading] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState(false);
    const emails = receivedEmails.data ?? [];

    usePoll(10000, { only: ['receivedEmails'] });

    function copyToClipboard() {
        void navigator.clipboard.writeText(generatedEmail.email_address).then(() => {
            setCopiedEmail(true);
            window.setTimeout(() => setCopiedEmail(false), 2000);
        });
    }

    function checkNewEmails() {
        setLoading(true);
        router.reload({
            only: ['receivedEmails'],
            onFinish: () => setLoading(false),
        });
    }

    function deleteEmail(receivedEmailId: number) {
        if (window.confirm('Delete this email?')) {
            router.delete(`/inbox/${generatedEmail.id}/${receivedEmailId}`, {
                preserveScroll: true,
            });
        }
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

    function timeSince(date: string) {
        const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
        if (seconds < 60) return 'just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <Link href="/dashboard" className="text-slate-400 transition hover:text-slate-600">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="size-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                                />
                            </svg>
                        </Link>
                        <h2 className="text-xl font-semibold leading-tight text-slate-800">📬 Inbox</h2>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5">
                            <span className="font-mono text-sm text-indigo-600">{generatedEmail.email_address}</span>
                            <button
                                type="button"
                                onClick={copyToClipboard}
                                className="text-xs text-slate-500 hover:text-indigo-600"
                            >
                                {copiedEmail ? <span className="text-emerald-600">✓</span> : 'Copy'}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={checkNewEmails}
                            disabled={loading}
                            className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {loading ? 'Refreshing...' : 'Refresh'}
                        </button>
                    </div>
                </div>
            }
        >
            <Head title={`Inbox - ${generatedEmail.email_address}`} />

            <div className="py-6">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-4 flex items-center justify-between px-1">
                        <span className="text-sm text-slate-500">{emails.length} email(s)</span>
                        <div className="flex items-center gap-1.5">
                            <span className="relative flex size-2">
                                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                            </span>
                            <span className="text-xs text-slate-400">Auto-refresh every 10s</span>
                        </div>
                    </div>

                    {emails.length > 0 ? (
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white shadow-2xs">
                            {emails.map((email) => (
                                <div
                                    key={email.id}
                                    className={`flex items-start justify-between gap-4 p-4 transition hover:bg-slate-50 ${
                                        !email.is_read ? 'bg-indigo-50/30' : ''
                                    }`}
                                >
                                    <Link href={`/inbox/${generatedEmail.id}/${email.id}`} className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            {!email.is_read && (
                                                <span className="inline-block size-2 shrink-0 rounded-full bg-indigo-500" />
                                            )}
                                            <span
                                                className={`text-sm text-slate-900 ${
                                                    !email.is_read ? 'font-bold' : 'font-medium'
                                                }`}
                                            >
                                                {email.from_name || email.from_address}
                                            </span>
                                            <span className="text-xs text-slate-400">
                                                {timeSince(email.received_at)}
                                            </span>
                                        </div>
                                        <p
                                            className={`mt-1 text-sm ${
                                                !email.is_read ? 'font-semibold text-slate-900' : 'text-slate-700'
                                            }`}
                                        >
                                            {email.subject || '(No Subject)'}
                                        </p>
                                        <p className="mt-1 truncate text-xs text-slate-400">{email.from_address}</p>
                                    </Link>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <span className="text-xs text-slate-400">{formatDate(email.received_at)}</span>
                                        <button
                                            type="button"
                                            onClick={() => deleteEmail(email.id)}
                                            className="p-1 text-slate-400 transition hover:text-red-500"
                                            title="Delete"
                                        >
                                            🗑
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-slate-200/80 bg-white p-12 text-center shadow-2xs">
                            <div className="mb-4 text-6xl">📭</div>
                            <h3 className="text-lg font-medium text-slate-900">Waiting for emails...</h3>
                            <p className="mt-2 text-slate-500">
                                Emails sent to{' '}
                                <span className="font-mono text-indigo-600">{generatedEmail.email_address}</span> will
                                appear here.
                            </p>
                            <p className="mt-4 text-sm text-slate-400">Auto-refreshing every 10 seconds</p>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
