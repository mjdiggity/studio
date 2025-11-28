'use client';

import { useState, useEffect } from 'react';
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


export const useSchedule = (projectId: string) => {
  const [tasks, setTasks] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`schedule_${projectId}`);
        if (savedItems) {
          setTasks(JSON.parse(savedItems));
        } else {
          const initialTasks: ScheduleItem[] = [];
          setTasks(initialTasks);
          localStorage.setItem(`schedule_${projectId}`, JSON.stringify(initialTasks));
        }
      } catch (error) {
        console.error('Error reading schedule from localStorage', error);
        setTasks([]);
      } finally {
        setIsLoading(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(`schedule_${projectId}`, JSON.stringify(tasks));
      } catch (error) {
        console.error('Error saving schedule to localStorage', error);
      }
    }
  }, [tasks, projectId, isLoading]);


  const addTask = (newTask: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>) => {
    setTasks((prev) => [
      ...prev,
      { 
          ...newTask, 
          id: `task-${Date.now()}`, 
          projectId, 
          percentageComplete: 0,
          startDate: formatDate(newTask.startDate),
          finishDate: formatDate(newTask.finishDate)
      },
    ]);
  };

  const addMultipleTasks = (newTasks: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>[]) => {
    const tasksToAdd = newTasks.map(task => ({
      ...task,
      id: `task-${Date.now()}-${Math.random()}`,
      projectId,
      percentageComplete: 0,
      startDate: formatDate(task.startDate),
      finishDate: formatDate(task.finishDate)
    }));
    setTasks(prev => [...prev, ...tasksToAdd]);
  }

  const updateTask = (taskId: string, updates: Partial<ScheduleItem>) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, ...updates } : task
      )
    );
  };

  const deleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  };

  return { tasks, addTask, addMultipleTasks, updateTask, deleteTask, isLoading };
};
