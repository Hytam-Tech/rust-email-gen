import { Form, Head, Link } from '@inertiajs/react';

import GuestLayout from '@/layouts/GuestLayout';

export default function Login() {
    return (
        <GuestLayout>
            <Head title="Log in" />

            <h1 className="mb-6 text-xl font-bold text-slate-900">Sign in to your account</h1>

            <Form action="/login" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="username"
                                required
                                autoFocus
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                            />
                            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                            />
                            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                        </div>

                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                name="remember"
                                value="1"
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>Remember me</span>
                        </label>

                        <div className="flex items-center justify-between pt-2">
                            <Link
                                href="/register"
                                className="text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
                            >
                                Need an account?
                            </Link>

                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {processing ? 'Signing in...' : 'Log in'}
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </GuestLayout>
    );
}
