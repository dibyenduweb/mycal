'use client';

import { useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, signInWithPopup, GoogleAuthProvider, updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { createUserProfile, getUserProfile, updateUserOnlineStatus } from '@/lib/firestore';
import { useAuthStore } from '@/store';
import type { UserProfile } from '@/types';

const googleProvider = new GoogleAuthProvider();

export function useAuth() {
  const { user, firebaseUser, loading, setUser, setFirebaseUser, setLoading, reset } = useAuthStore();
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setFirebaseUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
        });

        // Get or create user profile
        let profile = await getUserProfile(firebaseUser.uid);
        if (!profile) {
          const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User';
          await createUserProfile({
            uid: firebaseUser.uid,
            name: displayName,
            email: firebaseUser.email || '',
            photoURL: firebaseUser.photoURL,
          });
          profile = await getUserProfile(firebaseUser.uid);
        }

        if (profile) {
          setUser(profile);
          await updateUserOnlineStatus(profile.uid, true);
        }
      } else {
        setUser(null);
        setFirebaseUser(null);
      }
      setLoading(false);
    });

    unsubscribeRef.current = unsubscribe;
    return () => {
      unsubscribe();
    };
  }, [setUser, setFirebaseUser, setLoading]);

  // Update online status on unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (user) {
        // Use sendBeacon for reliable delivery
        const data = JSON.stringify({ uid: user.uid, online: false });
        navigator.sendBeacon('/api/presence', data);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (user) {
        updateUserOnlineStatus(user.uid, false);
      }
    };
  }, [user]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    await createUserProfile({
      uid: result.user.uid,
      name,
      email,
      photoURL: result.user.photoURL,
    });
    return result.user;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    let profile = await getUserProfile(result.user.uid);
    if (!profile) {
      await createUserProfile({
        uid: result.user.uid,
        name: result.user.displayName || 'User',
        email: result.user.email || '',
        photoURL: result.user.photoURL,
      });
    }
    return result.user;
  }, []);

  const signOut = useCallback(async () => {
    if (user) {
      await updateUserOnlineStatus(user.uid, false);
    }
    await firebaseSignOut(auth);
    reset();
  }, [user, reset]);

  return {
    user,
    firebaseUser,
    loading,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    signOut,
  };
}
