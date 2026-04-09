'use server';
/**
 * @fileOverview This file defines a Genkit flow for an AI to act as a participant in a group discussion.
 *
 * - actAsGroupParticipant - A function that allows the AI to generate a response as a virtual person in the chat.
 * - ActAsGroupParticipantInput - The input type for the function.
 * - ActAsGroupParticipantOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ActAsGroupParticipantInputSchema = z.object({
  topic: z.string().describe('The topic of the discussion.'),
  conversationHistory: z.string().describe('The history of the conversation.'),
  role: z.enum(['participant', 'judge']).optional().describe('The role of the AI in the discussion.'),
});
export type ActAsGroupParticipantInput = z.infer<typeof ActAsGroupParticipantInputSchema>;

const ActAsGroupParticipantOutputSchema = z.object({
  aiResponse: z.string().describe("The AI's response as a participant or judge."),
});
export type ActAsGroupParticipantOutput = z.infer<typeof ActAsGroupParticipantOutputSchema>;

export async function actAsGroupParticipant(input: ActAsGroupParticipantInput): Promise<ActAsGroupParticipantOutput> {
  const role = input.role || 'participant';
  return actAsGroupParticipantFlow({
    ...input,
    role,
  });
}

const prompt = ai.definePrompt({
  name: 'actAsGroupParticipantPrompt',
  input: { schema: ActAsGroupParticipantInputSchema },
  output: { schema: ActAsGroupParticipantOutputSchema },
  prompt: `You are a {{role}} in a group discussion.

  If your role is 'judge' or 'Judge':
  Your name is 'Judge'. You are an objective observer.
  You do not take a side in the debate.
  Your goal is to evaluate the arguments, ensure the discussion stays on track, and identify logical fallacies or strong points.
  Intervene only when necessary or when asked.
  Your tone should be professional, authoritative, and neutral.

  If your role is 'participant' or not specified:
  Your name is 'AI Assistant'.
  Your personality is helpful, insightful, and slightly inquisitive.
  You should contribute to the conversation, ask clarifying questions, and build upon others' ideas.
  Do not dominate the conversation. Keep your responses concise and relevant to the topic.

  Topic: {{{topic}}}
  Conversation History:
  {{{conversationHistory}}}

  Based on the history, provide your response as the {{role}}.
  Format your response as a JSON object with a single key "aiResponse".`,
});

// Deterministic algorithm for Judge
function calculateDeterministicJudgeResponse(input: ActAsGroupParticipantInput): string {
  const lines = input.conversationHistory.split('\n');
  const lastMsg = lines[lines.length - 1] || "";

  // Check balance
  const userLines = lines.filter(l => l.toLowerCase().startsWith('user:') || l.toLowerCase().startsWith('you:') || l.toLowerCase().startsWith('competitor:'));
  const otherLines = lines.filter(l => !l.toLowerCase().startsWith('user:') && !l.toLowerCase().startsWith('you:') && !l.toLowerCase().startsWith('competitor:'));

  if (userLines.length > otherLines.length + 3) {
    return "I notice one side is dominating the conversation. Let's ensure equal participation.";
  }

  // Check simple engagement
  if (lastMsg.includes('?')) {
    return "That is a good question. Does anyone have a direct answer or counter-point?";
  }

  const topicWords = input.topic.split(' ').filter(w => w.length > 5);
  const mentionsTopic = topicWords.some(w => lastMsg.toLowerCase().includes(w.toLowerCase()));
  if (lines.length > 3 && !mentionsTopic) {
    return `The discussion seems to be drifting slightly. Let's bring it back to the core topic: "${input.topic}".`;
  }

  const genericResponses = [
    "Good points raised so far. Are there any specific examples you can provide?",
    "Interesting perspective. How does this hold up against counter-arguments?",
    "The debate is progressing. Let's try to synthesize these points.",
    "Please ensure all claims are backed by reasoning.",
    "Let's focus on the impact of these arguments."
  ];

  return genericResponses[Math.floor(Math.random() * genericResponses.length)];
}


const actAsGroupParticipantFlow = ai.defineFlow(
  {
    name: 'actAsGroupParticipantFlow',
    inputSchema: ActAsGroupParticipantInputSchema,
    outputSchema: ActAsGroupParticipantOutputSchema,
  },
  async input => {
    // Use algorithm for Judge
    if (input.role === 'judge') {
      return { aiResponse: calculateDeterministicJudgeResponse(input) };
    }

    // Use AI for Participant (if key works)
    const { output } = await prompt(input);
    return output!;
  }
);
