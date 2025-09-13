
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

  // Each batch needs each subject taught once per week.
  const totalClassesNeeded = subjects.length * batches.length;
  const totalSlotsAvailable = rooms.length * periodsPerDay * daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough time slots available. You need to schedule ${totalClassesNeeded} classes, but only have ${totalSlotsAvailable} slots across all rooms. Consider adding more rooms or increasing school hours.`,
    };
  }
  
  // Check if it's possible to have at least one free period per day per batch
  const maxClassesPerDay = periodsPerDay -1;
  const maxTotalClassesPossible = batches.length * daysPerWeek * maxClassesPerDay;
  if (totalClassesNeeded > maxTotalClassesPossible) {
    return {
        isValid: false,
        message: `Cannot guarantee one free period per day for all batches. Required classes (${totalClassesNeeded}) exceed available teaching slots (${maxTotalClassesPossible}) while leaving one period free.`
    }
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

  // Initialize grid
  const timetable: TimetableGrid = Array.from({ length: daysPerWeek }, () =>
    Array.from({ length: periodsPerDay }, () =>
      Array.from({ length: rooms.length }, () => null)
    )
  );
  
  // Create a list of all classes that need to be scheduled
  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      // Simple faculty assignment: first available. A real system would use subject expertise.
      const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    });
  });

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;

  for (let classInfo of classesToSchedule) {
    let placed = false;
    // Iterate through every possible slot to find a place for the class
    for (let day = 0; day < daysPerWeek; day++) {
      for (let period = 0; period < periodsPerDay; period++) {
        
        // --- CHECK CONSTRAINTS for this [day, period] slot ---
        let facultyIsBusy = false;
        let batchIsBusy = false;

        // Check all rooms in this time slot
        for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
            const slot = timetable[day][period][roomIndex];
            if (slot) {
                if (slot.faculty === classInfo.faculty) {
                    facultyIsBusy = true;
                }
                if (slot.batch === classInfo.batch) {
                    batchIsBusy = true;
                }
            }
        }
        
        if (facultyIsBusy || batchIsBusy) {
            continue; // Cannot place in this [day, period], try next period
        }

        // --- FIND AN EMPTY ROOM ---
        for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
          if (timetable[day][period][roomIndex] === null) {
            // Found a valid slot! Place the class.
            timetable[day][period][roomIndex] = {
              ...classInfo,
              room: rooms[roomIndex],
            };
            placed = true;
            break; // Exit room loop
          }
        }
        
        if (placed) break; // Exit period loop
      }
      if (placed) break; // Exit day loop
    }

    if (placed) {
        scheduledClassCount++;
        onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
        await sleep(50);
    }
  }

  const warnings: string[] = [];

  // Post-generation check for free periods
  for(const batch of batches) {
      for(let day = 0; day < daysPerWeek; day++) {
          let periodsWithClass = 0;
          for(let period = 0; period < periodsPerDay; period++) {
              let batchHasClassThisPeriod = false;
              for(let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
                  if(timetable[day][period][roomIndex]?.batch === batch) {
                      batchHasClassThisPeriod = true;
                      break;
                  }
              }
              if(batchHasClassThisPeriod) {
                  periodsWithClass++;
              }
          }
          if (periodsWithClass > periodsPerDay - 1) {
              warnings.push(`Could not guarantee a free period for ${batch} on ${daysOfWeek[day]}.`);
          }
      }
  }

  if (scheduledClassCount < totalClasses) {
    const unscheduledCount = totalClasses - scheduledClassCount;
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule ${unscheduledCount} class(es) due to resource constraints. There were not enough available slots where both a faculty and a batch were free at the same time.`,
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
