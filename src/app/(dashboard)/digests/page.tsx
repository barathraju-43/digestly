import { redirect } from 'next/navigation';
import { currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';
import { format } from 'date-fns';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Calendar, Mail } from 'lucide-react';

export default async function DigestsPage() {
    const user = await currentUser();

    if (!user) {
        redirect('/sign-in');
    }

    const digests = await prisma.digest.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
    });

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:px-10">
            <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="space-y-3">
                    <h1 className="text-3xl font-semibold text-slate-50">Past Digests</h1>
                    <p className="text-sm text-slate-300">
                        View your history of generated daily digests.
                    </p>
                </div>
            </header>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {digests.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 p-12 text-center">
                        <Mail className="mb-4 h-10 w-10 text-slate-500" />
                        <h3 className="text-lg font-medium text-slate-200">No digests yet</h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Your first digest will appear here once it's generated.
                        </p>
                    </div>
                ) : (
                    digests.map((digest) => (
                        <Card key={digest.id} className="bg-slate-900 border-slate-800">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-lg font-medium text-slate-200">
                                    <Calendar className="h-4 w-4 text-slate-400" />
                                    {format(new Date(digest.digestDate), 'MMMM d, yyyy')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="mb-4 text-sm text-slate-400">
                                    {(digest.items as any[]).length} items included
                                </div>
                                <Button asChild variant="secondary" className="w-full">
                                    <Link href={`/digests/${digest.id}`}>
                                        View Digest <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </main>
    );
}
