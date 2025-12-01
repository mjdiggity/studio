import type { Project } from '@/lib/types';
import { PageHeader } from '../layout/page-header';
import { EditProjectForm } from './edit-project-form';

type ProjectHeaderProps = {
  project: Project;
  onProjectUpdated: (projectId: string, updates: Partial<Project>) => void;
};

export function ProjectHeader({ project, onProjectUpdated }: ProjectHeaderProps) {
  return (
    <div>
      <PageHeader title={project.name}>
        <EditProjectForm project={project} onProjectUpdated={onProjectUpdated} />
      </PageHeader>
      <p className="mt-1 text-lg text-muted-foreground">{project.client}</p>
    </div>
  );
}
