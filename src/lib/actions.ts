'use server';

export async function getConflictSuggestions(conflicts: string): Promise<string> {
  try {
    return 'AI suggestions are temporarily unavailable. Please resolve conflicts manually.';
  } catch (error) {
    console.error('Error in getConflictSuggestions:', error);
    return 'Could not retrieve suggestions at this time. Please try again later.';
  }
}