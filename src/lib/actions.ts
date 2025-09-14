
'use server';

import { suggestConflictResolutions } from '@/ai/flows/ai-powered-conflict-resolution';
import { processLeaveRequest, type ProcessLeaveRequestInput } from '@/ai/flows/process-leave-request-flow';

export async function getConflictSuggestions(conflicts: string): Promise<string> {
  try {
    const result = await suggestConflictResolutions({ conflicts });
    return result.suggestions;
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    return 'Could not retrieve AI suggestions at this time. Please try again later.';
  }
}

export async function handleLeaveRequestAction(input: ProcessLeaveRequestInput) {
    try {
        const result = await processLeaveRequest(input);
        return result;
    } catch (error) {
        console.error('Error processing leave request:', error);
        return { success: false, message: 'An unexpected server error occurred.' };
    }
}
