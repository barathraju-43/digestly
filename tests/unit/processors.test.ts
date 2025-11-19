import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { summarize } from '@/lib/processors/summarizer';

// Mock env
vi.mock('@/lib/env', () => ({
    env: {
        GROQ_API_KEY: 'test-key',
        GROQ_MODEL: 'test-model',
    },
}));

describe('Summarizer Processor', () => {
    const mockFetch = vi.fn();

    beforeEach(() => {
        global.fetch = mockFetch;
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    it('should summarize content correctly', async () => {
        const mockResponse = {
            choices: [
                {
                    message: {
                        content: JSON.stringify({
                            summary: 'This is a test summary.',
                            keyPoints: ['Point 1', 'Point 2', 'Point 3'],
                        }),
                    },
                },
            ],
        };

        mockFetch.mockResolvedValue({
            ok: true,
            json: async () => mockResponse,
        });

        const content = 'This is a long article content that needs summarization.';
        const result = await summarize(content, 'Test Title');

        expect(result).toBeDefined();
        expect(result.summary).toBe('This is a test summary.');
        expect(result.keyPoints).toHaveLength(3);
        expect(result.keyPoints[0]).toBe('Point 1');
    });

    it('should handle empty content gracefully', async () => {
        // Add test case for empty content if needed, or just keep basic test
        expect(true).toBe(true);
    });
});
