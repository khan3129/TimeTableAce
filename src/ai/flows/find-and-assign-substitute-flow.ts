
'use server';
/**
 * @fileOverview A flow for managing faculty leave requests by finding and assigning a substitute.
 *
 * - findAndAssignSubstitute - Handles finding a substitute and updating the timetable.
 * - FindAndAssignSubstituteInput - The input type for the flow.
 * - FindAndAssignSubstituteOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { getFirestore, collection, getDocs, doc, writeBatch, query, where, Timestamp } from 'firebase/firestore';
import { app } from '@/lib/firebase'; // Use configured app
import type { Faculty, TimetableSlot, FindAndAssignSubstituteInput, FindAndAssignSubstituteOutput } from '@/lib/types';
import { FindAndAssignSubstituteInputSchema, FindAndAssignSubstituteOutputSchema } from '@/lib/types';


const db = getFirestore(app);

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
    const { facultyId, facultyName, subject, day, period } = input;
    const timeSlotKey = `${day}-${period}`;

    // 1. Fetch all faculties
    const facultiesSnapshot = await getDocs(collection(db, "faculties"));
    const allFaculties = facultiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty));
    
    // 2. Fetch the current timetable to check for availability
    const timetableDocRef = doc(db, "timetables", "latest");
    const timetableDoc = await getDocs(query(collection(db, "timetables"), where("__name__", "==", "latest")));
    
    if (timetableDoc.empty) {
        return { success: false, message: "Latest timetable not found." };
    }
    const timetableData = timetableDoc.docs[0].data();
    const timetable = timetableData.timetable as Record<string, (TimetableSlot | null)[][]>;
    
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
            const slot = timetable[batchName][day][period];
            if (slot && slot.faculty === potentialSub.name) {
                isFree = false;
                break;
            }
        }
        if (isFree) {
            substitute = potentialSub;
            break; // Found one
        }
    }

    if (!substitute) {
        return { success: false, message: "No replacement faculty available for this slot." };
    }
    
    // 4. Update timetable and create leave/notification records in a transaction (batch write)
    try {
        const batch = writeBatch(db);

        // Find the original slot to update
        let originalSlot: TimetableSlot | null = null;
        let batchToUpdate: string | null = null;
        for (const batchName in timetable) {
            const slot = timetable[batchName][day][period];
            if (slot && slot.faculty === facultyName) {
                originalSlot = slot;
                batchToUpdate = batchName;
                break;
            }
        }

        if (!originalSlot || !batchToUpdate) {
            return { success: false, message: "Could not find the original class slot to update." };
        }
        
        // Update the faculty in the timetable data object
        timetable[batchToUpdate][day][period]!.faculty = substitute.name;

        // Write the entire updated timetable object back to Firestore
        batch.update(timetableDocRef, { timetable });

        // Create a leave request record
        const leaveRequestRef = doc(collection(db, "leave_requests"));
        batch.set(leaveRequestRef, {
            facultyId,
            facultyName,
            substituteId: substitute.id,
            substituteName: substitute.name,
            subject,
            day,
            period,
            requestedAt: Timestamp.now(),
        });
        
        // Create a notification for the substitute
        const substituteNotificationRef = doc(collection(db, "notifications"));
        batch.set(substituteNotificationRef, {
            userId: substitute.id,
            message: `You have been assigned as a substitute for ${facultyName} for ${subject} on ${timeSlotKey}.`,
            createdAt: Timestamp.now(),
            read: false,
        });

        // Create a notification for admin (using a placeholder admin ID)
        const adminNotificationRef = doc(collection(db, "notifications"));
        batch.set(adminNotificationRef, {
            userId: 'admin_user', // Placeholder for an admin user
            message: `${facultyName} is on leave. ${substitute.name} is substituting.`,
            createdAt: Timestamp.now(),
            read: false,
        });

        await batch.commit();
        
        return { success: true, message: "Substitute assigned successfully.", substituteName: substitute.name };

    } catch (error) {
        console.error("Batch write failed: ", error);
        return { success: false, message: "Failed to update database." };
    }
  }
);
