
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
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import type { Faculty, TimetableSlot, FindAndAssignSubstituteInput, FindAndAssignSubstituteOutput } from '@/lib/types';
import { FindAndAssignSubstituteInputSchema, FindAndAssignSubstituteOutputSchema } from '@/lib/types';

// Initialize Firebase Admin SDK for server-side access
let app: App;
if (!getApps().length) {
    app = initializeApp({
        credential: applicationDefault(),
        projectId: process.env.GCLOUD_PROJECT,
    });
} else {
    app = getApps()[0];
}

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
        
        // 4. Update timetable and create leave/notification records in a transaction (batch write)
        const batch = db.batch();

        // Find the original slot to update
        let originalSlot: TimetableSlot | null = null;
        let batchToUpdate: string | null = null;
        for (const batchName in timetable) {
            const daySlots = timetable[batchName]?.[`day${day}`] || [];
            const slot = daySlots[period];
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
        timetable[batchToUpdate][`day${day}`]![period]!.faculty = substitute.name;

        // Write the entire updated timetable object back to Firestore
        batch.update(timetableDocRef, { timetable });

        // Create a leave request record
        const leaveRequestRef = db.collection("leave_requests").doc();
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
        const substituteNotificationRef = db.collection("notifications").doc();
        batch.set(substituteNotificationRef, {
            userId: substitute.id,
            message: `You have been assigned as a substitute for ${facultyName} for ${subject} on Day ${day + 1}, Period ${period + 1}.`,
            createdAt: Timestamp.now(),
            read: false,
        });

        // Create a notification for admin (using a placeholder admin ID)
        const adminNotificationRef = db.collection("notifications").doc();
        batch.set(adminNotificationRef, {
            userId: 'admin_user', // Placeholder for an admin user
            message: `${facultyName} is on leave. ${substitute.name} is substituting.`,
            createdAt: Timestamp.now(),
            read: false,
        });

        await batch.commit();
        
        return { success: true, message: "Substitute assigned successfully.", substituteName: substitute.name };

    } catch (error) {
        console.error("Error during substitute assignment transaction: ", error);
        // Provide a clear error message if the database is unreachable
        if (error instanceof Error && 'code' in error && (error as any).code === 'unavailable') {
             return { success: false, message: "Cannot connect to database. Please check your internet or Firebase config." };
        }
        return { success: false, message: "A database error occurred while assigning the substitute." };
    }
  }
);
