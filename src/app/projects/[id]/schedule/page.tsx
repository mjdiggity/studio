'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GanttChart } from '@/components/charts/gantt-chart';
import { PlusCircle } from 'lucide-react';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useMemo } from 'react';
import { AddScheduleItemForm } from '@/components/schedule/add-schedule-item-form';
import { ImportScheduleDialog } from '@/components/schedule/import-schedule-dialog';
import { useSchedule } from '@/hooks/use-schedule';
import { useProjects } from '@/hooks/use-projects';


export default function ProjectSchedulePage() {
  const params = useParams();
  const projectId = params.id as string;
  
  const { projects, isLoading: isProjectsLoading } = useProjects();
  const { tasks, addTask, addMultipleTasks, deleteTask, updateTask, isLoading: isScheduleLoading } = useSchedule(projectId);

  const project = useMemo(() => {
    return projects.find((p: Project) => p.id === projectId);
  }, [projects, projectId]);

  const isLoading = isProjectsLoading || isScheduleLoading;

  if (isLoading) {
    return <div>Loading schedule...</div>;
  }

  if (!project) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Construction Schedule</CardTitle>
          <div className='flex gap-2'>
            <ImportScheduleDialog projectId={projectId} onTasksImported={addMultipleTasks} />
            <AddScheduleItemForm projectId={projectId} onTaskAdded={addTask}>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Task
              </Button>
            </AddScheduleItemForm>
          </div>
        </CardHeader>
        <CardContent>
          <GanttChart
            tasks={tasks}
            projectStartDate={project.startDate}
            projectFinishDate={project.finishDate}
            deleteTask={deleteTask}
            updateTask={updateTask}
          />
        </CardContent>
      </Card>
    </div>
  );
}
