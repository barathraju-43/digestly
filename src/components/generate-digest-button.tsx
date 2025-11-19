'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2, Send } from 'lucide-react';

export function GenerateDigestButton() {
    const [isLoading, setIsLoading] = useState(false);

    const handleGenerate = async () => {
        setIsLoading(true);
        try {
            // In a real app, we'd probably use a server action or a more protected endpoint
            // For this MVP, we'll call the API route directly.
            // Note: This requires the CRON_SECRET to be handled or the endpoint to be public/protected by session.
            // Since the route checks for CRON_SECRET, we can't easily call it from the client without exposing the secret.
            // ALTERNATIVE: Create a server action that calls the logic or a separate API route for user-triggered generation.

            // Let's assume for this "Real World" MVP, we want a user-facing endpoint.
            // I'll create a new route /api/user/generate-digest that checks for user session instead of cron secret.

            const response = await fetch('/api/user/generate-digest', {
                method: 'POST',
            });

            if (!response.ok) {
                throw new Error('Failed to generate digest');
            }

            const data = await response.json();
            if (data.success) {
                toast.success('Digest generated and sent!');
            } else {
                toast.error(data.reason || 'Failed to generate digest');
            }
        } catch (error) {
            toast.error('Something went wrong');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Button
            onClick={handleGenerate}
            disabled={isLoading}
            className="bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white border-0 shadow-lg shadow-sky-500/25 transition-all duration-300 hover:shadow-sky-500/40 whitespace-nowrap"
            size="sm"
        >
            {isLoading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                </>
            ) : (
                <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Digest Now
                </>
            )}
        </Button>
    );
}
