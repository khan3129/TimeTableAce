
'use server';
/**
 * @fileOverview A flow for managing faculty leave requests by finding and assigning a substitute.
 *
 * - findAndAssignSubstitute - Handles finding a substitute and updating the timetable.
 * - FindAndAssignSubstituteInput - The input type for the flow.
 * - FindAndAssignSubstituteOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Faculty, TimetableSlot, FindAndAssignSubstituteInput, FindAndAssignSubstituteOutput } from '@/lib/types';
import { FindAndAssignSubstituteInputSchema, FindAndAssignSubstituteOutputSchema } from '@/lib/types';

// Robust Firebase Admin SDK initialization
function getDb() {
    if (getApps().length === 0) {
        try {
            initializeApp({
                credential: applicationDefault(),
                projectId: process.env.GCLOUD_PROJECT,
            });
        } catch (e: any) {
            console.error("Firebase Admin SDK Initialization Error:", e.stack);
            throw new Error('Could not initialize Firebase Admin SDK. Please check server logs for details.');
        }
    }
    return getFirestore();
}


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
    let db;
    try {
        db = getDb();
    } catch (error: any) {
        console.error("Failed to connect to Firestore:", error);
        return { success: false, message: 'Authentication error: Could not connect to the database. Please run "gcloud auth application-default login" and restart the server.' };
    }
    
    try {
        // 1. Fetch all faculties
        const facultiesSnapshot = await db.collection("faculties").get();
        const allFaculties = facultiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty));
        
        // 2. Fetch the current timetable to check for availability
        const timetableDocRef = db.collection("timetables").doc("latest");
        const timetableDoc = await timetableDocRef.get();
        
        if (!timetableDoc.exists) {
            return { success: false, message: "Latest timetable not found." };
        }
        const timetableData = timetableDoc.data()!;
        const timetable = timetableData.timetable as Record<string, Record<string, (TimetableSlot | null)[]>>;
        
        // 3. Find a potential substitute
        let substitute: Faculty | null = null;
        for (const potentialSub of allFaculties) {
            // Rule 1: Cannot be the same person
            if (potentialSub.id === facultyId) continue;
            // Rule 2: Must be qualified for the subject
            if (!potentialSub.subjects.includes(subject)) continue;

            // Rule 3: Must be free at that time slot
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
            break; // Found one
        }

        if (!substitute) {
            return { success: false, message: "No replacement faculty available for this slot." };
        }
        
        // 4. Return the substitute details. The calling flow will handle the database transaction.
        return { 
            success: true, 
            message: "Substitute found successfully.", 
            substituteId: substitute.id, 
            substituteName: substitute.name 
        };

    } catch (error: any) {
        console.error("Error during substitute search: ", error);
        if (error.code === 'permission-denied' || (error.message && error.message.includes('permission-denied')) || (error.message && error.message.includes('Could not refresh access token'))) {
            return { success: false, message: 'Authentication error: Could not connect to the database. Please run "gcloud auth application-default login" and restart the server.' };
        }
        return { success: false, message: "A database error occurred while searching for a substitute." };
    }
  }
);
