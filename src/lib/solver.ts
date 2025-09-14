
import type { TimetableInput, GenerationResult, BatchedTimetable, TimetableSlot, Faculty, Subject, Batch, Room } from './types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function validateResources(input: TimetableInput): Promise<{ isValid: boolean; message?: string }> {
  const { subjects, batches, rooms, faculties } = input;

  if (!subjects.length || !batches.length || !rooms.length || !faculties.length) {
    return {
      isValid: false,
      message: "Please ensure you have added at least one faculty, room, batch, and subject in the management sections before generating a timetable."
    };
  }

  const facultyWithSubjects = faculties.filter(f => f.subjects && f.subjects.length > 0);
  if (facultyWithSubjects.length === 0) {
      return {
          isValid: false,
          message: "No faculties have assigned subjects. Please edit your faculties and assign subjects to them."
      }
  }

  for (const subject of subjects) {
      const canTeach = faculties.some(f => f.subjects.includes(subject.name));
      if (!canTeach) {
          return {
              isValid: false,
              message: `No faculty available to teach ${subject.name}. Please assign a faculty to this subject.`
          }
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
  onProgress(10);
  await sleep(200);

  const { rooms, periodsPerDay, daysPerWeek, subjects, faculties, batches } = input;
  
  // Initialize an empty timetable for each batch
  const batchedTimetable: BatchedTimetable = {};
  batches.forEach(batch => {
    batchedTimetable[batch.name] = Array.from({ length: daysPerWeek }, () =>
      Array.from({ length: periodsPerDay }, () => null)
    );
  });
  
  // State tracking: key format is 'day-period'
  const facultySchedule = new Map<string, Set<string>>(); // facultyName -> Set<day-period>
  const roomSchedule = new Map<string, Set<string>>();    // roomName -> Set<day-period>
  const batchSchedule = new Map<string, Set<string>>();   // batchName -> Set<day-period>

  faculties.forEach(f => facultySchedule.set(f.name, new Set()));
  rooms.forEach(r => roomSchedule.set(r.name, new Set()));
  batches.forEach(b => batchSchedule.set(b.name, new Set()));

  // Create a list of classes to be scheduled for each batch, ensuring full coverage
  const classesToSchedule: { batch: Batch; subject: Subject }[] = [];
  const totalSlotsPerBatch = daysPerWeek * periodsPerDay;
  batches.forEach(batch => {
    let classCount = 0;
    while (classCount < totalSlotsPerBatch) {
      for (const subject of subjects) {
        if (classCount < totalSlotsPerBatch) {
          classesToSchedule.push({ batch, subject });
          classCount++;
        }
      }
    }
  });

  const totalClasses = classesToSchedule.length;
  let scheduledClasses = 0;
  
  onProgress(20);
  await sleep(200);

  const solve = (classIndex: number): boolean => {
    if (classIndex >= totalClasses) {
      return true; // All classes scheduled
    }

    const { batch, subject } = classesToSchedule[classIndex];

    for (let day = 0; day < daysPerWeek; day++) {
      for (let period = 0; period < periodsPerDay; period++) {
        const timeSlotKey = `${day}-${period}`;

        // Check if batch is already busy
        if (batchSchedule.get(batch.name)?.has(timeSlotKey)) {
          continue;
        }

        // Find available faculty for this subject and slot
        const availableFaculties = faculties.filter(f => 
          f.subjects.includes(subject.name) && 
          !facultySchedule.get(f.name)?.has(timeSlotKey)
        );
        if (availableFaculties.length === 0) continue;

        // Find available room for this slot
        const availableRooms = rooms.filter(r => 
          !roomSchedule.get(r.name)?.has(timeSlotKey)
        );
        if (availableRooms.length === 0) continue;
        
        const faculty = availableFaculties[0];
        const room = availableRooms[0];
        
        // --- Place ---
        const slot: TimetableSlot = { subject: subject.name, faculty: faculty.name, room: room.name, batch: batch.name, day, period };
        batchedTimetable[batch.name][day][period] = slot;
        facultySchedule.get(faculty.name)!.add(timeSlotKey);
        roomSchedule.get(room.name)!.add(timeSlotKey);
        batchSchedule.get(batch.name)!.add(timeSlotKey);
        
        scheduledClasses++;
        onProgress(20 + Math.floor((scheduledClasses / totalClasses) * 80));

        // Recurse
        if (solve(classIndex + 1)) {
          return true;
        }

        // --- Backtrack ---
        batchedTimetable[batch.name][day][period] = null;
        facultySchedule.get(faculty.name)!.delete(timeSlotKey);
        roomSchedule.get(room.name)!.delete(timeSlotKey);
        batchSchedule.get(batch.name)!.delete(timeSlotKey);
        scheduledClasses--;
        onProgress(20 + Math.floor((scheduledClasses / totalClasses) * 80));
      }
    }

    return false; // Could not place this class
  };

  const success = solve(0);

  onProgress(100);

  if (!success) {
    const unscheduledCount = totalClasses - scheduledClasses;
    return {
      status: 'conflict',
      conflicts: `Could not schedule all classes to create a full timetable due to resource conflicts. ${unscheduledCount} classes could not be placed. Consider adding more rooms or faculties, or reducing the number of periods/days.`,
    };
  }

  return {
    status: 'success',
    timetable: batchedTimetable,
    warnings: [],
    periodsPerDay: input.periodsPerDay,
    daysPerWeek: input.daysPerWeek,
    batches: input.batches.map(b => b.name),
  };
}
