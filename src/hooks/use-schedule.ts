'use client';

import { useCallback } from 'react';
import type { ScheduleItem } from '@/lib/types';
import { useUser } from '@/firebase';
import {
  addDoc,
  collection,
  getFirestore,
  updateDoc,
  doc,
  deleteDoc,
  writeBatch,
  Query,
} from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { format } from 'date-fns';

const isValidDate = (dateString: string) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
};

const formatDate = (dateString: string) => {
    if (isValidDate(dateString)) {
        return format(new Date(dateString), 'yyyy-MM-dd');
    }
    console.warn(`Invalid date detected: ${dateString}. Using today's date.`);
    return format(new Date(), 'yyyy-MM-dd');
};

export const useSchedule = (projectId: string) => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const scheduleQuery = useMemoFirebase(() => {
    if (!user || !projectId) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects',
      projectId,
      'scheduleItems'
    ) as Query<ScheduleItem>;
  }, [user, projectId]);

  const {
    data: tasks,
    isLoading: isScheduleLoading,
    error,
  } = useCollection<ScheduleItem>(scheduleQuery);

  const addTask = useCallback((newTask: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>) => {
    if (!user || !projectId) return;
    const scheduleCollection = collection(getFirestore(), 'companies', user.uid, 'projects', projectId, 'scheduleItems');
    const taskToAdd = { 
      ...newTask, 
      projectId, 
      percentageComplete: 0,
      startDate: formatDate(newTask.startDate),
      finishDate: formatDate(newTask.finishDate)
    };
    addDoc(scheduleCollection, taskToAdd)
      .then(docRef => updateDoc(docRef, { id: docRef.id }))
      .catch(serverError => {
        const contextualError = new FirestorePermissionError({
            path: scheduleCollection.path,
            operation: 'create',
            requestResourceData: taskToAdd,
        });
        errorEmitter.emit('permission-error', contextualError);
    });
  }, [user, projectId]);

  const addMultipleTasks = useCallback(async (newTasks: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>[]) => {
    if (!user || !projectId) return;
    const firestore = getFirestore();
    const scheduleCollection = collection(firestore, 'companies', user.uid, 'projects', projectId, 'scheduleItems');
    const batch = writeBatch(firestore);

    newTasks.forEach(task => {
      const docRef = doc(scheduleCollection);
      const taskToAdd = {
        ...task,
        id: docRef.id,
        projectId,
        percentageComplete: 0,
        startDate: formatDate(task.startDate),
        finishDate: formatDate(task.finishDate)
      };
      batch.set(docRef, taskToAdd);
    });

    try {
        await batch.commit();
    } catch(serverError) {
        const contextualError = new FirestorePermissionError({
            path: scheduleCollection.path,
            operation: 'write',
            requestResourceData: newTasks,
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  }, [user, projectId]);

  const updateTask = useCallback((taskId: string, updates: Partial<ScheduleItem>) => {
    if (!user || !projectId) return;
    const taskRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'scheduleItems', taskId);
    updateDoc(taskRef, updates).catch(serverError => {
        const contextualError = new FirestorePermissionError({
            path: taskRef.path,
            operation: 'update',
            requestResourceData: updates,
        });
        errorEmitter.emit('permission-error', contextualError);
    });
  }, [user, projectId]);

  const deleteTask = useCallback((taskId: string) => {
    if (!user || !projectId) return;
    const taskRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'scheduleItems', taskId);
    deleteDoc(taskRef).catch(serverError => {
        const contextualError = new FirestorePermissionError({
            path: taskRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', contextualError);
    });
  }, [user, projectId]);

  return { tasks: tasks || [], addTask, addMultipleTasks, updateTask, deleteTask, isLoading: isAuthLoading || isScheduleLoading, error };
};