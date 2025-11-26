'use client';

import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/dashboard/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import { DollarSign, HardHat, PlusCircle, Building } from 'lucide-react';
import Link from 'next/link';
import type { Project } from '@/lib/types';
import { AddProjectForm } from '@/components/projects/add-project-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { useState, useEffect } from 'react';

// Mock data to replace Firebase
const mockProjectsData: Project[] = [
  {
    id: 'project-1',
    name: 'Downtown Tower',
    client: 'Acme Corporation',
    address: '123 Main Street, Metropolis, USA',
    startDate: '2024-01-15',
    finishDate: '2025-06-30',
    contractTotal: 50000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-1/600/400',
  },
  {
    id: 'project-2',
    name: 'Suburban Mall',
    client: 'Global Retail Inc.',
    address: '456 Oak Avenue, Suburbia, USA',
    startDate: '2023-08-01',
    finishDate: '2024-12-20',
    contractTotal: 75000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-2/600/400',
  },
  {
    id: 'project-3',
    name: 'Coastal Bridge',
    client: 'City Infrastructure',
    address: '789 Beachfront Drive, Coast City, USA',
    startDate: '2022-03-10',
    finishDate: '2024-09-01',
    contractTotal: 120000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-3/600/400',
  },
];

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedProjects = localStorage.getItem('projects');
    if (savedProjects) {
        setProjects(JSON.parse(savedProjects));
    } else {
        setProjects(mockProjectsData);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
      if (!isLoading) {
        localStorage.setItem('projects', JSON.stringify(projects));
      }
  }, [projects, isLoading]);


  const handleAddProject = (newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl'>) => {
    const newProject: Project = {
      ...newProjectData,
      id: `project-${Date.now()}`,
      companyId: 'mock-company',
      logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
    };
    setProjects(prevProjects => [newProject, ...prevProjects]);
  };


  // Mock user state
  const user = { uid: 'mock-user' }; 

  if (!user) {
    return (
      <div className="flex h-[80vh] flex-col items-center justify-center gap-4 text-center">
        <Building className="h-16 w-16 text-muted-foreground" />
        <h1 className="text-2xl font-bold">Welcome to EDIFICE</h1>
        <p className="max-w-md text-muted-foreground">
          Please sign in to manage your construction projects. This is a demo app, you can sign in with a test account.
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
    return <div>Loading projects...</div>
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard">
        <AddProjectForm onProjectAdded={handleAddProject}>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New Project
          </Button>
        </AddProjectForm>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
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
          value={`$0.00M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Active Projects</h2>
        {projects && projects.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Link href={`/projects/${project.id}`} key={project.id} className="block h-full">
                <Card className="overflow-hidden transition-all hover:shadow-md h-full">
                  <CardHeader className="p-0">
                    <div className="relative h-48 w-full">
                      <Image
                        src={project.logoUrl || `https://picsum.photos/seed/${project.id}/600/400`}
                        alt={project.name}
                        fill
                        className="object-cover"
                        data-ai-hint={'construction building'}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <CardTitle className="mb-2 text-xl">{project.name}</CardTitle>
                    <p className="mb-4 text-sm text-muted-foreground">{project.client}</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">Value:</span>
                        <span>{`$${(project.contractTotal / 1000000).toFixed(2)}M`}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
            <HardHat className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No Projects Found</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              Get started by adding your first project.
            </p>
            <AddProjectForm onProjectAdded={handleAddProject}>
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
