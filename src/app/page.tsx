
'use client';

import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/dashboard/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import {
  DollarSign,
  HardHat,
  PlusCircle,
  Building,
  Upload,
  Archive,
} from 'lucide-react';
import Link from 'next/link';
import type { Project } from '@/lib/types';
import { AddProjectForm } from '@/components/projects/add-project-form';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import Image from 'next/image';
import { useProjects } from '@/hooks/use-projects';
import { useEffect, useMemo, useState, useRef } from 'react';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useClaims } from '@/hooks/use-claims';
import { useVariations } from '@/hooks/use-variations';
import { Skeleton } from '@/components/ui/skeleton';


export default function DashboardPage() {
  const { projects, addProject, updateProject, archiveProject, isLoading: isProjectsLoading } = useProjects();
  
  const [stats, setStats] = useState({
    totalClaimed: 0,
    totalRevisedValue: 0,
    overallPercentage: 0,
  });
  const [isCalculating, setIsCalculating] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingProjectId, setUploadingProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (isProjectsLoading) return;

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

    setStats({ totalClaimed, totalRevisedValue, overallPercentage });
    setIsCalculating(false);
  }, [projects, isProjectsLoading]);

  const getProjectProgress = (projectId: string) => {
    if (typeof window === 'undefined') {
        return { claimed: 0, revisedValue: 0, percentage: 0 };
    }
    const project = projects.find((p) => p.id === projectId);
    if (!project) return { claimed: 0, revisedValue: 0, percentage: 0 };

    const savedClaims = localStorage.getItem(`claims_${project.id}`);
    const projectClaims = savedClaims ? JSON.parse(savedClaims) : [];
    
    const savedVariations = localStorage.getItem(`variations_${project.id}`);
    const projectVariations = savedVariations ? JSON.parse(savedVariations) : [];

    const approvedClaims = projectClaims.filter((c: any) => c.status === 'Approved');
    const approvedVariations = projectVariations.filter((v: any) => v.status === 'Approved');

    const claimed = approvedClaims.reduce((sum: number, claim: any) => {
      return (
        sum +
        (claim.claimItems?.reduce(
          (itemSum: number, item: any) => itemSum + item.thisPeriod,
          0
        ) || 0)
      );
    }, 0);

    const variationsValue = approvedVariations.reduce(
      (sum: number, v: any) => sum + v.value,
      0
    );
    const revisedValue = project.contractTotal + variationsValue;
    const percentage = revisedValue > 0 ? (claimed / revisedValue) * 100 : 0;

    return { claimed, revisedValue, percentage };
  };
  
   const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, projectId: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const projectToUpdate = projects.find(p => p.id === projectId);
        if (projectToUpdate) {
            updateProject({ ...projectToUpdate, logoUrl: reader.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileUpload = (projectId: string) => {
    setUploadingProjectId(projectId);
    fileInputRef.current?.click();
  };

  const totalProjects = projects?.length ?? 0;
  const totalValue =
    projects?.reduce((sum, project) => sum + project.contractTotal, 0) ?? 0;

  if (isProjectsLoading) {
    return <div>Loading projects...</div>;
  }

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
          value={totalProjects.toString()}
          icon={<HardHat className="h-6 w-6 text-muted-foreground" />}
        />
        <StatCard
          title="Combined Project Value"
          value={isCalculating ? <Skeleton className="h-6 w-24" /> : `$${(totalValue / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
        <StatCard
          title="Claimed To Date"
          value={isCalculating ? <Skeleton className="h-6 w-24" /> : `$${(stats.totalClaimed / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
      </div>

       <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-lg">Overall Progress</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {isCalculating ? (
             <div className="space-y-2">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-4 w-48" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <Progress value={stats.overallPercentage} className="h-2" />
                <span className="font-bold text-lg">{`${stats.overallPercentage.toFixed(1)}%`}</span>
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                {`$${(stats.totalClaimed / 1000000).toFixed(2)}M of $${(stats.totalRevisedValue / 1000000).toFixed(2)}M Claimed`}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Active Projects</h2>
        {projects && projects.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const { claimed, revisedValue, percentage } = getProjectProgress(
                project.id
              );
              return (
                <Card
                  key={project.id}
                  className="flex w-full h-full flex-col justify-between overflow-hidden"
                >
                    <Link href={`/projects/${project.id}`} className="flex flex-col flex-grow group">
                        <div className="relative h-48 w-full">
                          <Image
                            src={
                              project.logoUrl ||
                              `https://picsum.photos/seed/${project.id}/600/400`
                            }
                            alt={project.name}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            data-ai-hint={'construction building'}
                          />
                           <div className="absolute inset-0 bg-black/20"></div>
                        </div>
                        <div className="p-4 flex flex-col flex-grow">
                            <CardTitle className="mb-1 text-xl group-hover:text-primary">
                            {project.name}
                            </CardTitle>
                            <p className="mb-4 text-sm text-muted-foreground">
                            {project.client}
                            </p>
                            <div className="space-y-2 mt-auto">
                            <div className="flex justify-between text-sm">
                                <span className="font-medium">Revised Value:</span>
                                <span>{`$${(revisedValue / 1000000).toFixed(
                                2
                                )}M`}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="font-medium">Claimed:</span>
                                <span>{`$${(claimed / 1000000).toFixed(2)}M`}</span>
                            </div>
                            </div>
                        </div>
                    </Link>
                    <CardFooter className="flex flex-col gap-2 p-4 pt-0">
                        <div className="absolute right-2 top-2 flex gap-1 z-10">
                            <TooltipProvider>
                                <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 rounded-full bg-black/30 text-white hover:bg-black/50"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            triggerFileUpload(project.id);
                                        }}
                                    >
                                        <Upload className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Upload Image</p>
                                </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                                <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 rounded-full bg-black/30 text-white hover:bg-black/50"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            archiveProject(project.id);
                                        }}
                                        >
                                        <Archive className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                    <TooltipContent>
                                    <p>Archive Project</p>
                                </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>
                        <Progress value={percentage} className="h-2" />
                        <span className="w-full text-right text-xs font-semibold text-muted-foreground">{`${percentage.toFixed(
                        1
                        )}% Complete`}</span>
                    </CardFooter>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
            <HardHat className="mx-auto h-12 w-12 text-muted-foreground" />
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
      <Input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={(e) => {
            if (uploadingProjectId) {
                handleImageUpload(e, uploadingProjectId);
            }
        }}
    />
    </div>
  );
}
