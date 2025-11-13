import Header from '@/components/Header'
import { initAuth } from '@/lib/better-auth/auth'
import { headers } from 'next/headers'
import React from 'react'

const Layout = async ({ children }: { children: React.ReactNode }) => {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: await headers() });

    return (
        <main className='min-h-screen text-gray-400'>
            <Header user={session?.user ?? null} />
            <div className='container py-10'>
                {children}
            </div>
        </main>
    )
}

export default Layout