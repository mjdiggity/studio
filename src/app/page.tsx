
'use client';

import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/dashboard/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import {
  DollarSign,
  HardHat,
  PlusCircle,
  Building,
} from 'lucide-react';
import type { Project } from '@/lib/types';
import { AddProjectForm } from '@/components/projects/add-project-form';
import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
  CardTitle,
} from '@/components/ui/card';
import { useProjects } from '@/hooks/use-projects';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ProjectCard } from '@/components/projects/project-card';


export default function DashboardPage() {
  const { projects, addProject, isLoading: isProjectsLoading } = useProjects();
  
  const totalProjects = projects?.length ?? 0;
  const totalValue =
    projects?.reduce((sum, project) => sum + project.contractTotal, 0) ?? 0;

  // Calculate stats directly from projects data
  const { totalClaimed, totalRevisedValue, overallPercentage } = (() => {
    if (isProjectsLoading || typeof window === 'undefined') {
      return { totalClaimed: 0, totalRevisedValue: 0, overallPercentage: 0 };
    }
  
    const allClaims = projects.flatMap(p => {
      const savedClaims = localStorage.getItem(`claims_${p.id}`);
      return savedClaims ? JSON.parse(savedClaims) : [];
    });
  
    const allVariations = projects.flatMap(p => {
      const savedVariations = localStorage.getItem(`variations_${p.id}`);
      return savedVariations ? JSON.parse(savedVariations) : [];
    });
  
    let totalClaimed = 0;
    let totalRevisedValue = 0;
  
    projects.forEach((p) => {
      const projectClaims = allClaims.filter(
        (c: any) => c.projectId === p.id && c.status === 'Approved'
      );
      const projectVariations = allVariations.filter(
        (v: any) => v.projectId === p.id && v.status === 'Approved'
      );
  
      const claimedOnProject = projectClaims.reduce((sum: number, claim: any) => {
         return (
          sum +
          (claim.claimItems?.reduce(
            (itemSum: number, item: any) => itemSum + item.thisPeriod,
            0
          ) || 0)
        );
      }, 0);
  
      const variationsValue = projectVariations.reduce(
        (sum: number, v: any) => sum + v.value,
        0
      );
  
      totalClaimed += claimedOnProject;
      totalRevisedValue += p.contractTotal + variationsValue;
    });
  
    const overallPercentage =
      totalRevisedValue > 0 ? (totalClaimed / totalRevisedValue) * 100 : 0;

    return { totalClaimed, totalRevisedValue, overallPercentage };
  })();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard">
        <AddProjectForm onProjectAdded={addProject}>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New Project
          </Button>
        </AddProjectForm>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Active Projects"
          value={isProjectsLoading ? <Skeleton className="h-6 w-10" /> : totalProjects.toString()}
          icon={<HardHat className="h-6 w-6 text-muted-foreground" />}
        />
        <StatCard
          title="Combined Project Value"
          value={isProjectsLoading ? <Skeleton className="h-6 w-24" /> : `$${(totalValue / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
        <StatCard
          title="Claimed To Date"
          value={isProjectsLoading ? <Skeleton className="h-6 w-24" /> : `$${(totalClaimed / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
      </div>

       <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-lg">Overall Progress</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {isProjectsLoading ? (
             <div className="space-y-2">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-4 w-48" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <Progress value={overallPercentage} className="h-2" />
                <span className="font-bold text-lg">{`${overallPercentage.toFixed(1)}%`}</span>
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                {`$${(totalClaimed / 1000000).toFixed(2)}M of $${(totalRevisedValue / 1000000).toFixed(2)}M Claimed`}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Active Projects</h2>
        {isProjectsLoading ? (
           <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {[...Array(3)].map((_, i) => (
                <Card key={i} className="flex h-full w-full flex-col justify-between overflow-hidden">
                    <div className="relative h-48 w-full">
                        <Skeleton className="h-full w-full" />
                    </div>
                    <div className="p-4">
                        <Skeleton className="h-6 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                     <CardFooter className="flex flex-col gap-2 p-4 pt-0">
                        <Skeleton className="h-2 w-full" />
                        <Skeleton className="h-4 w-24 ml-auto" />
                    </CardFooter>
                </Card>
            ))}
           </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
            <Building className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No Projects Found</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              Get started by adding your first project.
            </p>
            <AddProjectForm onProjectAdded={addProject}>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" /> Add New Project
              </Button>
            </AddProjectForm>
          </div>
        )}
      </div>
    </div>
  );
}
