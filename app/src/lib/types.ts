
import { z } from 'zod';
import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'Admin' | 'Faculty';
}

export interface TimetableInput {
  faculties: Faculty[];
  rooms: Room[];
  batches: Batch[];
  subjects: Subject[];
  periodsPerDay: number;
  daysPerWeek: number;
}

export interface TimetableSlot {
  subject: string;
  faculty: string;
  room: string;
  batch: string;
  day: number;
  period: number;
}

// Day -> Period -> Slot - This structure is created by the solver
export type TimetableGrid = (TimetableSlot | null)[][]; 

// BatchName -> TimetableGrid - This structure is created by the solver
export type BatchedTimetable = Record<string, TimetableGrid>;

// A Timetable from Firestore is structured as BatchName -> { day0: [...], day1: [...] }
// This is the source of truth for all components reading from the DB.
export type FirestoreTimetable = Record<string, Record<string, (TimetableSlot | null)[]>>;


export interface TimetableResult {
  status: 'success';
  timetable: BatchedTimetable; // The solver outputs this structure
  warnings: string[];
  periodsPerDay: number;
  daysPerWeek: number;
  batches: string[];
}

export interface TimetableConflict {
  status: 'conflict';
  conflicts: string;
}

export interface TimetableError {
    status: 'error';
    message: string;
}

export type GenerationResult = TimetableResult | TimetableConflict | TimetableError;

export interface Faculty {
  id: string;
  name: string;
  email: string;
  subjects: string[];
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  type: "Lecture Hall" | "Lab" | "Auditorium" | "Seminar Room";
}

export interface Batch {
  id: string;
  name: string;
  strength: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
}

export interface LeaveRequest {
    id: string;
    facultyId: string;
    facultyName: string;
    subject: string;
    batch: string;
    day: number;
    period: number;
    requestedAt: Timestamp;
    status: 'pending' | 'approved' | 'rejected';
    substituteId?: string;
    substituteName?: string;
}

// Schema and types for the findAndAssignSubstitute flow
export const FindAndAssignSubstituteInputSchema = z.object({
  facultyId: z.string().describe("The ID of the faculty member requesting leave."),
  facultyName: z.string().describe("The name of the faculty member requesting leave."),
  subject: z.string().describe("The subject of the class that needs a substitute."),
  day: z.number().describe("The day index of the class (0 for Monday, etc.)."),
  period: z.number().describe("The period index of the class."),
  batch: z.string().describe("The batch for which the substitute is needed."),
});
export type FindAndAssignSubstituteInput = z.infer<typeof FindAndAssignSubstituteInputSchema>;

export const FindAndAssignSubstituteOutputSchema = z.object({
  success: z.boolean().describe("Whether the operation was successful."),
  message: z.string().describe("A message detailing the outcome."),
  substituteId: z.string().optional().describe("The ID of the assigned substitute faculty."),
  substituteName: z.string().optional().describe("The name of the assigned substitute faculty."),
});
export type FindAndAssignSubstituteOutput = z.infer<typeof FindAndAssignSubstituteOutputSchema>;

// Schema and types for the admin approval flow
export const ProcessLeaveRequestInputSchema = z.object({
    leaveRequestId: z.string(),
    action: z.enum(['approve', 'reject']),
});
export type ProcessLeaveRequestInput = z.infer<typeof ProcessLeaveRequestInputSchema>;

export const ProcessLeaveRequestOutputSchema = z.object({
    success: z.boolean(),
    message: z.string(),
});
export type ProcessLeaveRequestOutput = z.infer<typeof ProcessLeaveRequestOutputSchema>;
