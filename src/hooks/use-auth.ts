
"use client";

import { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';
import { toast } from './use-toast';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (!authUser) {
        // If user is logged out, clear role and stop loading.
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    let unsubscribeFirestore: (() => void) | null = null;
    
    if (user) {
      // If we have a user object, start listening to their role document.
      const userDocRef = doc(db, 'users', user.uid);
      unsubscribeFirestore = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data() as UserProfile;
          setUserRole(userData.role);
        } else {
          // User doc doesn't exist yet, this can happen during signup.
          setUserRole(null);
        }
        // We are done loading only after we've checked for the role.
        setLoading(false);
      }, (error) => {
        console.error("Firestore permission error:", error);
         // This is the critical part: handle permission denied error.
        if (error.code === 'permission-denied') {
            toast({
                title: "Login Failed",
                description: "Your account may not have the required permissions.",
                variant: "destructive",
            });
            // Log the user out to prevent being stuck.
            auth.signOut();
        }
        setUserRole(null);
        setLoading(false);
      });
      
    } else {
       // No user, not loading.
       if (loading) setLoading(false);
    }
    
    // Cleanup function
    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, [user, loading]);

  return { user, userRole, loading };
}
