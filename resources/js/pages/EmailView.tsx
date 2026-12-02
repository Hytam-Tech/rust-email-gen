import { Head, Link, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { GeneratedEmail, ReceivedEmail } from '@/types';

interface Props {
    generatedEmail: GeneratedEmail;
    email: ReceivedEmail;
}

export default function EmailView({ generatedEmail, email }: Props) {
    const [showHtml, setShowHtml] = useState(Boolean(email.body_html));
    const [copiedBody, setCopiedBody] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);

    const verificationCode = useMemo(() => {
        const subject = email.subject ?? '';
        const subjectMatch = subject.match(/\b(\d{4,8})\b/);
        if (subjectMatch) {
            return subjectMatch[1];
        }

        const plainText = email.body_text ?? email.body_html?.replace(/<[^>]*>/g, '') ?? '';
        const patterns = [/\b(\d{4,8})\b/, /\b([A-Z0-9]{6,8})\b/];
        for (const pattern of patterns) {
            const match = plainText.match(pattern);
            if (match) {
                return match[1];
            }
        }
        return null;
    }, [email]);

    function formatDate(date: string) {
        return new Date(date).toLocaleString('id-ID', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    }

    function deleteEmail() {
        if (window.confirm('Delete this email?')) {
            router.delete(`/inbox/${generatedEmail.id}/${email.id}`, {
                onSuccess: () => router.visit(`/inbox/${generatedEmail.id}`),
            });
        }
    }

    function copyBody() {
        const text = email.body_text ?? email.body_html?.replace(/<[^>]*>/g, '') ?? '';
        void navigator.clipboard.writeText(text).then(() => {
            setCopiedBody(true);
            window.setTimeout(() => setCopiedBody(false), 2000);
        });
    }

    function copyCode() {
        if (!verificationCode) return;
        void navigator.clipboard.writeText(verificationCode).then(() => {
            setCopiedCode(true);
            window.setTimeout(() => setCopiedCode(false), 2000);
        });
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center gap-3">
                    <Link
                        href={`/inbox/${generatedEmail.id}`}
                        className="text-slate-400 transition hover:text-slate-600"
                    >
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
                    <h2 className="truncate text-xl font-semibold leading-tight text-slate-800">
                        📧 {email.subject || '(No Subject)'}
                    </h2>
                </div>
            }
        >
            <Head title={email.subject || '(No Subject)'} />

            <div className="py-6">
                <div className="mx-auto max-w-4xl space-y-4 px-4 sm:px-6 lg:px-8">
                    {verificationCode && (
                        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">🔑</span>
                                <div>
                                    <p className="text-sm font-medium text-emerald-800">Verification Code Detected</p>
                                    <p className="font-mono text-2xl font-bold tracking-wider text-emerald-950">
                                        {verificationCode}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={copyCode}
                                className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
                            >
                                {copiedCode ? '✓ Copied!' : '📋 Copy Code'}
                            </button>
                        </div>
                    )}

                    <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                        <div className="space-y-3">
                            <div className="flex items-start justify-between gap-4">
                                <h1 className="text-xl font-semibold text-slate-900">
                                    {email.subject || '(No Subject)'}
                                </h1>
                                <div className="flex shrink-0 items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={copyBody}
                                        className="text-sm text-slate-500 transition hover:text-indigo-600"
                                    >
                                        {copiedBody ? '✓ Copied!' : '📋 Copy'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={deleteEmail}
                                        className="text-sm text-slate-500 transition hover:text-red-600"
                                    >
                                        🗑 Delete
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <span className="w-16 text-slate-500">From:</span>
                                    <span className="font-medium text-slate-900">{email.from_name || 'Unknown'}</span>
                                    <span className="text-slate-400">&lt;{email.from_address}&gt;</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-16 text-slate-500">To:</span>
                                    <span className="font-mono text-indigo-600">{generatedEmail.email_address}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-16 text-slate-500">Date:</span>
                                    <span className="text-slate-700">{formatDate(email.received_at)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {email.body_html && email.body_text && (
                        <div className="flex gap-2 px-1">
                            <button
                                type="button"
                                onClick={() => setShowHtml(true)}
                                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                                    showHtml
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                            >
                                HTML View
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowHtml(false)}
                                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                                    !showHtml
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                            >
                                Text View
                            </button>
                        </div>
                    )}

                    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
                        {showHtml && email.body_html ? (
                            <div className="p-6">
                                <iframe
                                    title="Email Content"
                                    srcDoc={email.body_html}
                                    className="w-full border-0"
                                    style={{ minHeight: '420px' }}
                                    sandbox=""
                                />
                            </div>
                        ) : (
                            <div className="p-6">
                                <pre className="whitespace-pre-wrap font-mono text-sm text-slate-700">
                                    {email.body_text || 'No text content available.'}
                                </pre>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
