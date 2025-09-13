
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

  // Assuming each batch needs each subject once.
  const totalClassesNeeded = subjects.length * batches.length;
  const totalSlotsAvailable = rooms.length * periodsPerDay * daysPerWeek;

  if (totalClassesNeeded > totalSlotsAvailable) {
    return {
      isValid: false,
      message: `Not enough resources. You need to schedule ${totalClassesNeeded} classes, but only have ${totalSlotsAvailable} time slots available across all rooms. Consider adding more rooms or increasing school hours.`,
    };
  }
  
  // Check if it's possible to have one free period per day per batch
  const totalPeriodsForBatches = batches.length * daysPerWeek * (periodsPerDay - 1);
  if (totalClassesNeeded > totalPeriodsForBatches) {
    return {
        isValid: false,
        message: `Cannot schedule one free period per day for all batches. Required classes (${totalClassesNeeded}) exceed available teaching slots (${totalPeriodsForBatches}). Please reduce the number of subjects or batches.`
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
  
  const facultyAvailability: boolean[][] = Array.from({ length: daysPerWeek }, () => 
    Array.from({ length: periodsPerDay }, () => true)
  );

  const batchAvailability: boolean[][] = Array.from({ length: daysPerWeek }, () => 
    Array.from({ length: periodsPerDay }, () => true)
  );

  const warnings: string[] = [];

  // Create a list of all classes to be scheduled
  const classesToSchedule: { subject: string; batch: string }[] = [];
  batches.forEach(batch => {
    subjects.forEach(subject => {
      classesToSchedule.push({ subject, batch });
    });
  });

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;

  // --- Start deterministic scheduling ---
  for (let day = 0; day < daysPerWeek; day++) {
    for (let period = 0; period < periodsPerDay; period++) {
      // Reset availability for each batch for this new slot
      batches.forEach(b => batchAvailability[batches.indexOf(b)][day][period] = true);
      faculties.forEach(f => facultyAvailability[faculties.indexOf(f)][day][period] = true);
      
      // Check existing assignments in this slot to mark batches/faculties as busy
      for (let r = 0; r < rooms.length; r++) {
          const slot = timetable[day][period][r];
          if (slot) {
              batchAvailability[batches.indexOf(slot.batch)][day][period] = false;
              facultyAvailability[faculties.indexOf(slot.faculty)][day][period] = false;
          }
      }

      for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
        if (timetable[day][period][roomIndex] !== null) continue; // Slot already filled

        // Find a class that can be scheduled in this slot
        for (let i = 0; i < classesToSchedule.length; i++) {
          const classInfo = classesToSchedule[i];
          const batchIndex = batches.indexOf(classInfo.batch);
          
          // Use a random faculty for simplicity, but could be based on subject expertise
          const facultyIndex = Math.floor(Math.random() * faculties.length);

          // Check if batch and faculty are free FOR THIS SPECIFIC PERIOD
          if (batchAvailability[batchIndex][day][period] && facultyAvailability[facultyIndex][day][period]) {
            
            // Assign the class
            timetable[day][period][roomIndex] = {
              subject: classInfo.subject,
              faculty: faculties[facultyIndex],
              room: rooms[roomIndex],
              batch: classInfo.batch,
            };

            // Mark batch and faculty as busy for THIS ENTIRE PERIOD across all rooms
            batchAvailability[batchIndex][day][period] = false;
            facultyAvailability[facultyIndex][day][period] = false;

            // Remove class from the list and update progress
            classesToSchedule.splice(i, 1);
            scheduledClassCount++;
            onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
            await sleep(50); // Small delay to visualize progress
            
            break; // Move to the next room
          }
        }
      }
    }
  }

  // Re-check batch availability grid for warnings after scheduling
    const finalBatchAvailability: boolean[][][] = Array.from({ length: batches.length }, () => 
        Array.from({ length: daysPerWeek }, () => 
        Array.from({ length: periodsPerDay }, () => true)
        )
    );

    for (let day = 0; day < daysPerWeek; day++) {
        for (let period = 0; period < periodsPerDay; period++) {
            for (let roomIndex = 0; roomIndex < rooms.length; roomIndex++) {
                const slot = timetable[day][period][roomIndex];
                if (slot) {
                    const batchIndex = batches.indexOf(slot.batch);
                    if (batchIndex !== -1) {
                        finalBatchAvailability[batchIndex][day][period] = false;
                    }
                }
            }
        }
    }


  // Enforce one free period per day
  for(let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      for(let day = 0; day < daysPerWeek; day++) {
          const busyPeriods = finalBatchAvailability[batchIndex][day].filter(isBusy => !isBusy).length;
          if (busyPeriods === periodsPerDay) {
              warnings.push(`Could not guarantee a free period for ${batches[batchIndex]} on one or more days.`);
          }
      }
  }


  if (classesToSchedule.length > 0) {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule ${classesToSchedule.length} classes due to resource constraints. The most common issue was finding available slots where both a faculty and a batch were free. Please review your constraints.`,
    };
  }

  onProgress(100);
  return {
    status: 'success',
    timetable: timetable,
    rooms: input.rooms,
    warnings: Array.from(new Set(warnings)), // Remove duplicate warnings
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
  };
}
