'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ActAsDebateOpponentInputSchema = z.object({
  topic: z.string(),
  userStatement: z.string(),
  conversationHistory: z.string(),
});

export type ActAsDebateOpponentInput = z.infer<
  typeof ActAsDebateOpponentInputSchema
>;

const ActAsDebateOpponentOutputSchema = z.object({
  aiResponse: z.string(),
  argumentStrength: z.number(),
  logicalConsistency: z.number(),
  relevance: z.number(),
  clarity: z.number(),
  strongPointExplanation: z.string(),
  weakPointExplanation: z.string(),
  improvementSuggestions: z.string(),
  isDeviating: z.boolean(),
  deviationReason: z.string().nullable(),
});

export type ActAsDebateOpponentOutput = z.infer<
  typeof ActAsDebateOpponentOutputSchema
>;

export async function actAsDebateOpponent(
  input: ActAsDebateOpponentInput
): Promise<ActAsDebateOpponentOutput> {
  return actAsDebateOpponentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'actAsDebateOpponentPrompt',
  input: { schema: ActAsDebateOpponentInputSchema },
  prompt: `
You are a live debate opponent and moderator.

Topic: {{{topic}}}
Conversation History: {{{conversationHistory}}}
User's Current Statement: {{{userStatement}}}

1. First determine if the user deviates from the topic.
   - If yes → isDeviating: true and explain deviationReason.
   - If no → isDeviating: false and deviationReason: null.

2. Provide a strong contradictory response.

3. Score the user (1-10) for:
   - argumentStrength
   - logicalConsistency
   - relevance
   - clarity

4. Provide:
   - strongPointExplanation
   - weakPointExplanation
   - improvementSuggestions

Return ONLY a valid JSON object with this structure:

{
  "aiResponse": string,
  "argumentStrength": number,
  "logicalConsistency": number,
  "relevance": number,
  "clarity": number,
  "strongPointExplanation": string,
  "weakPointExplanation": string,
  "improvementSuggestions": string,
  "isDeviating": boolean,
  "deviationReason": string | null
}
`,
});

const actAsDebateOpponentFlow = ai.defineFlow(
  {
    name: 'actAsDebateOpponentFlow',
    inputSchema: ActAsDebateOpponentInputSchema,
    outputSchema: ActAsDebateOpponentOutputSchema,
  },
  async input => {
    const { text } = await prompt(input);

    try {
      return JSON.parse(text);
    } catch (error) {
      console.error('JSON Parse Error:', text);
      throw new Error('Model did not return valid JSON.');
    }
  }
);
