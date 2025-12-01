'use client';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { ArchiveRestore, Building } from 'lucide-react';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useProjects } from '@/hooks/use-projects';
import Link from 'next/link';

export default function ArchivePage() {
  const { archivedProjects, unarchiveProject, isLoading } = useProjects();

  if (isLoading) {
    return (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
            <Building className="mx-auto h-12 w-12 animate-pulse text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">Loading Archived Projects...</h3>
        </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Archived Projects" />
      
      {archivedProjects && archivedProjects.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {archivedProjects.map((project) => (
            <Card
              key={project.id}
              className="flex w-full h-full flex-col justify-between overflow-hidden"
            >
              <Link href={`/projects/${project.id}`}>
                <CardHeader>
                  <CardTitle className="mb-1 text-xl">{project.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{project.client}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Contract Value:</span>
                    <span>{`$${(project.contractTotal / 1000000).toFixed(2)}M`}</span>
                  </div>
                </CardContent>
              </Link>
              <CardFooter className="flex justify-end p-4 pt-0">
                <Button
                  variant="outline"
                  onClick={() => unarchiveProject(project.id)}
                >
                  <ArchiveRestore className="mr-2 h-4 w-4" />
                  Unarchive
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
          <Building className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">No Archived Projects</h3>
          <p className="mb-4 mt-2 text-sm text-muted-foreground">
            You can archive projects from the main dashboard.
          </p>
        </div>
      )}
    </div>
  );
}
