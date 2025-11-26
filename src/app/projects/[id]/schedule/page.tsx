'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GanttChart } from '@/components/charts/gantt-chart';
import { Upload } from 'lucide-react';
import { notFound, useParams } from 'next/navigation';
import type { Project, ScheduleItem } from '@/lib/types';
import { useEffect, useState } from 'react';

const mockProjects: Project[] = [
  {
    id: 'project-1',
    name: 'Downtown Tower',
    client: 'Acme Corporation',
    startDate: '2024-01-15',
    finishDate: '2025-06-30',
    contractTotal: 50000000,
    companyId: 'mock-company',
  },
];

const mockTasks: ScheduleItem[] = [
    { id: 'task-1', projectId: 'project-1', name: 'Excavation', startDate: '2024-01-15', finishDate: '2024-02-28', percentageComplete: 100 },
    { id: 'task-2', projectId: 'project-1', name: 'Foundations', startDate: '2024-03-01', finishDate: '2024-04-15', percentageComplete: 80 },
    { id: 'task-3', projectId: 'project-1', name: 'Structure', startDate: '2024-04-16', finishDate: '2024-08-30', percentageComplete: 40 },
];


export default function ProjectSchedulePage() {
  const params = useParams();
  const projectId = params.id as string;
  
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setProject(mockProjects.find(p => p.id === projectId) || null);
    setTasks(mockTasks.filter(t => t.projectId === projectId));
    setIsLoading(false);
  }, [projectId]);

  if (isLoading) {
    return <div>Loading schedule...</div>;
  }

  if (!project) {
    notFound();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Project Schedule</CardTitle>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" />
          Import from MS Project
        </Button>
      </CardHeader>
      <CardContent>
        <GanttChart
          tasks={tasks || []}
          projectStartDate={project.startDate}
          projectFinishDate={project.finishDate}
        />
      </CardContent>
    </Card>
  );
}
