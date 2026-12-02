import { Head, Link } from '@inertiajs/react';

interface Props {
    canLogin: boolean;
    canRegister: boolean;
    isAuthenticated: boolean;
    laravelVersion: string;
    rustVersion: string;
}

export default function Welcome({ canLogin, canRegister, isAuthenticated, laravelVersion, rustVersion }: Props) {
    return (
        <>
            <Head title="Temporary Email Generator" />

            <div className="relative min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 text-white">
                <nav className="flex items-center justify-between px-6 py-5">
                    <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                        <span className="flex size-9 items-center justify-center rounded-xl bg-white/15 text-base font-bold text-white">
                            @
                        </span>
                        <span>TempMail Rust</span>
                    </div>

                    {canLogin && (
                        <div className="flex items-center gap-4">
                            {isAuthenticated ? (
                                <Link
                                    href="/dashboard"
                                    className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-100"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="text-sm font-medium text-white/80 transition hover:text-white"
                                    >
                                        Log in
                                    </Link>
                                    {canRegister && (
                                        <Link
                                            href="/register"
                                            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-100"
                                        >
                                            Register
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </nav>

                <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-6 pt-12 pb-20 text-center">
                    <div className="mb-6 flex size-20 items-center justify-center rounded-3xl bg-white/10 text-4xl shadow-lg ring-1 ring-white/20">
                        📧
                    </div>

                    <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
                        Temporary Email{' '}
                        <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">
                            Generator
                        </span>
                    </h1>

                    <p className="mb-10 max-w-2xl text-lg leading-relaxed text-indigo-200 sm:text-xl">
                        Get instant disposable email addresses. Receive verification codes, OTPs, and messages without
                        exposing your real inbox.
                    </p>

                    <div className="mb-16 flex flex-col justify-center gap-4 sm:flex-row">
                        {isAuthenticated ? (
                            <Link
                                href="/dashboard"
                                className="rounded-xl bg-white px-8 py-4 text-lg font-bold text-indigo-950 shadow-xl transition hover:scale-105 hover:bg-indigo-100"
                            >
                                Open Dashboard
                            </Link>
                        ) : (
                            <>
                                {canRegister && (
                                    <Link
                                        href="/register"
                                        className="rounded-xl bg-white px-8 py-4 text-lg font-bold text-indigo-950 shadow-xl transition hover:scale-105 hover:bg-indigo-100"
                                    >
                                        Get Started Free
                                    </Link>
                                )}
                                {canLogin && (
                                    <Link
                                        href="/login"
                                        className="rounded-xl border border-white/20 bg-white/10 px-8 py-4 text-lg font-semibold text-white backdrop-blur transition hover:bg-white/20"
                                    >
                                        Sign In
                                    </Link>
                                )}
                            </>
                        )}
                    </div>

                    <div className="grid w-full grid-cols-1 gap-6 text-left md:grid-cols-3">
                        <div className="rounded-xl border border-white/10 bg-white/10 p-6 backdrop-blur">
                            <div className="mb-3 text-3xl">⚡</div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Instant Generate</h3>
                            <p className="text-sm text-indigo-200">
                                Get a random disposable email address in one click. No extra setup required.
                            </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/10 p-6 backdrop-blur">
                            <div className="mb-3 text-3xl">🔑</div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Verification Codes</h3>
                            <p className="text-sm text-indigo-200">
                                Automatically detects and highlights OTP and verification codes from incoming emails.
                            </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/10 p-6 backdrop-blur">
                            <div className="mb-3 text-3xl">🔒</div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Privacy First</h3>
                            <p className="text-sm text-indigo-200">
                                Keep your real email private. Temporary addresses can be deactivated or auto-expire.
                            </p>
                        </div>
                    </div>

                    <p className="mt-12 text-sm text-indigo-300">
                        Built with Laravel for Rust v{laravelVersion} · App v{rustVersion}
                    </p>
                </div>
            </div>
        </>
    );
}
