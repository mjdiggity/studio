import type { Project } from '@/lib/types';
import { PageHeader } from '../layout/page-header';
import { Button } from '../ui/button';
import { Settings } from 'lucide-react';

type ProjectHeaderProps = {
  project: Project;
};

export function ProjectHeader({ project }: ProjectHeaderProps) {
  return (
    <PageHeader title={project.name}>
      <Button variant="outline" size="icon">
        <Settings className="h-4 w-4" />
        <span className="sr-only">Project Settings</span>
      </Button>
    </PageHeader>
  );
}
