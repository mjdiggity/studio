
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardFooter, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Upload, Archive } from 'lucide-react';
import { useProjects } from '@/hooks/use-projects';
import type { Project } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { updateProject, archiveProject } = useProjects();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCalculating, setIsCalculating] = useState(true);
  const [stats, setStats] = useState({
    claimed: 0,
    revisedValue: 0,
    percentage: 0,
  });

  useEffect(() => {
    // This logic relies on localStorage, so it should only run on the client.
    if (typeof window === 'undefined') {
        setIsCalculating(false);
        return;
    };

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

    setStats({ claimed, revisedValue, percentage });
    setIsCalculating(false);
  }, [project.id, project.contractTotal]);


  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateProject(project.id, { logoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };
  
  if (!project || !project.id) {
    return (
      <Card className="flex h-full w-full flex-col justify-between overflow-hidden">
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
    );
  }

  return (
    <>
      <Card className="flex w-full h-full flex-col justify-between overflow-hidden">
        <Link href={`/projects/${project.id}`} className="flex flex-col flex-grow group">
          <div className="relative h-48 w-full">
            <Image
              src={project.logoUrl || `https://picsum.photos/seed/${project.id}/600/400`}
              alt={project.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              data-ai-hint={'construction building'}
            />
            <div className="absolute inset-0 bg-black/20"></div>
          </div>
          <div className="p-4 flex flex-col flex-grow">
            <CardTitle className="mb-1 text-xl group-hover:text-primary">{project.name}</CardTitle>
            <p className="mb-4 text-sm text-muted-foreground">{project.client}</p>
            <div className="space-y-2 mt-auto">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Revised Value:</span>
                {isCalculating ? <Skeleton className="h-5 w-20" /> : <span>{`$${(stats.revisedValue / 1000000).toFixed(2)}M`}</span>}
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium">Claimed:</span>
                {isCalculating ? <Skeleton className="h-5 w-20" /> : <span>{`$${(stats.claimed / 1000000).toFixed(2)}M`}</span>}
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
                      triggerFileUpload();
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
          {isCalculating ? <Skeleton className='h-2 w-full' /> : <Progress value={stats.percentage} className="h-2" />}
          <span className="w-full text-right text-xs font-semibold text-muted-foreground">
            {isCalculating ? <Skeleton className='h-4 w-24 ml-auto' /> : `${stats.percentage.toFixed(1)}% Complete`}
          </span>
        </CardFooter>
      </Card>
      <Input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={handleImageUpload}
      />
    </>
  );
}
