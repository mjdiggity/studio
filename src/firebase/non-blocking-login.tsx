'use client';
import {
  Auth, // Import Auth type for type hinting
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
  signInAnonymously(authInstance);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(
  authInstance: Auth,
  email: string,
  password: string
): void {
  // CRITICAL: Call createUserWithEmailAndPassword directly.
  createUserWithEmailAndPassword(authInstance, email, password)
    .then((userCredential) => {
      // User created, now create their company document.
      const user = userCredential.user;
      const firestore = getFirestore(authInstance.app);
      
      // Use the UID as the company ID for simplicity
      const companyId = user.uid;
      const companyRef = doc(firestore, 'companies', companyId);

      const newCompany = {
        id: companyId,
        name: `${email.split('@')[0]}'s Company`, // Example name
        members: {
          [user.uid]: 'owner', // Assign the creating user as owner
        },
      };

      // Set the company document. This is also non-blocking.
      setDoc(companyRef, newCompany);
    })
    .catch((error) => {
      // The onAuthStateChanged listener will handle UI updates,
      // but we should still log signup-specific errors.
      console.error('Error during sign up:', error);
    });
}

/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(
  authInstance: Auth,
  email: string,
  password: string
): void {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
  signInWithEmailAndPassword(authInstance, email, password);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}