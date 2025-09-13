import type { TimetableInput, GenerationResult, TimetableGrid } from './types';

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
      message: `Not enough resources. You need to schedule ${totalClassesNeeded} classes, but only have ${totalSlotsAvailable} time slots available across all rooms.`,
    };
  }

  return { isValid: true };
}

export async function generateTimetable(
  input: TimetableInput,
  onProgress: (progress: number) => void
): Promise<GenerationResult> {
  
  onProgress(5);
  await sleep(500);
  const validation = await validateResources(input);
  if (!validation.isValid) {
    return { status: 'error', message: validation.message! };
  }
  onProgress(15);
  await sleep(1000);

  onProgress(30);
  await sleep(1000);
  
  onProgress(60);
  await sleep(1000);

  onProgress(85);
  await sleep(500);

  const success = Math.random() > 0.3; // 70% chance of success

  if (success) {
    const { rooms, periodsPerDay, daysPerWeek, subjects, faculties, batches } = input;
    const timetable: TimetableGrid = Array.from({ length: daysPerWeek }, () =>
      Array.from({ length: periodsPerDay }, () =>
        Array.from({ length: rooms.length }, () => null)
      )
    );
    
    // Simple mock generation logic
    let classCount = 0;
    const totalClasses = subjects.length * batches.length;
    
    for (const batch of batches) {
        for (const subject of subjects) {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 100) { // prevent infinite loops
                const day = Math.floor(Math.random() * daysPerWeek);
                const period = Math.floor(Math.random() * periodsPerDay);
                const roomIndex = Math.floor(Math.random() * rooms.length);

                if (!timetable[day][period][roomIndex]) {
                    const faculty = faculties[Math.floor(Math.random() * faculties.length)];
                    const room = rooms[roomIndex];
                    timetable[day][period][roomIndex] = { subject, faculty, room, batch };
                    placed = true;
                    classCount++;
                }
                attempts++;
            }
        }
    }


    onProgress(100);
    return {
      status: 'success',
      timetable: timetable,
      rooms: input.rooms,
      warnings: classCount > totalClasses ? ["Some batches have extra classes due to random assignment."] : [],
      periodsPerDay: input.periodsPerDay,
      daysPerWeek: input.daysPerWeek,
    };
  } else {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule "History" for "Batch B" due to faculty availability. Professor Jones is already teaching 3 consecutive classes. Unable to find a slot for "Science Lab" which requires a 2-period block in "Lab A".`,
    };
  }
}
