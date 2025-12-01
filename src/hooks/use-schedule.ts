'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ScheduleItem } from '@/lib/types';
import { format } from 'date-fns';

const isValidDate = (dateString: string) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

const formatDate = (dateString: string) => {
    if (isValidDate(dateString)) {
        return format(new Date(dateString), 'yyyy-MM-dd');
    }
    console.warn(`Invalid date detected: ${dateString}. Using today's date.`);
    return format(new Date(), 'yyyy-MM-dd');
}

type ScheduleStore = {
  [projectId: string]: ScheduleItem[];
};

const scheduleMemoryState: ScheduleStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistSchedule = (projectId: string, tasks: ScheduleItem[]) => {
  scheduleMemoryState[projectId] = tasks;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`schedule_${projectId}`, JSON.stringify(tasks));
    } catch (error) {
      console.error('Error saving schedule to localStorage', error);
    }
  }
  notifyListeners();
};

export const useSchedule = (projectId: string) => {
  const [tasks, setTasks] = useState<ScheduleItem[]>(() => {
    if (scheduleMemoryState[projectId]) return scheduleMemoryState[projectId];
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`schedule_${projectId}`);
        const loadedTasks = savedItems ? JSON.parse(savedItems) : [];
        scheduleMemoryState[projectId] = loadedTasks;
        return loadedTasks;
      } catch (error) {
        console.error('Error reading schedule from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
    const listener = () => {
      setTasks(scheduleMemoryState[projectId] || []);
    };
    listeners.add(listener);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `schedule_${projectId}`) {
        try {
          const savedItems = localStorage.getItem(`schedule_${projectId}`);
          const newTasks = savedItems ? JSON.parse(savedItems) : [];
          scheduleMemoryState[projectId] = newTasks;
          listener();
        } catch (error) {
          console.error('Error reading schedule from storage event', error);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addTask = useCallback((newTask: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>) => {
    const currentTasks = scheduleMemoryState[projectId] || [];
    const taskToAdd = { 
      ...newTask, 
      id: `task-${Date.now()}`, 
      projectId, 
      percentageComplete: 0,
      startDate: formatDate(newTask.startDate),
      finishDate: formatDate(newTask.finishDate)
    };
    updateAndPersistSchedule(projectId, [...currentTasks, taskToAdd]);
  }, [projectId]);

  const addMultipleTasks = useCallback((newTasks: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>[]) => {
    const currentTasks = scheduleMemoryState[projectId] || [];
    const tasksToAdd = newTasks.map(task => ({
      ...task,
      id: `task-${Date.now()}-${Math.random()}`,
      projectId,
      percentageComplete: 0,
      startDate: formatDate(task.startDate),
      finishDate: formatDate(task.finishDate)
    }));
    updateAndPersistSchedule(projectId, [...currentTasks, ...tasksToAdd]);
  }, [projectId]);

  const updateTask = useCallback((taskId: string, updates: Partial<ScheduleItem>) => {
    const currentTasks = scheduleMemoryState[projectId] || [];
    const updatedTasks = currentTasks.map((task) =>
      task.id === taskId ? { ...task, ...updates } : task
    );
    updateAndPersistSchedule(projectId, updatedTasks);
  }, [projectId]);

  const deleteTask = useCallback((taskId: string) => {
    const currentTasks = scheduleMemoryState[projectId] || [];
    const updatedTasks = currentTasks.filter((task) => task.id !== taskId);
    updateAndPersistSchedule(projectId, updatedTasks);
  }, [projectId]);

  return { tasks, addTask, addMultipleTasks, updateTask, deleteTask, isLoading };
};
