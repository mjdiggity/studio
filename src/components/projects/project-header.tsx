import type { Project } from '@/lib/types';
import { PageHeader } from '../layout/page-header';
import { EditProjectForm } from './edit-project-form';

type ProjectHeaderProps = {
  project: Project;
  onProjectUpdated: (updatedProject: Project) => void;
};

export function ProjectHeader({ project, onProjectUpdated }: ProjectHeaderProps) {
  return (
    <PageHeader title={project.name}>
      <EditProjectForm project={project} onProjectUpdated={onProjectUpdated} />
    </PageHeader>
  );
}
