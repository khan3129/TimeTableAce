
"use client";

import { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (!authUser) {
        // If user is logged out, stop loading.
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (user) {
      // If we have a user object, start listening to their role document.
      const userDocRef = doc(db, 'users', user.uid);
      const unsubscribeFirestore = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data() as UserProfile;
          setUserRole(userData.role);
        } else {
          // User doc doesn't exist, maybe it's being created.
          setUserRole(null);
        }
        // We are done loading only after we've checked for the role.
        setLoading(false);
      }, (error) => {
        console.error("Error fetching user role:", error);
        setUserRole(null);
        setLoading(false);
      });
      
      return () => unsubscribeFirestore();
    } else {
      // If there's no user, we might still be in the initial auth check.
      // The onAuthStateChanged listener above will set loading to false if authUser is null.
    }
  }, [user]);

  return { user, userRole, loading };
}
