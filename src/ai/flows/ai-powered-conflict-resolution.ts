'use server';
/**
 * @fileOverview An AI agent for providing conflict resolution suggestions for timetable generation.
 *
 * - suggestConflictResolutions - A function that suggests ways to resolve timetable conflicts.
 * - ConflictResolutionInput - The input type for the suggestConflictResolutions function.
 * - ConflictResolutionOutput - The return type for the suggestConflictResolutions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ConflictResolutionInputSchema = z.object({
  conflicts: z
    .string()
    .describe(
      'A description of the conflicts encountered during timetable generation.'
    ),
});
export type ConflictResolutionInput = z.infer<typeof ConflictResolutionInputSchema>;

const ConflictResolutionOutputSchema = z.object({
  suggestions: z
    .string()
    .describe(
      'AI-powered suggestions on how to resolve the timetable conflicts.'
    ),
});
export type ConflictResolutionOutput = z.infer<typeof ConflictResolutionOutputSchema>;

export async function suggestConflictResolutions(
  input: ConflictResolutionInput
): Promise<ConflictResolutionOutput> {
  return conflictResolutionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'conflictResolutionPrompt',
  input: {schema: ConflictResolutionInputSchema},
  output: {schema: ConflictResolutionOutputSchema},
  prompt: `You are a helpful assistant that suggests ways to resolve conflicts encountered during timetable generation.

  Given the following description of conflicts, provide actionable suggestions on how to resolve them.
  The suggestions should be specific and practical, such as reducing the maximum class load per day, creating an additional room, or splitting existing shifts.

  Conflicts: {{{conflicts}}}
  `,
});

const conflictResolutionFlow = ai.defineFlow(
  {
    name: 'conflictResolutionFlow',
    inputSchema: ConflictResolutionInputSchema,
    outputSchema: ConflictResolutionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
