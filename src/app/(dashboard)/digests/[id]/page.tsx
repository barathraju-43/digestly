import { redirect, notFound } from 'next/navigation';
import { currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';
import { format } from 'date-fns';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface DigestPageProps {
    params: Promise<{ id: string }>;
}

export default async function DigestPage({ params }: DigestPageProps) {
    const user = await currentUser();
    const { id } = await params;

    if (!user) {
        redirect('/sign-in');
    }

    const digest = await prisma.digest.findUnique({
        where: { id },
    });

    if (!digest || digest.userId !== user.id) {
        notFound();
    }

    // If we stored the full HTML, we can render it safely in an iframe or sanitized div.
    // For now, let's assume we want to display it. 
    // Since it's an email template, it might have full <html> tags which is tricky to embed directly.
    // We'll use an iframe approach or just render the content if it's safe.
    // Given the MVP, let's just dump the HTML in a container for now, or reconstruction if needed.
    // But wait, the schema says `htmlContent` is stored.

    return (
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-12 md:px-10">
            <header className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/digests">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-2xl font-semibold text-slate-50">
                        Digest for {format(new Date(digest.digestDate), 'MMMM d, yyyy')}
                    </h1>
                </div>
            </header>

            <div className="rounded-xl border border-slate-800 bg-white overflow-hidden">
                {/* 
          We use an iframe to isolate the email HTML styles from the dashboard styles.
          This is the safest way to render full HTML documents.
        */}
                <iframe
                    srcDoc={digest.htmlContent || ''}
                    className="w-full h-[800px] border-none"
                    title={`Digest ${digest.id}`}
                />
            </div>
        </main>
    );
}
