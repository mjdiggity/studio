'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Variation } from '@/lib/types';
import { useUser } from '@/firebase';
import {
  addDoc,
  collection,
  getFirestore,
  updateDoc,
  doc,
  Query,
} from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export const useVariations = (projectId: string) => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const variationsQuery = useMemoFirebase(() => {
    if (!user || !projectId) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects',
      projectId,
      'variations'
    ) as Query<Variation>;
  }, [user, projectId]);

  const {
    data: variations,
    isLoading: isVariationsLoading,
    error,
  } = useCollection<Variation>(variationsQuery);

  const addVariation = useCallback(
    (newVariationData: Omit<Variation, 'id' | 'projectId'>) => {
      if (!user || !projectId) {
        console.error('User or project not available to add a variation.');
        return;
      }
      const companyId = user.uid;
      const variationsCollection = collection(
        getFirestore(),
        'companies',
        companyId,
        'projects',
        projectId,
        'variations'
      );
      
      const variationToAdd = {
        ...newVariationData,
        projectId,
      };

      addDoc(variationsCollection, variationToAdd)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: variationsCollection.path,
                operation: 'create',
                requestResourceData: variationToAdd,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId]
  );

  const updateVariation = useCallback(
    (variationId: string, updatedData: Partial<Variation>) => {
       if (!user || !projectId) {
        console.error('User or project not available to update a variation.');
        return;
      }
      const variationRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'variations', variationId);
      
      updateDoc(variationRef, updatedData)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: variationRef.path,
                operation: 'update',
                requestResourceData: updatedData,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId]
  );


  return { variations: variations || [], addVariation, updateVariation, isLoading: isAuthLoading || isVariationsLoading, error };
};
