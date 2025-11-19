import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendDigestEmail } from '@/lib/email/send-digest';
import { currentUser } from '@clerk/nextjs/server';

export const maxDuration = 60;

export async function POST(req: Request) {
    const user = await currentUser();

    if (!user) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        const userId = user.id;
        const userEmail = user.emailAddresses.find(e => e.id === user.primaryEmailAddressId)?.emailAddress;

        if (!userEmail) {
            return NextResponse.json({ success: false, reason: 'No email found' }, { status: 400 });
        }

        // Fetch processed items that haven't been sent
        // For manual trigger, let's just get the last 10 processed items regardless of time, 
        // or strictly those not in a digest? 
        // Let's go with: processed items from last 48h.
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

        const items = await prisma.contentItem.findMany({
            where: {
                userId,
                status: 'processed',
                processedAt: {
                    gte: twoDaysAgo,
                },
            },
            take: 10,
            orderBy: { processedAt: 'desc' },
        });

        if (items.length === 0) {
            return NextResponse.json({ success: false, reason: 'No processed items found to send.' });
        }

        // Send Email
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
            return NextResponse.json({ success: false, reason: 'Failed to send email', error: emailResult.error });
        }

        // Record Digest
        await prisma.digest.create({
            data: {
                userId,
                digestDate: new Date(),
                items: items.map(i => i.id),
                sentAt: new Date(),
                htmlContent: 'Sent via Manual Trigger',
            },
        });

        return NextResponse.json({ success: true, itemCount: items.length });
    } catch (error) {
        console.error('Manual digest generation error:', error);
        return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
    }
}
