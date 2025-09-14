
import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Room, TimetableSlot, FirestoreTimetable } from '@/lib/types';

export interface RoomUtilizationData {
  name: string;
  usage: number;
}

export function useRoomUtilization() {
  const [utilizationData, setUtilizationData] = useState<RoomUtilizationData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubRooms = onSnapshot(collection(db, 'rooms'), (roomSnapshot) => {
      const rooms = roomSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      
      const unsubTimetable = onSnapshot(doc(db, 'timetables', 'latest'), (timetableSnapshot) => {
        if (!timetableSnapshot.exists() || !timetableSnapshot.data()) {
          // If no timetable, utilization is 0 for all
          const data = rooms.map(r => ({ name: r.name, usage: 0 }));
          setUtilizationData(data);
          setIsLoading(false);
          return;
        }

        const timetableData = timetableSnapshot.data();
        const timetable = (timetableData?.timetable as FirestoreTimetable) || {};
        const daysPerWeek = timetableData?.daysPerWeek || 5;
        const periodsPerDay = timetableData?.periodsPerDay || 6;
        const totalSlotsPerRoom = daysPerWeek * periodsPerDay;

        if (totalSlotsPerRoom === 0) {
            setIsLoading(false);
            setUtilizationData([]);
            return;
        }
        
        const utilizationMap = new Map<string, number>();
        rooms.forEach(r => utilizationMap.set(r.name, 0));
        
        for (const batchName in timetable) {
            const gridByDay = timetable[batchName];
            for (const dayKey in gridByDay) {
                const daySlots = gridByDay[dayKey];
                daySlots.forEach(slot => {
                    if (slot && slot.room) {
                        utilizationMap.set(slot.room, (utilizationMap.get(slot.room) || 0) + 1);
                    }
                })
            }
        }
        
        const data = Array.from(utilizationMap.entries()).map(([name, usedSlots]) => ({
            name,
            usage: Math.round((usedSlots / totalSlotsPerRoom) * 100)
        }));

        setUtilizationData(data);
        setIsLoading(false);

      }, (error) => {
        console.error("Error fetching timetable for utilization:", error);
        setIsLoading(false);
      });

      return () => unsubTimetable();
    }, (error) => {
      console.error("Error fetching rooms for utilization:", error);
      setIsLoading(false);
    });

    return () => unsubRooms();
  }, []);

  return { utilizationData, isLoading };
}
