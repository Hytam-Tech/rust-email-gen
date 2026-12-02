import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useState } from 'react';

import type { SharedProps } from '@/types';

interface AuthenticatedLayoutProps {
    header?: ReactNode;
    children: ReactNode;
}

export default function AuthenticatedLayout({ header, children }: AuthenticatedLayoutProps) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user ?? null;
    const flash = page.flash ?? {};
    const success = typeof flash.success === 'string' ? flash.success : null;
    const error = typeof flash.error === 'string' ? flash.error : null;
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900">
            <nav className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 items-center justify-between">
                        <div className="flex items-center gap-8">
                            <Link href="/dashboard" className="flex items-center gap-2 font-bold text-indigo-950">
                                <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
                                    @
                                </span>
                                <span>TempMail Rust</span>
                            </Link>

                            <div className="hidden items-center gap-2 sm:flex">
                                <Link
                                    href="/dashboard"
                                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                        page.url.startsWith('/dashboard') || page.url.startsWith('/inbox')
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                    Dashboard
                                </Link>
                                {user?.is_admin && (
                                    <Link
                                        href="/admin"
                                        className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                            page.url.startsWith('/admin')
                                                ? 'bg-amber-50 text-amber-800'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        Admin Panel
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="hidden items-center gap-3 sm:flex">
                            {user && (
                                <div className="flex items-center gap-3">
                                    <Link
                                        href="/profile"
                                        className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                                    >
                                        {user.name}
                                    </Link>
                                    <Link
                                        href="/logout"
                                        method="post"
                                        as="button"
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Log out
                                    </Link>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setMobileOpen((open) => !open)}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:hidden"
                            aria-label="Toggle navigation"
                        >
                            <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d={mobileOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
                                />
                            </svg>
                        </button>
                    </div>
                </div>

                {mobileOpen && (
                    <div className="border-t border-slate-200 px-4 py-3 sm:hidden">
                        <div className="flex flex-col gap-2">
                            <Link
                                href="/dashboard"
                                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Dashboard
                            </Link>
                            {user?.is_admin && (
                                <Link
                                    href="/admin"
                                    className="rounded-lg px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50"
                                >
                                    Admin Panel
                                </Link>
                            )}
                            <Link
                                href="/profile"
                                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Profile ({user?.name})
                            </Link>
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                            >
                                Log out
                            </Link>
                        </div>
                    </div>
                )}
            </nav>

            {header && (
                <header className="border-b border-slate-200 bg-white shadow-2xs">
                    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">{header}</div>
                </header>
            )}

            {(success || error) && (
                <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
                    {success && (
                        <div
                            role="status"
                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                        >
                            {success}
                        </div>
                    )}
                    {error && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                        >
                            {error}
                        </div>
                    )}
                </div>
            )}

            <main>{children}</main>
        </div>
    );
}
