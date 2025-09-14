
'use server';
/**
 * @fileOverview A flow for admins to process faculty leave requests.
 *
 * - processLeaveRequest - Handles approving or rejecting leave requests.
 * - ProcessLeaveRequestInput - The input type for the flow.
 * - ProcessLeaveRequestOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { findAndAssignSubstitute } from './find-and-assign-substitute-flow';
import { ProcessLeaveRequestInputSchema, ProcessLeaveRequestOutputSchema, type LeaveRequest, type TimetableSlot } from '@/lib/types';
import {cloneDeep} from 'lodash';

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


export async function processLeaveRequest(input: z.infer<typeof ProcessLeaveRequestInputSchema>): Promise<z.infer<typeof ProcessLeaveRequestOutputSchema>> {
    return processLeaveRequestFlow(input);
}

const processLeaveRequestFlow = ai.defineFlow(
    {
        name: 'processLeaveRequestFlow',
        inputSchema: ProcessLeaveRequestInputSchema,
        outputSchema: ProcessLeaveRequestOutputSchema,
    },
    async ({ leaveRequestId, action }) => {
        let db;
        try {
            db = getDb();
        } catch (error: any) {
            console.error("Failed to connect to Firestore:", error);
            return { success: false, message: 'Authentication error: Could not connect to the database. Please run "gcloud auth application-default login" and restart the server.' };
        }
        
        const leaveRequestRef = db.collection("leave_requests").doc(leaveRequestId);
        
        try {
            const leaveRequestDoc = await leaveRequestRef.get();
            if (!leaveRequestDoc.exists) {
                return { success: false, message: "Leave request not found." };
            }
            const leaveRequest = leaveRequestDoc.data() as LeaveRequest;

            if (action === 'reject') {
                await leaveRequestRef.update({ status: 'rejected' });
                // TODO: Optionally send a notification to the faculty
                return { success: true, message: "Leave request rejected." };
            }

            // --- Approval Logic ---
            if (action === 'approve') {
                // 1. Find a substitute using the other flow
                const substituteResult = await findAndAssignSubstitute({
                    facultyId: leaveRequest.facultyId,
                    facultyName: leaveRequest.facultyName,
                    subject: leaveRequest.subject,
                    day: leaveRequest.day,
                    period: leaveRequest.period,
                    batch: leaveRequest.batch,
                });

                if (!substituteResult.success || !substituteResult.substituteName || !substituteResult.substituteId) {
                    return { success: false, message: substituteResult.message };
                }

                // 2. If substitute found, update timetable and leave request in a transaction
                const timetableRef = db.collection("timetables").doc("latest");
                
                await db.runTransaction(async (transaction) => {
                    const timetableDoc = await transaction.get(timetableRef);
                    if (!timetableDoc.exists) {
                        throw new Error("Latest timetable not found during transaction.");
                    }
                    
                    const timetableData = timetableDoc.data()!;
                    const originalTimetable = timetableData.timetable as Record<string, Record<string, (TimetableSlot | null)[]>>;
                    const newTimetable = cloneDeep(originalTimetable);
                    
                    const dayKey = `day${leaveRequest.day}`;
                    
                    if (!newTimetable[leaveRequest.batch] || !newTimetable[leaveRequest.batch][dayKey]) {
                        throw new Error(`Timetable structure is missing for batch '${leaveRequest.batch}' on '${dayKey}'.`);
                    }
                    
                    const daySlots = newTimetable[leaveRequest.batch][dayKey];

                    if (!daySlots || leaveRequest.period >= daySlots.length || !daySlots[leaveRequest.period]) {
                         throw new Error(`Timetable slot for batch ${leaveRequest.batch} on Day ${leaveRequest.day + 1}, Period ${leaveRequest.period + 1} could not be found or is empty.`);
                    }
                    
                    const slotToUpdate = daySlots[leaveRequest.period]!;

                    if (slotToUpdate.faculty !== leaveRequest.facultyName) {
                         throw new Error(`Timetable slot faculty mismatch. Expected '${leaveRequest.facultyName}' but found '${slotToUpdate.faculty}'.`);
                    }
                    
                    slotToUpdate.faculty = substituteResult.substituteName!;
                    
                    transaction.update(timetableRef, { timetable: newTimetable });
                    
                    transaction.update(leaveRequestRef, {
                        status: 'approved',
                        substituteId: substituteResult.substituteId,
                        substituteName: substituteResult.substituteName,
                    });
                    
                    const substituteNotificationRef = db.collection("notifications").doc();
                    transaction.set(substituteNotificationRef, {
                        userId: substituteResult.substituteId,
                        message: `You have been assigned as a substitute for ${leaveRequest.facultyName} for ${leaveRequest.subject} on Day ${leaveRequest.day + 1}, Period ${leaveRequest.period + 1}.`,
                        createdAt: Timestamp.now(),
                        read: false,
                    });
                });
                
                return { success: true, message: `Leave approved. ${substituteResult.substituteName} assigned.` };
            }
            
            return { success: false, message: "Invalid action." };

        } catch (error: any) {
            console.error("Error processing leave request:", error);
            
            if (error.code === 'permission-denied' || (error.message && error.message.includes('permission-denied')) || (error.message && error.message.includes('Could not refresh access token'))) {
                 return { success: false, message: 'Authentication error: Could not connect to the database. Please run "gcloud auth application-default login" in your terminal and restart the server.' };
            }
            
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            return { success: false, message: `Transaction failed: ${errorMessage}` };
        }
    }
);
