
"use client";

import { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';
import { useToast } from './use-toast';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (!authUser) {
        // If user logs out, reset state and finish loading
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (user === null && !loading) {
      // If auth state is confirmed to be logged out, no need to do anything else.
      return;
    }

    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      const unsubscribeFirestore = onSnapshot(userDocRef, 
        (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as UserProfile;
            setUserRole(userData.role);
          } else {
            setUserRole(null);
          }
          setLoading(false); // Finish loading ONLY after getting the role
        }, 
        (error) => {
          console.error("Firestore permission error:", error);
          if (error.code === 'permission-denied') {
            toast({
              title: "Login Failed",
              description: "Your account may not have the required permissions.",
              variant: "destructive",
            });
            auth.signOut();
          }
          setUserRole(null);
          setLoading(false);
        }
      );
      return () => unsubscribeFirestore();
    }
  }, [user, loading, toast]);

  return { user, userRole, loading };
}
