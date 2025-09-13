import { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export function useFirestoreCount(collectionName: string) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const collectionRef = collection(db, collectionName);
    const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
      setCount(snapshot.size);
    }, (error) => {
      console.error(`Error fetching count for ${collectionName}:`, error);
      setCount(0);
    });

    return () => unsubscribe();
  }, [collectionName]);

  return count;
}
