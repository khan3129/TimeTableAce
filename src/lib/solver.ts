
import type { TimetableInput, GenerationResult, BatchedTimetable, TimetableSlot } from './types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function validateResources(input: TimetableInput): Promise<{ isValid: boolean; message?: string }> {
  const { subjects, batches, rooms, faculties } = input;

  if (!subjects.length || !batches.length || !rooms.length || !faculties.length) {
    return { 
        isValid: false, 
        message: "Please ensure you have added at least one faculty, room, batch, and subject in the management sections before generating a timetable." 
    };
  }
  
  const totalClassesNeeded = subjects.length * batches.length;
  const totalSlotsAvailable = rooms.length * input.periodsPerDay * input.daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough rooms or time slots. You need to schedule ${totalClassesNeeded} classes, but there are only ${totalSlotsAvailable} available slots in total across all rooms. Please reduce subjects/batches or add more rooms.`,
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

  const batchedTimetable: BatchedTimetable = {};
  batches.forEach(batch => {
      batchedTimetable[batch] = Array.from({ length: daysPerWeek }, () =>
      Array.from({ length: periodsPerDay }, () => null)
    );
  });

  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    });
  });

  classesToSchedule.sort(() => Math.random() - 0.5);

  const facultySchedule = new Set<string>(); // "day-period-faculty"
  const roomSchedule = new Set<string>(); // "day-period-room"
  const batchSchedule = new Set<string>(); // "day-period-batch"

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;

  for (const classInfo of classesToSchedule) {
    let placed = false;
    for (let day = 0; day < daysPerWeek; day++) {
      for (let period = 0; period < periodsPerDay; period++) {
        const batchKey = `${day}-${period}-${classInfo.batch}`;
        if (batchSchedule.has(batchKey)) continue;

        const facultyKey = `${day}-${period}-${classInfo.faculty}`;
        if (facultySchedule.has(facultyKey)) continue;

        for (const room of rooms) {
          const roomKey = `${day}-${period}-${room}`;
          if (!roomSchedule.has(roomKey)) {
            const slot: TimetableSlot = { ...classInfo, room };
            batchedTimetable[classInfo.batch][day][period] = slot;

            batchSchedule.add(batchKey);
            facultySchedule.add(facultyKey);
            roomSchedule.add(roomKey);
            
            placed = true;
            break; 
          }
        }
        if (placed) break;
      }
      if (placed) break;
    }
     if (placed) {
        scheduledClassCount++;
        onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
        await sleep(20);
     }
  }

  if (scheduledClassCount < totalClasses) {
      onProgress(100);
      return {
          status: 'conflict',
          conflicts: `Could not schedule all classes due to resource conflicts. ${totalClasses - scheduledClassCount} out of ${totalClasses} classes could not be placed. Try adding more rooms or adjusting constraints.`,
      };
  }

  onProgress(100);
  return {
    status: 'success',
    timetable: batchedTimetable,
    rooms: input.rooms,
    warnings: [],
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
    batches: input.batches,
  };
}
