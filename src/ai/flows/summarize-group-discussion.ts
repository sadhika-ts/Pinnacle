'use server';
/**
 * @fileOverview This file defines a Genkit flow for summarizing a group discussion and scoring a user's performance.
 *
 * - summarizeGroupDiscussion - A function that provides a summary and scores.
 * - SummarizeGroupDiscussionInput - The input type for the function.
 * - SummarizeGroupDiscussionOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeGroupDiscussionInputSchema = z.object({
  topic: z.string().describe('The topic of the discussion.'),
  conversationHistory: z.string().describe('The entire history of the conversation, with messages prefixed by sender (e.g., "You: ...", "Alice: ...").'),
});
export type SummarizeGroupDiscussionInput = z.infer<typeof SummarizeGroupDiscussionInputSchema>;

const SummarizeGroupDiscussionOutputSchema = z.object({
  collaborationScore: z.number().describe("A score from 1-10 on the user's ability to collaborate, build on others' ideas, and foster a positive environment."),
  relevanceScore: z.number().describe("A score from 1-10 on how well the user stayed on topic."),
  impactScore: z.number().describe("A score from 1-10 on the user's overall impact on the discussion."),
  overallScore: z.number().describe("An average of the other scores, from 1-10."),
  strengths: z.string().describe("An analysis of the user's main strengths in the discussion."),
  weaknesses: z.string().describe("An analysis of the user's main weaknesses or areas for improvement."),
  summary: z.string().describe("A concluding summary of the user's performance and key takeaways."),
});
export type SummarizeGroupDiscussionOutput = z.infer<typeof SummarizeGroupDiscussionOutputSchema>;

export async function summarizeGroupDiscussion(input: SummarizeGroupDiscussionInput): Promise<SummarizeGroupDiscussionOutput> {
  return summarizeGroupDiscussionFlow(input);
}

// Deterministic algorithm for summarizing WITHOUT LLM prompting
function calculateDeterministicSummary(input: SummarizeGroupDiscussionInput): SummarizeGroupDiscussionOutput {
  const lines = input.conversationHistory.split('\n');
  const userMessages = lines
    .filter(l => l.startsWith('You: '))
    .map(l => l.replace('You: ', ''));

  const msgCount = userMessages.length;
  const wordCount = userMessages.join(' ').split(' ').length;
  const avgLength = msgCount > 0 ? wordCount / msgCount : 0;

  // Collaboration: Rewards questions (?) and agreement words
  let collaborationScore = 5;
  if (userMessages.some(l => l.includes('?'))) collaborationScore += 2;
  const agreeWords = ['agree', 'interest', 'point', 'yes', 'think'];
  if (userMessages.some(l => agreeWords.some(w => l.toLowerCase().includes(w)))) collaborationScore += 2;
  if (msgCount > 2) collaborationScore += 1;
  collaborationScore = Math.min(10, Math.max(1, collaborationScore));

  // Relevance: Rewards mentioning topic keywords and reasonable length
  let relevanceScore = 6;
  const topicWords = input.topic.split(' ').filter(w => w.length > 4);
  const mentionsTopic = topicWords.some(w => userMessages.some(l => l.toLowerCase().includes(w.toLowerCase())));
  if (mentionsTopic) relevanceScore += 2;
  if (avgLength > 10) relevanceScore += 1;
  if (avgLength > 30) relevanceScore += 1;
  relevanceScore = Math.min(10, Math.max(1, relevanceScore));

  // Impact: Rewards volume and length
  let impactScore = 5;
  if (avgLength > 15) impactScore += 2;
  if (msgCount > 4) impactScore += 2;
  if (userMessages.some(l => l.length > 100)) impactScore += 1;
  impactScore = Math.min(10, Math.max(1, impactScore));

  const overallScore = Number(((collaborationScore + relevanceScore + impactScore) / 3).toFixed(1));

  let strengths = "Maintained a presence in the discussion.";
  if (collaborationScore >= 8) strengths = "Excellent active listening and questioning.";
  else if (relevanceScore >= 8) strengths = "Stayed highly focused on the topic.";
  else if (impactScore >= 8) strengths = "Made substantial and detailed points.";

  let weaknesses = "Contributions were brief.";
  if (msgCount < 3) weaknesses = "Low participation frequency.";
  else if (avgLength < 10) weaknesses = "Responses lacked depth.";
  else if (!mentionsTopic) weaknesses = "Could reference the topic more explicitly.";
  else weaknesses = "Could engage more with others' specific points.";

  return {
    collaborationScore,
    relevanceScore,
    impactScore,
    overallScore,
    strengths,
    weaknesses,
    summary: `You sent ${msgCount} messages totaling ${wordCount} words. Your overall engagement level was ${overallScore}/10. Keep practicing to improve consistency.`,
  };
}

const summarizeGroupDiscussionFlow = ai.defineFlow(
  {
    name: 'summarizeGroupDiscussionFlow',
    inputSchema: SummarizeGroupDiscussionInputSchema,
    outputSchema: SummarizeGroupDiscussionOutputSchema,
  },
  async input => {
    // Replaced prompt call with algorithmic calculation
    return calculateDeterministicSummary(input);
  }
);
