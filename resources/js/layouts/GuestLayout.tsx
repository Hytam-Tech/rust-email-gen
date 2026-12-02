import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col items-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-white px-4 pt-6 sm:justify-center sm:pt-0">
            <div className="mb-6">
                <Link href="/" className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-indigo-950">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-600 text-lg text-white shadow-sm">
                        @
                    </span>
                    <span>TempMail Rust</span>
                </Link>
            </div>

            <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-6 py-6 shadow-sm sm:max-w-md">
                {children}
            </div>
        </div>
    );
}
