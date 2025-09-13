
import type { TimetableInput, GenerationResult, BatchedTimetable, TimetableSlot } from './types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function validateResources(input: TimetableInput): Promise<{ isValid: boolean; message?: string }> {
  const { subjects, batches, rooms, faculties, daysPerWeek, periodsPerDay } = input;

  if (!subjects.length || !batches.length || !rooms.length || !faculties.length) {
    return { 
        isValid: false, 
        message: "Please ensure you have added at least one faculty, room, batch, and subject in the management sections before generating a timetable." 
    };
  }
  
  // The total number of class slots to fill across all batches
  const totalSlotsToFill = batches.length * daysPerWeek * periodsPerDay;
  // The total capacity of rooms to host classes simultaneously
  const totalRoomCapacity = rooms.length * daysPerWeek * periodsPerDay;

  if (totalSlotsToFill > totalRoomCapacity) {
      return {
          isValid: false,
          message: `Not enough rooms to schedule all classes. You need to fill ${totalSlotsToFill} slots across all batches, but there are only ${totalRoomCapacity} available room slots. Please add more rooms.`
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

  // Initialize an empty timetable for each batch
  const batchedTimetable: BatchedTimetable = {};
  batches.forEach(batch => {
    batchedTimetable[batch] = Array.from({ length: daysPerWeek }, () =>
      Array.from({ length: periodsPerDay }, () => null)
    );
  });

  // Create a list of all classes that need to be scheduled for each batch to fill the timetable
  const classesToSchedule: Omit<TimetableSlot, 'room'>[] = [];
  batches.forEach(batch => {
    const requiredClasses = daysPerWeek * periodsPerDay;
    for (let i = 0; i < requiredClasses; i++) {
        const subject = subjects[i % subjects.length]; // Repeat subjects if needed
        // A simple faculty assignment logic. Could be improved for subject affinity.
        const assignedFaculty = faculties[Math.floor(Math.random() * faculties.length)];
        classesToSchedule.push({ subject, batch, faculty: assignedFaculty });
    }
  });

  // Shuffle for randomness
  classesToSchedule.sort(() => Math.random() - 0.5);

  // Sets to track resource usage in each specific time slot to prevent clashes
  const facultySchedule = new Set<string>(); // "day-period-faculty"
  const roomSchedule = new Set<string>(); // "day-period-room"
  const batchSchedule = new Set<string>(); // "day-period-batch"

  let scheduledClassCount = 0;
  const totalClasses = classesToSchedule.length;
  let unschedulableClasses: Omit<TimetableSlot, 'room'>[] = [];

  for (const classInfo of classesToSchedule) {
    let placed = false;
    // Find an empty slot in this batch's timetable first
    for (let day = 0; day < daysPerWeek; day++) {
        for (let period = 0; period < periodsPerDay; period++) {
            if (batchedTimetable[classInfo.batch][day][period] === null) {
                // Now check for faculty and room clashes at this time
                const facultyKey = `${day}-${period}-${classInfo.faculty}`;
                const batchKey = `${day}-${period}-${classInfo.batch}`;

                if (facultySchedule.has(facultyKey) || batchSchedule.has(batchKey)) {
                    continue; // Conflict for this batch or faculty, try next slot
                }
                
                // Find an available room
                for (const room of rooms) {
                    const roomKey = `${day}-${period}-${room}`;
                    if (!roomSchedule.has(roomKey)) {
                        const slot: TimetableSlot = { ...classInfo, room };
                        batchedTimetable[classInfo.batch][day][period] = slot;

                        // Book the resources for this slot
                        batchSchedule.add(batchKey);
                        facultySchedule.add(facultyKey);
                        roomSchedule.add(roomKey);
                        
                        placed = true;
                        break; // Room found and class placed
                    }
                }
            }
            if (placed) break;
        }
        if (placed) break;
    }

     if (placed) {
        scheduledClassCount++;
        onProgress(15 + Math.floor((scheduledClassCount / totalClasses) * 80));
        await sleep(5);
     } else {
        unschedulableClasses.push(classInfo);
     }
  }
  
  if (scheduledClassCount < totalClasses) {
      onProgress(100);
      return {
          status: 'conflict',
          conflicts: `Could not schedule all classes to create a full timetable due to resource conflicts. ${totalClasses - scheduledClassCount} classes could not be placed. Consider adding more rooms or faculties.`,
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
