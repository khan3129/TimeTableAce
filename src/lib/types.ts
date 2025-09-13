export interface TimetableInput {
  faculties: string[];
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

export type TimetableGrid = (TimetableSlot | null)[][][]; // Day -> Period -> Room

export interface TimetableResult {
  status: 'success';
  timetable: TimetableGrid;
  rooms: string[];
  warnings: string[];
  periodsPerDay: number;
  daysPerWeek: number;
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
