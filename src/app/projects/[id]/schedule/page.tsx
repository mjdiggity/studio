'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { GanttChart } from '@/components/charts/gantt-chart';
import { Upload, PlusCircle, Trash2 } from 'lucide-react';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useEffect, useState } from 'react';
import { useSchedule } from '@/hooks/use-schedule';
import { AddScheduleItemForm } from '@/components/schedule/add-schedule-item-form';
import { EditScheduleItemForm } from '@/components/schedule/edit-schedule-item-form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"


export default function ProjectSchedulePage() {
  const params = useParams();
  const projectId = params.id as string;
  
  const [project, setProject] = useState<Project | null>(null);
  const { tasks, deleteTask } = useSchedule(projectId);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedProjectsRaw = localStorage.getItem('projects');
    const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
    const foundProject = allProjects.find((p: Project) => p.id === projectId);
    setProject(foundProject || null);
    setIsLoading(false);
  }, [projectId]);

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
          <CardTitle>Schedule of Tasks</CardTitle>
          <div className='flex gap-2'>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Import from MS Project
            </Button>
            <AddScheduleItemForm projectId={projectId}>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Task
              </Button>
            </AddScheduleItemForm>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task Name</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Finish Date</TableHead>
                <TableHead className="text-center">% Complete</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-medium">{task.name}</TableCell>
                  <TableCell>{new Date(task.startDate).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(task.finishDate).toLocaleDateString()}</TableCell>
                  <TableCell className="text-center">{task.percentageComplete}%</TableCell>
                  <TableCell className="text-right">
                    <EditScheduleItemForm task={task} />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                         <Button variant="ghost" size="icon">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the task.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteTask(task.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Gantt Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <GanttChart
            tasks={tasks || []}
            projectStartDate={project.startDate}
            projectFinishDate={project.finishDate}
          />
        </CardContent>
      </Card>
    </div>
  );
}
