import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { Paginator } from '@/types';

interface AdminStats {
    total_users: number;
    total_generated_emails: number;
    active_generated_emails: number;
    expired_generated_emails: number;
    total_received_emails: number;
    received_today: number;
}

interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    created_at: string;
    generated_emails_count: number;
    active_emails_count: number;
}

interface AdminOwnerSummary {
    id: number;
    name: string;
    email: string;
}

interface AdminGeneratedEmailRow {
    id: number;
    email_address: string;
    is_active: boolean;
    expires_at: string | null;
    created_at: string;
    received_emails_count: number;
    unread_count: number;
    user: AdminOwnerSummary | null;
}

interface AdminReceivedEmailRow {
    id: number;
    generated_email_id: number;
    from_address: string;
    from_name: string | null;
    subject: string | null;
    body_html: string | null;
    body_text: string | null;
    received_at: string;
    is_read: boolean;
    generated_email: {
        id: number;
        email_address: string;
        user: AdminOwnerSummary | null;
    } | null;
}

interface AdminImapConfig {
    host: string;
    username: string;
    domain: string;
    port: number;
}

interface Props {
    stats: AdminStats;
    users: Paginator<AdminUserRow>;
    generatedEmails: Paginator<AdminGeneratedEmailRow>;
    receivedEmails: Paginator<AdminReceivedEmailRow>;
    imapConfig: AdminImapConfig;
}

export default function AdminDashboard({ stats, users, generatedEmails, receivedEmails, imapConfig }: Props) {
    const [activeTab, setActiveTab] = useState<'users' | 'emails' | 'logs'>('users');
    const [selectedEmail, setSelectedEmail] = useState<AdminReceivedEmailRow | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [cleaning, setCleaning] = useState(false);

    const [userSearch, setUserSearch] = useState('');
    const [emailSearch, setEmailSearch] = useState('');
    const [logSearch, setLogSearch] = useState('');

    const filteredUsers = useMemo(() => {
        const list = users.data ?? [];
        if (!userSearch) return list;
        const q = userSearch.toLowerCase();
        return list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }, [users.data, userSearch]);

    const filteredEmails = useMemo(() => {
        const list = generatedEmails.data ?? [];
        if (!emailSearch) return list;
        const q = emailSearch.toLowerCase();
        return list.filter(
            (e) =>
                e.email_address.toLowerCase().includes(q) ||
                e.user?.name.toLowerCase().includes(q) ||
                e.user?.email.toLowerCase().includes(q),
        );
    }, [generatedEmails.data, emailSearch]);

    const filteredLogs = useMemo(() => {
        const list = receivedEmails.data ?? [];
        if (!logSearch) return list;
        const q = logSearch.toLowerCase();
        return list.filter(
            (l) =>
                l.from_address.toLowerCase().includes(q) ||
                (l.from_name && l.from_name.toLowerCase().includes(q)) ||
                (l.subject && l.subject.toLowerCase().includes(q)) ||
                (l.generated_email?.email_address && l.generated_email.email_address.toLowerCase().includes(q)),
        );
    }, [receivedEmails.data, logSearch]);

    function syncImap() {
        setSyncing(true);
        router.post('/admin/sync-imap', {}, { preserveScroll: true, onFinish: () => setSyncing(false) });
    }

    function cleanupExpired() {
        setCleaning(true);
        router.post('/admin/cleanup-expired', {}, { preserveScroll: true, onFinish: () => setCleaning(false) });
    }

    function toggleAdmin(user: AdminUserRow) {
        const action = user.is_admin ? 'demote' : 'promote';
        if (window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
            router.post(`/admin/users/${user.id}/toggle-admin`, {}, { preserveScroll: true });
        }
    }

    function deleteUser(user: AdminUserRow) {
        if (
            window.confirm(
                `WARNING: This will permanently delete user "${user.name}" and all their generated & received emails! Continue?`,
            )
        ) {
            router.delete(`/admin/users/${user.id}`, { preserveScroll: true });
        }
    }

    function deleteGeneratedEmail(email: AdminGeneratedEmailRow) {
        if (window.confirm(`Delete temporary email address "${email.email_address}"?`)) {
            router.delete(`/admin/emails/${email.id}`, { preserveScroll: true });
        }
    }

    function deleteReceivedEmail(log: AdminReceivedEmailRow) {
        if (window.confirm('Delete this received email record?')) {
            router.delete(`/admin/received-emails/${log.id}`, { preserveScroll: true });
        }
    }

    function formatDate(date: string | null) {
        if (!date) return '-';
        return new Date(date).toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
                            <span>🛡️</span> Super Admin Control Center
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Monitoring all users, active disposable addresses, and incoming mail logs
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={syncImap}
                            disabled={syncing}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {syncing ? 'Syncing...' : 'Sync IMAP Now'}
                        </button>
                        <button
                            type="button"
                            onClick={cleanupExpired}
                            disabled={cleaning}
                            className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                        >
                            🧹 Clean Expired
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Super Admin Dashboard" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-4 rounded-xl bg-gradient-to-r from-blue-900 to-indigo-900 p-5 text-white shadow-2xs md:flex-row md:items-center">
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-white/10 p-3 text-2xl">📡</div>
                            <div>
                                <div className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                                    Active IMAP Provider
                                </div>
                                <div className="font-mono text-lg font-bold">
                                    {imapConfig.host} : {imapConfig.port}
                                </div>
                                <div className="text-xs text-blue-300">
                                    Mailbox: {imapConfig.username || '(not set)'} | Domain: @{imapConfig.domain}
                                </div>
                            </div>
                        </div>
                        <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                            ● Catch-All Ready
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Total Users</div>
                            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_users}</div>
                            <div className="mt-1 text-xs text-slate-400">Registered accounts</div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Generated Emails</div>
                            <div className="mt-1 text-2xl font-bold text-indigo-600">
                                {stats.total_generated_emails}
                            </div>
                            <div className="mt-1 text-xs text-slate-400">All time created</div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Active Emails</div>
                            <div className="mt-1 text-2xl font-bold text-emerald-600">
                                {stats.active_generated_emails}
                            </div>
                            <div className="mt-1 text-xs text-emerald-600">Live & receiving</div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Expired Emails</div>
                            <div className="mt-1 text-2xl font-bold text-slate-400">
                                {stats.expired_generated_emails}
                            </div>
                            <div className="mt-1 text-xs text-slate-400">Past lifetime</div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Received Emails</div>
                            <div className="mt-1 text-2xl font-bold text-purple-600">{stats.total_received_emails}</div>
                            <div className="mt-1 text-xs text-slate-400">Inbound messages</div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="text-xs font-medium uppercase text-slate-400">Received Today</div>
                            <div className="mt-1 text-2xl font-bold text-amber-500">{stats.received_today}</div>
                            <div className="mt-1 text-xs text-slate-400">Since 00:00 UTC</div>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
                        <div className="border-b border-slate-200 px-6 py-4">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('users')}
                                    className={`rounded-lg px-4 py-2 text-sm transition ${
                                        activeTab === 'users'
                                            ? 'bg-indigo-600 font-semibold text-white'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    👥 Users Management ({users.total ?? users.data.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('emails')}
                                    className={`rounded-lg px-4 py-2 text-sm transition ${
                                        activeTab === 'emails'
                                            ? 'bg-indigo-600 font-semibold text-white'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    📧 Generated Emails ({generatedEmails.total ?? generatedEmails.data.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('logs')}
                                    className={`rounded-lg px-4 py-2 text-sm transition ${
                                        activeTab === 'logs'
                                            ? 'bg-indigo-600 font-semibold text-white'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    📬 Inbound Email Logs ({receivedEmails.total ?? receivedEmails.data.length})
                                </button>
                            </div>
                        </div>

                        {activeTab === 'users' && (
                            <div className="space-y-4 p-6">
                                <div className="flex items-center justify-between gap-4">
                                    <input
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        type="text"
                                        placeholder="Search by user name or email..."
                                        className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-400">Showing {filteredUsers.length} users</span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3">User</th>
                                                <th className="px-4 py-3">Role</th>
                                                <th className="px-4 py-3">Active Emails</th>
                                                <th className="px-4 py-3">Total Generated</th>
                                                <th className="px-4 py-3">Registered Date</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 bg-white">
                                            {filteredUsers.map((user) => (
                                                <tr key={user.id} className="hover:bg-slate-50">
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium text-slate-900">{user.name}</div>
                                                        <div className="text-xs text-slate-400">{user.email}</div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {user.is_admin ? (
                                                            <span className="inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                                                                🛡️ Super Admin
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                                                User
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 font-semibold text-emerald-600">
                                                        {user.active_emails_count}
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-600">
                                                        {user.generated_emails_count}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-400">
                                                        {formatDate(user.created_at)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="inline-flex items-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleAdmin(user)}
                                                                className={`text-xs font-medium ${
                                                                    user.is_admin
                                                                        ? 'text-amber-600 hover:text-amber-800'
                                                                        : 'text-indigo-600 hover:text-indigo-800'
                                                                }`}
                                                            >
                                                                {user.is_admin ? 'Demote' : 'Make Admin'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => deleteUser(user)}
                                                                className="text-xs font-medium text-red-600 hover:text-red-800"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'emails' && (
                            <div className="space-y-4 p-6">
                                <div className="flex items-center justify-between gap-4">
                                    <input
                                        value={emailSearch}
                                        onChange={(e) => setEmailSearch(e.target.value)}
                                        type="text"
                                        placeholder="Search email address or owner..."
                                        className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-400">
                                        Showing {filteredEmails.length} generated addresses
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3">Temporary Email</th>
                                                <th className="px-4 py-3">Owner (User)</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3">Inbox Count</th>
                                                <th className="px-4 py-3">Created</th>
                                                <th className="px-4 py-3">Expires At</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 bg-white">
                                            {filteredEmails.map((email) => (
                                                <tr key={email.id} className="hover:bg-slate-50">
                                                    <td className="px-4 py-3 font-mono font-medium text-indigo-600">
                                                        {email.email_address}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium text-slate-900">
                                                            {email.user?.name || '-'}
                                                        </div>
                                                        <div className="text-xs text-slate-400">
                                                            {email.user?.email || '-'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {email.is_active ? (
                                                            <span className="inline-flex items-center rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                                                                Active
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                                                                Deactivated
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="font-bold text-slate-800">
                                                            {email.received_emails_count}
                                                        </span>
                                                        {email.unread_count > 0 && (
                                                            <span className="ml-1 text-xs font-semibold text-red-500">
                                                                ({email.unread_count} unread)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-400">
                                                        {formatDate(email.created_at)}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {email.expires_at ? (
                                                            <span className="text-slate-400">
                                                                {formatDate(email.expires_at)}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                                                                ♾️ Permanent
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteGeneratedEmail(email)}
                                                            className="text-xs font-medium text-red-600 hover:text-red-800"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'logs' && (
                            <div className="space-y-4 p-6">
                                <div className="flex items-center justify-between gap-4">
                                    <input
                                        value={logSearch}
                                        onChange={(e) => setLogSearch(e.target.value)}
                                        type="text"
                                        placeholder="Search sender, subject, or recipient..."
                                        className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-400">
                                        Showing {filteredLogs.length} incoming email records
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3">From</th>
                                                <th className="px-4 py-3">Subject</th>
                                                <th className="px-4 py-3">Recipient (Generated)</th>
                                                <th className="px-4 py-3">Owner User</th>
                                                <th className="px-4 py-3">Received Time</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 bg-white">
                                            {filteredLogs.map((log) => (
                                                <tr key={log.id} className="hover:bg-slate-50">
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium text-slate-900">
                                                            {log.from_name || log.from_address}
                                                        </div>
                                                        <div className="text-xs text-slate-400">{log.from_address}</div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedEmail(log)}
                                                            className="block max-w-xs truncate text-left font-medium text-indigo-600 hover:underline"
                                                        >
                                                            {log.subject || '(No Subject)'}
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                                                        {log.generated_email?.email_address || '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">
                                                        {log.generated_email?.user?.name || '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-400">
                                                        {formatDate(log.received_at)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="inline-flex items-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedEmail(log)}
                                                                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                                            >
                                                                View
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => deleteReceivedEmail(log)}
                                                                className="text-xs font-medium text-red-600 hover:text-red-800"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {selectedEmail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
                    <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-slate-200 p-6">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">
                                    {selectedEmail.subject || '(No Subject)'}
                                </h3>
                                <p className="mt-1 text-xs text-slate-400">
                                    From:{' '}
                                    <strong className="text-slate-700">
                                        {selectedEmail.from_name || 'Unknown'} &lt;{selectedEmail.from_address}&gt;
                                    </strong>
                                </p>
                                <p className="text-xs text-slate-400">
                                    To:{' '}
                                    <strong className="font-mono text-indigo-600">
                                        {selectedEmail.generated_email?.email_address}
                                    </strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedEmail(null)}
                                className="p-1 text-xl font-bold text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {selectedEmail.body_html ? (
                                <iframe
                                    title="Email Preview"
                                    srcDoc={selectedEmail.body_html}
                                    className="w-full border-0"
                                    style={{ minHeight: '360px' }}
                                    sandbox=""
                                />
                            ) : (
                                <pre className="whitespace-pre-wrap font-mono text-sm text-slate-700">
                                    {selectedEmail.body_text || 'No content'}
                                </pre>
                            )}
                        </div>

                        <div className="flex justify-end border-t border-slate-200 bg-slate-50 p-4">
                            <button
                                type="button"
                                onClick={() => setSelectedEmail(null)}
                                className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-300"
                            >
                                Close Preview
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
