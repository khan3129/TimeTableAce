

export interface TimetableInput {
  faculties: Faculty[];
  rooms: string[];
  batches: string[];
  subjects: string[];
  periodsPerDay: number;
  daysPerWeek: number;
}

export interface TimetableSlot {
  subject: string;
  faculty: string;
  room: string;
  batch: string;
}

// Day -> Period -> Slot
export type TimetableGrid = (TimetableSlot | null)[][]; 

// BatchName -> TimetableGrid
export type BatchedTimetable = Record<string, TimetableGrid>;


export interface TimetableResult {
  status: 'success';
  timetable: BatchedTimetable;
  rooms: string[];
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
