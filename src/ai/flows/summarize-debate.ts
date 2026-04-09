'use server';
/**
 * @fileOverview This file defines a Genkit flow for summarizing a debate.
 *
 * - summarizeDebate - A function that takes the debate history and provides a summary.
 * - SummarizeDebateInput - The input type for the summarizeDebate function.
 * - SummarizeDebateOutput - The return type for the summarizeDebate function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeDebateInputSchema = z.object({
  topic: z.string().describe('The topic of the debate.'),
  conversationHistory: z
    .string()
    .describe('The entire history of the conversation.'),
});
export type SummarizeDebateInput = z.infer<typeof SummarizeDebateInputSchema>;

const SummarizeDebateOutputSchema = z.object({
  overallScore: z
    .number()
    .describe(
      'An overall performance score for the user in the debate, from 1 to 10.'
    ),
  strongestArgument: z
    .string()
    .describe("The user's strongest argument during the debate, with an explanation of why it was effective."),
  weakestArgument: z
    .string()
    .describe("The user's weakest argument during the debate, with an explanation of why it was ineffective."),
  conclusion: z
    .string()
    .describe(
      'A concluding summary of the debate, highlighting key moments, overall performance, and final advice.'
    ),
});
export type SummarizeDebateOutput = z.infer<typeof SummarizeDebateOutputSchema>;

export async function summarizeDebate(
  input: SummarizeDebateInput
): Promise<SummarizeDebateOutput> {
  return summarizeDebateFlow(input);
}

// Deterministic algorithm for summarizing debate
function calculateDeterministicDebateSummary(input: SummarizeDebateInput): SummarizeDebateOutput {
  const messages = input.conversationHistory.split('\n');
  const userMessages = messages.filter(m => m.toLowerCase().startsWith('user:') || m.toLowerCase().startsWith('you:'));

  const msgCount = userMessages.length;
  // Sort by length to find strongest/weakest simple heuristic
  const sortedByLength = [...userMessages].sort((a, b) => b.length - a.length);

  const strongestArg = sortedByLength.length > 0 ? sortedByLength[0].replace(/^(User|You):\s*/i, '') : "No arguments presented.";
  const weakestArg = sortedByLength.length > 0 ? sortedByLength[sortedByLength.length - 1].replace(/^(User|You):\s*/i, '') : "No arguments presented.";

  let score = 5;
  if (msgCount > 3) score += 2;
  const avgLen = userMessages.reduce((sum, m) => sum + m.length, 0) / (msgCount || 1);
  if (avgLen > 50) score += 1;
  if (avgLen > 100) score += 2;
  score = Math.min(10, Math.max(1, score));

  return {
    overallScore: score,
    strongestArgument: `Your most detailed point was: "${strongestArg.substring(0, 100)}..." as it contained the most backing detail.`,
    weakestArgument: `Your briefest point was: "${weakestArg.substring(0, 100)}..." which could be expanded with more evidence.`,
    conclusion: `You presented ${msgCount} arguments. Your debate performance was rated ${score}/10 based on argument depth and engagement. To improve, try to consistently provide detailed evidence.`,
  };
}

const summarizeDebateFlow = ai.defineFlow(
  {
    name: 'summarizeDebateFlow',
    inputSchema: SummarizeDebateInputSchema,
    outputSchema: SummarizeDebateOutputSchema,
  },
  async (input) => {
    // Replaced prompt call with algorithmic calculation
    return calculateDeterministicDebateSummary(input);
  }
);
