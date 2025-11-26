'use client';
import {
  Auth,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  signInAnonymously(authInstance).catch((error) => {
    // Although onAuthStateChanged handles UI, we can log specific sign-in errors
    console.error('Anonymous sign-in error:', error);
  });
}

/** Initiate email/password sign-up. */
export function initiateEmailSignUp(
  authInstance: Auth,
  email: string,
  password: string
): Promise<void> {
  const firestore = getFirestore(authInstance.app);

  return new Promise((resolve, reject) => {
    createUserWithEmailAndPassword(authInstance, email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        const companyId = user.uid;
        const companyRef = doc(firestore, 'companies', companyId);

        const newCompany = {
          id: companyId,
          name: `${email.split('@')[0]}'s Company`,
          members: {
            [user.uid]: 'owner',
          },
        };

        setDoc(companyRef, newCompany)
          .then(() => {
            // Company created, auth state listener will handle UI
            resolve();
          })
          .catch((error) => {
            const contextualError = new FirestorePermissionError({
              path: companyRef.path,
              operation: 'create',
              requestResourceData: newCompany,
            });
            errorEmitter.emit('permission-error', contextualError);
            reject(contextualError);
          });
      })
      .catch((error) => {
        console.error('Error during sign up:', error);
        reject(error);
      });
  });
}

/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(
  authInstance: Auth,
  email: string,
  password: string
): Promise<void> {
    return new Promise((resolve, reject) => {
        signInWithEmailAndPassword(authInstance, email, password)
            .then(() => {
                resolve();
            })
            .catch((error) => {
                console.error('Email sign-in error:', error);
                reject(error);
            });
    });
}
