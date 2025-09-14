
"use client";

import { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';
import { useToast } from './use-toast';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      setLoading(true); // Reset loading state on auth change
      setUser(authUser);
      if (!authUser) {
        setUserRole(null);
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      const unsubscribeFirestore = onSnapshot(userDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as UserProfile;
            setUserProfile(userData);
            setUserRole(userData.role);
          } else {
            // User exists in Auth, but not in Firestore users collection yet.
            // This can happen during registration. Let's not set role to null immediately.
            // The registration page will create this doc.
          }
          setLoading(false); // Done loading after we have a user and have checked for their role doc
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
          setUserProfile(null);
          setLoading(false);
        }
      );
      return () => unsubscribeFirestore();
    }
  }, [user, toast]);

  return { user, userRole, loading, userProfile };
}
