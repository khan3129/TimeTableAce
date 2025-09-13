
import type { TimetableInput, GenerationResult, BatchedTimetable, TimetableSlot, Faculty } from './types';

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

  // Check if there is at least one faculty for each subject
  for (const subject of subjects) {
      const canTeach = faculties.some(f => f.subjects.includes(subject));
      if (!canTeach) {
          return {
              isValid: false,
              message: `No faculty available to teach ${subject}. Please assign a faculty to this subject.`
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

  const totalSlotsToFill = batches.length * daysPerWeek * periodsPerDay;
  let filledSlots = 0;

  // Track scheduled counts for each subject per batch to ensure fair distribution
  const subjectScheduleCount: Record<string, Record<string, number>> = {};
  batches.forEach(batch => {
    subjectScheduleCount[batch] = {};
    subjects.forEach(subject => {
      subjectScheduleCount[batch][subject] = 0;
    });
  });
  
  const facultyMap = new Map<string, Faculty>(faculties.map(f => [f.name, f]));


  // Main scheduling loop
  for (let day = 0; day < daysPerWeek; day++) {
    for (let period = 0; period < periodsPerDay; period++) {
      // Sets to track resource usage in this specific time slot to prevent clashes
      const facultyBusyInSlot = new Set<string>();
      const roomsUsedInSlot = new Set<string>();

      for (const batch of batches) {
         if (batchedTimetable[batch][day][period]) continue; // Slot is already filled

        // Find the least scheduled subject for this batch that can be taught
        let assignedSubject = null;
        const sortedSubjects = subjects.sort((a, b) => subjectScheduleCount[batch][a] - subjectScheduleCount[batch][b]);

        for(const subject of sortedSubjects) {
            // Find a qualified faculty who is free in this slot
            const availableFaculty = faculties.find(f => 
                f.subjects.includes(subject) && !facultyBusyInSlot.has(f.name)
            );
            if(availableFaculty){
                assignedSubject = subject;
                break;
            }
        }

        if(!assignedSubject){
            continue; // Could not find a subject with an available qualified teacher
        }

        // Find a qualified and available faculty for this subject
        const qualifiedFaculties = faculties.filter(f => f.subjects.includes(assignedSubject!) && !facultyBusyInSlot.has(f.name));
        const availableFaculty = qualifiedFaculties[0]; // Pick the first one
        if (!availableFaculty) continue;

        // Find a room that is free in this slot
        const availableRoom = rooms.find(r => !roomsUsedInSlot.has(r));
        if (!availableRoom) continue; // No room available for this batch in this slot

        // If we found resources, schedule the class
        const slot: TimetableSlot = {
          subject: assignedSubject,
          faculty: availableFaculty.name,
          room: availableRoom,
          batch
        };

        batchedTimetable[batch][day][period] = slot;

        // Mark resources as used for this day/period
        facultyBusyInSlot.add(availableFaculty.name);
        roomsUsedInSlot.add(availableRoom);
        subjectScheduleCount[batch][assignedSubject]++;
        filledSlots++;

        onProgress(15 + Math.floor((filledSlots / totalSlotsToFill) * 80));
        await sleep(1);
      }
    }
  }

  if (filledSlots < totalSlotsToFill) {
    onProgress(100);
    return {
      status: 'conflict',
      conflicts: `Could not schedule all classes to create a full timetable due to resource conflicts. ${totalSlotsToFill - filledSlots} classes could not be placed. Consider adding more rooms or faculties, or check faculty subject assignments.`,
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
