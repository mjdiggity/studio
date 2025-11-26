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
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { notFound } from 'next/navigation';
import type { Project, ScheduleItem } from '@/lib/types';
import { use } from 'react';

export default function ProjectSchedulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = use(params);
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const projectRef = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return doc(firestore, 'companies', companyId, 'projects', projectId)
  }, [firestore, companyId, projectId, user]);
  const scheduleQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects', projectId, 'scheduleItems')
  }, [firestore, companyId, projectId, user]);

  const { data: project, isLoading: projectLoading } = useDoc<Project>(projectRef);
  const { data: tasks, isLoading: tasksLoading } = useCollection<ScheduleItem>(scheduleQuery);

  if (projectLoading || tasksLoading) {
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
