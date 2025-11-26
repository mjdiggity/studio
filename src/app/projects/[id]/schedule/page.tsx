import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GanttChart } from '@/components/charts/gantt-chart';
import { Upload } from 'lucide-react';
import { scheduleTasks, projects } from '@/lib/data';
import { notFound } from 'next/navigation';

export default function ProjectSchedulePage({
  params,
}: {
  params: { id: string };
}) {
    const project = projects.find((p) => p.id === params.id);
    if (!project) notFound();

    const tasks = scheduleTasks.filter(t => t.projectId === params.id);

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
        <GanttChart tasks={tasks} projectStartDate={project.startDate} projectFinishDate={project.finishDate} />
      </CardContent>
    </Card>
  );
}
