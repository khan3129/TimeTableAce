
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
  const totalSlotsAvailable = rooms.length * periodsPerDay * daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough time slots available. You need to schedule ${totalClassesNeeded} classes, but only have ${totalSlotsAvailable} slots across all rooms. Consider adding more rooms or increasing school hours.`,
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

  const timetable: TimetableGrid = Array.from({ length: daysPerWeek }, () =>
    Array.from({ length: periodsPerDay }, () =>
      Array.from({ length: rooms.length }, () => null)
    )
  );
  
  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    });
  });

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;

  for (let day = 0; day < daysPerWeek; day++) {
    for (let period = 0; period < periodsPerDay; period++) {
      const busyFacultiesInSlot = new Set<string>();
      const busyBatchesInSlot = new Set<string>();

      // Pre-populate busy sets from already scheduled classes in this slot (for robustness)
      for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
        const slot = timetable[day][period][roomIndex];
        if (slot) {
          busyFacultiesInSlot.add(slot.faculty);
          busyBatchesInSlot.add(slot.batch);
        }
      }

      for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
        if (timetable[day][period][roomIndex] !== null) continue; // Slot already filled

        // Find a class that can be scheduled in this slot
        for (let i = 0; i < classesToSchedule.length; i++) {
          const classInfo = classesToSchedule[i];

          if (!busyFacultiesInSlot.has(classInfo.faculty) && !busyBatchesInSlot.has(classInfo.batch)) {
            // Found a valid class for this slot
            timetable[day][period][roomIndex] = {
              ...classInfo,
              room: rooms[roomIndex],
            };
            
            // Mark resources as busy for this slot
            busyFacultiesInSlot.add(classInfo.faculty);
            busyBatchesInSlot.add(classInfo.batch);
            
            // Remove class from the list to be scheduled
            classesToSchedule.splice(i, 1);
            scheduledClassCount++;
            
            onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
            await sleep(10);
            
            break; // Move to the next room
          }
        }
      }
    }
  }

  const warnings: string[] = [];
  for(const batch of batches) {
      for(let day = 0; day < daysPerWeek; day++) {
          let periodsWithClass = 0;
          for(let period = 0; period < periodsPerDay; period++) {
              if (timetable[day][period].some(slot => slot?.batch === batch)) {
                  periodsWithClass++;
              }
          }
          if (periodsWithClass > periodsPerDay - 1 && periodsWithClass === periodsPerDay) {
              warnings.push(`Could not guarantee a free period for ${batch} on ${daysOfWeek[day]}. All periods are scheduled.`);
          }
      }
  }

  if (classesToSchedule.length > 0) {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule ${classesToSchedule.length} class(es) due to resource constraints. There were not enough available slots where both a faculty and a batch were free at the same time.`,
    };
  }

  onProgress(100);
  return {
    status: 'success',
    timetable: timetable,
    rooms: input.rooms,
    warnings: Array.from(new Set(warnings)),
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
  };
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
