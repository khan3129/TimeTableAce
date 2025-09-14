
import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Faculty, TimetableSlot, FirestoreTimetable } from '@/lib/types';

export interface FacultyWorkloadData {
  name: string;
  workload: number;
}

export function useFacultyWorkload() {
  const [workloadData, setWorkloadData] = useState<FacultyWorkloadData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubFaculties = onSnapshot(collection(db, 'faculties'), (facultySnapshot) => {
      const faculties = facultySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty));
      
      const unsubTimetable = onSnapshot(doc(db, 'timetables', 'latest'), (timetableSnapshot) => {
        if (!timetableSnapshot.exists()) {
          // If no timetable, workload is 0 for all
          const data = faculties.map(f => ({ name: f.name, workload: 0 }));
          setWorkloadData(data);
          setIsLoading(false);
          return;
        }

        const timetable = timetableSnapshot.data()?.timetable as FirestoreTimetable || {};
        
        const workloadMap = new Map<string, number>();
        faculties.forEach(f => workloadMap.set(f.name, 0));

        // Iterate through each batch's timetable
        for (const batchName in timetable) {
          const gridByDay = timetable[batchName]; // This is an object like { day0: [...], day1: [...] }
          // The error was here: gridByDay is not an array. We need to iterate over its values.
          for (const dayKey in gridByDay) {
            const daySlots = gridByDay[dayKey];
            daySlots.forEach(slot => {
              if (slot && slot.faculty) {
                workloadMap.set(slot.faculty, (workloadMap.get(slot.faculty) || 0) + 1);
              }
            });
          }
        }
        
        const data = Array.from(workloadMap.entries()).map(([name, workload]) => ({
            name: name.split(' ').slice(0, 2).join(' '), // Shorten name for chart
            workload 
        }));

        setWorkloadData(data);
        setIsLoading(false);
      }, (error) => {
        console.error("Error fetching timetable for workload:", error);
        setIsLoading(false);
      });

      return () => unsubTimetable();
    }, (error) => {
      console.error("Error fetching faculties for workload:", error);
      setIsLoading(false);
    });

    return () => unsubFaculties();
  }, []);

  return { workloadData, isLoading };
}
