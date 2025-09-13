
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
  
  // Calculate total classes needed for all batches
  const totalClassesNeeded = subjects.length * batches.length;
  // Total available slots in the simplified 2D grid
  const totalSlotsAvailable = periodsPerDay * daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough time slots available for the 'one class per period' rule. You need to schedule ${totalClassesNeeded} classes for all batches, but there are only ${totalSlotsAvailable} time slots in the week. Please reduce the number of subjects/batches or increase the periods/days.`,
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
  
  // Create a list of all classes that need to be scheduled for all batches
  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      // Find a faculty who can teach the subject - simplified logic
      const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    });
  });

  // Shuffle classes to get a different layout each time
  classesToSchedule.sort(() => Math.random() - 0.5);

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;
  
  // Systematically fill the timetable, one class per period
  for (let day = 0; day < daysPerWeek; day++) {
    for (let period = 0; period < periodsPerDay; period++) {
      if (classesToSchedule.length > 0) {
        const classInfo = classesToSchedule.shift()!;
        
        // Assign the first available room (as only one class happens at a time)
        const room = rooms[0];

        timetable[day][period] = {
          ...classInfo,
          room: room,
        };

        scheduledClassCount++;
        onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
        await sleep(50);
      }
    }
  }

  if (classesToSchedule.length > 0) {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `An unexpected error occurred. Could not schedule ${classesToSchedule.length} class(es) despite passing validation.`,
    };
  }

  onProgress(100);
  return {
    status: 'success',
    timetable: timetable,
    rooms: input.rooms, // Pass all rooms for consistency, though only one is used per slot
    warnings: [],
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
  };
}
