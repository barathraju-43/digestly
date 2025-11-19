import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendDigestEmail } from '@/lib/email/send-digest';
import { clerkClient } from '@clerk/nextjs/server';

export const maxDuration = 300; // 5 minutes timeout for Vercel

export async function GET(req: Request) {
    // Verify Cron Secret to prevent unauthorized access
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}` && process.env.NODE_ENV === 'production') {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        // 1. Get users with email enabled
        const usersWithSettings = await prisma.userSetting.findMany({
            where: { emailEnabled: true },
        });

        const results = [];

        for (const setting of usersWithSettings) {
            const userId = setting.userId;

            // 2. Fetch processed items that haven't been sent in a digest yet
            // We'll look for items processed in the last 24 hours or just all 'processed' items not linked to a digest?
            // For MVP, let's grab 'processed' items from the last 24 hours.
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            const items = await prisma.contentItem.findMany({
                where: {
                    userId,
                    status: 'processed',
                    processedAt: {
                        gte: yesterday,
                    },
                },
                take: setting.maxItemsPerDigest,
                orderBy: { processedAt: 'desc' },
            });

            if (items.length === 0) {
                results.push({ userId, status: 'skipped', reason: 'no_items' });
                continue;
            }

            // 3. Get User Email from Clerk
            // Note: In a real high-scale app, we might cache this or store it in our DB.
            // For MVP, fetching from Clerk is fine, but rate limits might apply.
            let userEmail = '';
            try {
                const clerk = await clerkClient();
                const user = await clerk.users.getUser(userId);
                userEmail = user.emailAddresses.find(e => e.id === user.primaryEmailAddressId)?.emailAddress || '';
            } catch (e) {
                console.error(`Failed to fetch user ${userId} from Clerk`, e);
                results.push({ userId, status: 'failed', reason: 'clerk_error' });
                continue;
            }

            if (!userEmail) {
                results.push({ userId, status: 'failed', reason: 'no_email_found' });
                continue;
            }

            // 4. Send Email
            const digestDate = new Date().toLocaleDateString();
            const dashboardUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';

            const emailResult = await sendDigestEmail({
                to: userEmail,
                date: digestDate,
                items: items.map(item => ({
                    title: item.title || 'Untitled',
                    url: item.url,
                    summary: item.summary || 'No summary available.',
                    keyPoints: Array.isArray(item.keyPoints) ? (item.keyPoints as string[]) : [],
                })),
                dashboardUrl: `${dashboardUrl}/dashboard`,
            });

            if (!emailResult.success) {
                results.push({ userId, status: 'failed', reason: 'email_send_error', error: emailResult.error });
                continue;
            }

            // 5. Record Digest in DB
            await prisma.digest.create({
                data: {
                    userId,
                    digestDate: new Date(),
                    items: items.map(i => i.id),
                    sentAt: new Date(),
                    htmlContent: 'Sent via Resend', // We could store the full HTML if needed
                },
            });

            results.push({ userId, status: 'sent', itemCount: items.length });
        }

        return NextResponse.json({ success: true, results });
    } catch (error) {
        console.error('Digest generation error:', error);
        return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
    }
}
