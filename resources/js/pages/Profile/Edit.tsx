import { Form, Head, usePage } from '@inertiajs/react';

import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { SharedProps } from '@/types';

export default function ProfileEdit() {
    const user = usePage<SharedProps>().props.auth?.user;

    return (
        <AuthenticatedLayout header={<h2 className="text-xl font-semibold text-slate-800">Profile</h2>}>
            <Head title="Profile" />

            <div className="py-8">
                <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                        <h3 className="text-lg font-medium text-slate-900">Profile Information</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Update your account&apos;s profile information and email address.
                        </p>

                        <Form action="/profile" method="patch" className="mt-6 max-w-md space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                                            Name
                                        </label>
                                        <input
                                            id="name"
                                            name="name"
                                            type="text"
                                            defaultValue={user?.name ?? ''}
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                        />
                                        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                                            Email
                                        </label>
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            defaultValue={user?.email ?? ''}
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                        />
                                        {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {processing ? 'Saving...' : 'Save'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                        <h3 className="text-lg font-medium text-slate-900">Update Password</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Ensure your account is using a long, random password to stay secure.
                        </p>

                        <Form action="/password" method="put" resetOnSuccess className="mt-6 max-w-md space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="current_password"
                                            className="block text-sm font-medium text-slate-700"
                                        >
                                            Current Password
                                        </label>
                                        <input
                                            id="current_password"
                                            name="current_password"
                                            type="password"
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                        />
                                        {errors.current_password && (
                                            <p className="mt-1 text-xs text-red-600">{errors.current_password}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                                            New Password
                                        </label>
                                        <input
                                            id="password"
                                            name="password"
                                            type="password"
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                        />
                                        {errors.password && (
                                            <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="password_confirmation"
                                            className="block text-sm font-medium text-slate-700"
                                        >
                                            Confirm Password
                                        </label>
                                        <input
                                            id="password_confirmation"
                                            name="password_confirmation"
                                            type="password"
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {processing ? 'Updating...' : 'Update Password'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="rounded-xl border border-red-200 bg-white p-6 shadow-2xs">
                        <h3 className="text-lg font-medium text-red-900">Delete Account</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Once your account is deleted, all generated emails and messages will be permanently deleted.
                        </p>

                        <Form action="/profile" method="delete" className="mt-6 max-w-md space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="delete_password"
                                            className="block text-sm font-medium text-slate-700"
                                        >
                                            Confirm with your Password
                                        </label>
                                        <input
                                            id="delete_password"
                                            name="password"
                                            type="password"
                                            required
                                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-none"
                                        />
                                        {errors.password && (
                                            <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                                    >
                                        {processing ? 'Deleting...' : 'Delete Account'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
