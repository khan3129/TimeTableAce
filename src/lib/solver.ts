
import type { TimetableInput, GenerationResult, TimetableGrid, TimetableSlot } from './types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function validateResources(input: TimetableInput): Promise<{ isValid: boolean; message?: string }> {
  const { subjects, batches, rooms, periodsPerDay, daysPerWeek, faculties } = input;

  if (!subjects.length || !batches.length || !rooms.length || !faculties.length) {
    return { 
        isValid: false, 
        message: "Please ensure you have added at least one faculty, room, batch, and subject in the management sections before generating a timetable." 
    };
  }

  const totalClassesNeeded = subjects.length * batches.length;
  const totalSlotsAvailable = periodsPerDay * daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough time slots available. You need to schedule ${totalClassesNeeded} classes, but only have ${totalSlotsAvailable} slots available in the week. The current solver only supports one class per period across the entire institution.`,
    };
  }
  
  return { isValid: true };
}

export async function generateTimetable(
  input: TimetableInput,
  onProgress: (progress: number) => void
): Promise<GenerationResult> {
  
  onProgress(5);
  await sleep(200);

  const validation = await validateResources(input);
  if (!validation.isValid) {
    return { status: 'error', message: validation.message! };
  }
  onProgress(15);
  await sleep(500);

  const { rooms, periodsPerDay, daysPerWeek, subjects, faculties, batches } = input;

  // Initialize a 2D timetable grid: Day -> Period -> Slot
  const timetable: TimetableGrid = Array.from({ length: daysPerWeek }, () =>
    Array.from({ length: periodsPerDay }, () => null)
  );
  
  // Create a list of all classes that need to be scheduled
  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      // Simple faculty assignment - find any available faculty. A more complex solver would check preferences.
      const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    });
  });

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;
  let availableRooms = [...rooms];

  // Systematically fill the timetable
  for (let day = 0; day < daysPerWeek; day++) {
    for (let period = 0; period < periodsPerDay; period++) {
      if (classesToSchedule.length === 0) break;

      const classInfo = classesToSchedule.shift()!; // Take the next class to schedule
      
      // Assign a room. If we run out, cycle through them. This is a simplification.
      if (availableRooms.length === 0) {
        availableRooms = [...rooms];
      }
      const room = availableRooms.shift()!;

      timetable[day][period] = {
        ...classInfo,
        room: room,
      };

      scheduledClassCount++;
      onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
      await sleep(50);
    }
    if (classesToSchedule.length === 0) break;
  }


  if (classesToSchedule.length > 0) {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule ${classesToSchedule.length} class(es). The simple scheduler could not find a placement.`,
    };
  }

  onProgress(100);
  return {
    status: 'success',
    timetable: timetable,
    rooms: input.rooms,
    warnings: [], // Warnings for free periods are not applicable in this simple model
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
  };
}
