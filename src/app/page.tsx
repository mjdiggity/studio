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
import type { Project, Claim, Variation } from '@/lib/types';
import { AddProjectForm } from '@/components/projects/add-project-form';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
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

export default function DashboardPage() {
  const { projects, addProject, updateProject, archiveProject, isLoading } = useProjects();
  const [allClaims, setAllClaims] = useState<Claim[]>([]);
  const [allVariations, setAllVariations] = useState<Variation[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingProjectId, setUploadingProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // A function to load all associated data for projects
    const loadAssociatedData = () => {
      if (!isLoading && projects) {
        const claims: Claim[] = [];
        const variations: Variation[] = [];
        projects.forEach((p) => {
          try {
            const savedClaims = localStorage.getItem(`claims_${p.id}`);
            if (savedClaims) {
              claims.push(...JSON.parse(savedClaims));
            }
            const savedVariations = localStorage.getItem(`variations_${p.id}`);
            if (savedVariations) {
              variations.push(...JSON.parse(savedVariations));
            }
          } catch (e) {
            console.error(`Failed to parse data for project ${p.id}`, e);
          }
        });
        setAllClaims(claims);
        setAllVariations(variations);
      }
    };
    
    loadAssociatedData();

    // Listen for storage events to reload data when it changes in other tabs
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key?.startsWith('claims_') || e.key?.startsWith('variations_') || e.key === 'projects_updated') {
            loadAssociatedData();
        }
    };
    
    window.addEventListener('storage', handleStorageChange);

    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };

  }, [projects, isLoading]);

  const { totalClaimed, totalRevisedValue, overallPercentage } =
    useMemo(() => {
      let totalClaimed = 0;
      let totalRevisedValue = 0;

      projects.forEach((p) => {
        const projectClaims = allClaims.filter(
          (c) => c.projectId === p.id && c.status === 'Approved'
        );
        const projectVariations = allVariations.filter(
          (v) => v.projectId === p.id && v.status === 'Approved'
        );

        const claimedOnProject = projectClaims.reduce((sum, claim) => {
           return (
            sum +
            (claim.claimItems?.reduce(
              (itemSum, item) => itemSum + item.thisPeriod,
              0
            ) || 0)
          );
        }, 0);

        const variationsValue = projectVariations.reduce(
          (sum, v) => sum + v.value,
          0
        );

        totalClaimed += claimedOnProject;
        totalRevisedValue += p.contractTotal + variationsValue;
      });

      const overallPercentage =
        totalRevisedValue > 0 ? (totalClaimed / totalRevisedValue) * 100 : 0;

      return { totalClaimed, totalRevisedValue, overallPercentage };
    }, [projects, allClaims, allVariations]);

  const getProjectProgress = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return { claimed: 0, revisedValue: 0, percentage: 0 };

    const projectClaims = allClaims.filter(
      (c) => c.projectId === projectId && c.status === 'Approved'
    );
    const projectVariations = allVariations.filter(
      (v) => v.projectId === projectId && v.status === 'Approved'
    );

    const claimed = projectClaims.reduce((sum, claim) => {
      return (
        sum +
        (claim.claimItems?.reduce(
          (itemSum, item) => itemSum + item.thisPeriod,
          0
        ) || 0)
      );
    }, 0);

    const variationsValue = projectVariations.reduce(
      (sum, v) => sum + v.value,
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


  // Mock user state
  const user = { uid: 'mock-user' };

  if (!user) {
    return (
      <div className="flex h-[80vh] flex-col items-center justify-center gap-4 text-center">
        <Building className="h-16 w-16 text-muted-foreground" />
        <h1 className="text-2xl font-bold">Welcome to EDIFICE</h1>
        <p className="max-w-md text-muted-foreground">
          Please sign in to manage your construction projects. This is a demo
          app, you can sign in with a test account.
        </p>
        <div className="flex gap-2">
          <Link href="/login">
            <Button>Login</Button>
          </Link>
          <Link href="/signup">
            <Button variant="outline">Sign Up</Button>
          </Link>
        </div>
      </div>
    );
  }

  const totalProjects = projects?.length ?? 0;
  const totalValue =
    projects?.reduce((sum, project) => sum + project.contractTotal, 0) ?? 0;

  if (isLoading) {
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
          value={`$${(totalValue / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
        <StatCard
          title="Claimed To Date"
          value={`$${(totalClaimed / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
      </div>

       <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-lg">Overall Progress</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="flex items-center gap-4">
            <Progress value={overallPercentage} className="h-2" />
            <span className="font-bold text-lg">{`${overallPercentage.toFixed(1)}%`}</span>
          </div>
           <div className="mt-2 text-sm text-muted-foreground">
            {`$${(totalClaimed / 1000000).toFixed(2)}M of $${(totalRevisedValue / 1000000).toFixed(2)}M Claimed`}
          </div>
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
                  className="flex w-full h-full flex-col justify-between overflow-hidden transition-all hover:shadow-md"
                >
                  <Link href={`/projects/${project.id}`} className="flex flex-col flex-grow">
                    <div>
                      <CardHeader className="p-0">
                        <div className="relative h-48 w-full">
                          <Image
                            src={
                              project.logoUrl ||
                              `https://picsum.photos/seed/${project.id}/600/400`
                            }
                            alt={project.name}
                            fill
                            className="object-cover"
                            data-ai-hint={'construction building'}
                          />
                           <div className="absolute right-2 top-2 flex gap-1">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                       <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-8 w-8 rounded-full bg-black/30 text-white hover:bg-black/50"
                                          onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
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
                                                e.stopPropagation();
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
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <CardTitle className="mb-1 text-xl">
                          {project.name}
                        </CardTitle>
                        <p className="mb-4 text-sm text-muted-foreground">
                          {project.client}
                        </p>
                        <div className="space-y-2">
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
                      </CardContent>
                    </div>
                  </Link>
                  <CardFooter className="flex flex-col gap-2 p-4 pt-0">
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
