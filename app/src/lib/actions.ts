
'use server';

import { suggestConflictResolutions } from '@/ai/flows/ai-powered-conflict-resolution';

export async function getConflictSuggestions(conflicts: string): Promise<string> {
  try {
    const result = await suggestConflictResolutions({ conflicts });
    return result.suggestions;
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    return 'Could not retrieve AI suggestions at this time. Please try again later.';
  }
}
