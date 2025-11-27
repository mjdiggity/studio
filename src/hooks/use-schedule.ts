'use client';

import { useState, useMemo, useEffect } from 'react';
import type { ScheduleItem } from '@/lib/types';
import { format } from 'date-fns';

const mockTasks: ScheduleItem[] = [
    { id: 'task-1', projectId: 'project-1', name: 'Excavation', startDate: '2024-01-15', finishDate: '2024-02-28', percentageComplete: 100 },
    { id: 'task-2', projectId: 'project-1', name: 'Foundations', startDate: '2024-03-01', finishDate: '2024-04-15', percentageComplete: 80 },
    { id: 'task-3', projectId: 'project-1', name: 'Structure', startDate: '2024-04-16', finishDate: '2024-08-30', percentageComplete: 40 },
];

const isValidDate = (dateString: string) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

const formatDate = (dateString: string) => {
    if (isValidDate(dateString)) {
        return format(new Date(dateString), 'yyyy-MM-dd');
    }
    // Return a default or handle error if date is invalid
    console.warn(`Invalid date detected: ${dateString}. Using today's date.`);
    return format(new Date(), 'yyyy-MM-dd');
}


export const useSchedule = (projectId: string) => {
  const [tasks, setTasks] = useState<ScheduleItem[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }
    try {
      const savedItems = localStorage.getItem(`schedule_${projectId}`);
      if (savedItems) {
        return JSON.parse(savedItems);
      }
      return mockTasks.filter((item) => item.projectId === projectId);
    } catch (error) {
      console.error('Error reading schedule from localStorage', error);
      return mockTasks.filter((item) => item.projectId === projectId);
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`schedule_${projectId}`, JSON.stringify(tasks));
    } catch (error) {
      console.error('Error saving schedule to localStorage', error);
    }
  }, [tasks, projectId]);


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

  return { tasks, addTask, addMultipleTasks, updateTask, deleteTask };
};
