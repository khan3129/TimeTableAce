
'use server';

import { suggestConflictResolutions } from '@/ai/flows/ai-powered-conflict-resolution';
import { findAndAssignSubstitute, type FindAndAssignSubstituteInput } from '@/ai/flows/find-and-assign-substitute-flow';

export async function getConflictSuggestions(conflicts: string): Promise<string> {
  try {
    const result = await suggestConflictResolutions({ conflicts });
    return result.suggestions;
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    return 'Could not retrieve AI suggestions at this time. Please try again later.';
  }
}

export async function requestLeaveAndAssignSubstitute(input: FindAndAssignSubstituteInput) {
    try {
        const result = await findAndAssignSubstitute(input);
        return result;
    } catch (error) {
        console.error('Error processing leave request:', error);
        return { success: false, message: 'An unexpected server error occurred.' };
    }
}
