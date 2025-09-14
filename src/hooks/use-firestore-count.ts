import { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export function useFirestoreCount(collectionName: string) {
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const collectionRef = collection(db, collectionName);
    const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
      setCount(snapshot.size);
      setIsLoading(false);
    }, (error) => {
      console.error(`Error fetching count for ${collectionName}:`, error);
      setCount(0);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [collectionName]);

  return { count, isLoading };
}
