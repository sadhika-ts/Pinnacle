import { genkit } from 'genkit';
import { openAI } from '@genkit-ai/compat-oai';

export const ai = genkit({
  plugins: [
    openAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: 'https://api.x.ai/v1',
    }),
  ],
  model: 'openai/grok-beta',
});

async function main() {
  try {
    const response = await ai.generate('hello');
    console.log(response.text);
  } catch (err) {
    console.error(err);
  }
}
main();
