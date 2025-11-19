import { Resend } from 'resend';
import { DigestEmail } from './templates/digest';
import { render } from '@react-email/render';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendDigestParams {
    to: string;
    date: string;
    items: {
        title: string;
        url: string;
        summary: string;
        keyPoints?: string[];
    }[];
    dashboardUrl: string;
}

export async function sendDigestEmail({ to, date, items, dashboardUrl }: SendDigestParams) {
    if (!process.env.RESEND_API_KEY) {
        console.warn('RESEND_API_KEY is not set. Skipping email sending.');
        return { success: false, error: 'Missing API key' };
    }

    try {
        const emailHtml = await render(
            DigestEmail({
                date,
                items,
                dashboardUrl,
            })
        );

        const { data, error } = await resend.emails.send({
            from: 'Daily Digest AI <digest@updates.daily-digest.ai>', // Update this with your verified domain
            to,
            subject: `Your Daily Digest for ${date}`,
            html: emailHtml,
        });

        if (error) {
            console.error('Error sending digest email:', error);
            return { success: false, error };
        }

        return { success: true, data };
    } catch (error) {
        console.error('Exception sending digest email:', error);
        return { success: false, error };
    }
}
