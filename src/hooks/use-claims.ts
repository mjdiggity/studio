'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Claim } from '@/lib/types';
import { useUser } from '@/firebase';
import {
  addDoc,
  collection,
  getFirestore,
  updateDoc,
  doc,
  deleteDoc,
  Query,
} from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export const useClaims = (projectId: string) => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const claimsQuery = useMemoFirebase(() => {
    if (!user || !projectId) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects',
      projectId,
      'claims'
    ) as Query<Claim>;
  }, [user, projectId]);

  const {
    data: claims,
    isLoading: isClaimsLoading,
    error,
  } = useCollection<Claim>(claimsQuery);

  const addClaim = useCallback(
    (newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems'>): Promise<Claim | null> => {
      return new Promise(async (resolve) => {
        if (!user || !projectId) {
          console.error('User or project not available to add a claim.');
          resolve(null);
          return;
        }

        const claimsCollection = collection(
          getFirestore(),
          'companies',
          user.uid,
          'projects',
          projectId,
          'claims'
        );

        const currentClaims = claims || [];
        const newClaimNo =
          (currentClaims.length > 0 ? Math.max(...currentClaims.map((c) => c.claimNo)) : 0) + 1;

        const claimToAdd: Omit<Claim, 'id'> = {
          ...newClaimData,
          projectId,
          claimNo: newClaimNo,
          status: 'Draft',
          claimItems: [],
        };

        try {
          const docRef = await addDoc(claimsCollection, claimToAdd);
          const newClaimWithId: Claim = { ...claimToAdd, id: docRef.id };
          updateDoc(docRef, { id: docRef.id }); // Persist the ID back to the document
          resolve(newClaimWithId);
        } catch (serverError) {
          const contextualError = new FirestorePermissionError({
            path: claimsCollection.path,
            operation: 'create',
            requestResourceData: claimToAdd,
          });
          errorEmitter.emit('permission-error', contextualError);
          resolve(null);
        }
      });
    },
    [user, projectId, claims]
  );


  const updateClaim = useCallback((claimId: string, updates: Partial<Claim>) => {
    if (!user || !projectId) {
      console.error('User or project not available to update a claim.');
      return;
    }
    const claimRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'claims', claimId);
    
    updateDoc(claimRef, updates)
      .catch(serverError => {
          const contextualError = new FirestorePermissionError({
              path: claimRef.path,
              operation: 'update',
              requestResourceData: updates,
          });
          errorEmitter.emit('permission-error', contextualError);
      });
  }, [user, projectId]);

  const deleteClaim = useCallback((claimId: string) => {
    if (!user || !projectId) {
      console.error('User or project not available to delete a claim.');
      return;
    }
    const claimRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'claims', claimId);
    
    deleteDoc(claimRef)
      .catch(serverError => {
          const contextualError = new FirestorePermissionError({
              path: claimRef.path,
              operation: 'delete',
          });
          errorEmitter.emit('permission-error', contextualError);
      });
  }, [user, projectId]);

  return { claims: claims || [], addClaim, updateClaim, deleteClaim, isLoading: isAuthLoading || isClaimsLoading, error };
};