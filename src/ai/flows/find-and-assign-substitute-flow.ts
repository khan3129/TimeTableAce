
'use server';
/**
 * @fileOverview A flow for managing faculty leave requests by finding and assigning a substitute.
 *
 * - findAndAssignSubstitute - Handles finding a substitute and updating the timetable.
 * - FindAndAssignSubstituteInput - The input type for the flow.
 * - FindAndAssignSubstituteOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { db } from '@/lib/firebaseAdmin';
import type { Faculty, TimetableSlot, FindAndAssignSubstituteInput, FindAndAssignSubstituteOutput } from '@/lib/types';
import { FindAndAssignSubstituteInputSchema, FindAndAssignSubstituteOutputSchema } from '@/lib/types';


export async function findAndAssignSubstitute(input: FindAndAssignSubstituteInput): Promise<FindAndAssignSubstituteOutput> {
  return findAndAssignSubstituteFlow(input);
}

const findAndAssignSubstituteFlow = ai.defineFlow(
  {
    name: 'findAndAssignSubstituteFlow',
    inputSchema: FindAndAssignSubstituteInputSchema,
    outputSchema: FindAndAssignSubstituteOutputSchema,
  },
  async (input) => {
    const { facultyId, facultyName, subject, day, period, batch } = input;
    
    try {
        const facultiesSnapshot = await db.collection("faculties").get();
        const allFaculties = facultiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty));
        
        const timetableDocRef = db.collection("timetables").doc("latest");
        const timetableDoc = await timetableDocRef.get();
        
        if (!timetableDoc.exists) {
            return { success: false, message: "Latest timetable not found." };
        }
        const timetableData = timetableDoc.data()!;
        const timetable = timetableData.timetable as Record<string, Record<string, (TimetableSlot | null)[]>>;
        
        let substitute: Faculty | null = null;
        for (const potentialSub of allFaculties) {
            if (potentialSub.id === facultyId) continue;
            if (!potentialSub.subjects.includes(subject)) continue;

            let isFree = true;
            for (const batchName in timetable) {
                const daySlots = timetable[batchName]?.[`day${day}`] || [];
                const slot = daySlots[period];
                if (slot && slot.faculty === potentialSub.name) {
                    isFree = false;
                    break;
                }
            }
            if (!isFree) continue;

            substitute = potentialSub;
            break; 
        }

        if (!substitute) {
            return { success: false, message: "No replacement faculty available for this slot." };
        }
        
        return { 
            success: true, 
            message: "Substitute found successfully.", 
            substituteId: substitute.id, 
            substituteName: substitute.name 
        };

    } catch (error: any) {
        console.error("Error during substitute search: ", error);
        return { success: false, message: `A database error occurred while searching for a substitute: ${error.message}` };
    }
  }
);
