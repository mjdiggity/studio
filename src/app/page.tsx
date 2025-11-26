'use client';

import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/dashboard/stat-card';
import { ProjectCard } from '@/components/dashboard/project-card';
import { PageHeader } from '@/components/layout/page-header';
import { DollarSign, HardHat, PlusCircle, Building } from 'lucide-react';
import Link from 'next/link';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Project, Claim, ClaimItem } from '@/lib/types';

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  // TODO: This assumes one company for now. This should be dynamic.
  const companyId = 'acme-inc';

  const projectsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects');
  }, [firestore, companyId, user]);

  const {
    data: projects,
    isLoading: isLoadingProjects,
  } = useCollection<Project>(projectsQuery);

  const claimsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !user) return null;
    // This is a collection group query to get all claims across all projects for a company
    // This is not ideal for performance, but good for a quick dashboard.
    // A better approach would be to have a separate aggregated collection.
    // The collectionGroup query requires an index.
    return collection(firestore, `companies/${companyId}/projects/p1/claims`);
  }, [firestore, companyId, user]);

  const {
    data: claims,
    isLoading: isLoadingClaims,
  } = useCollection<Claim>(claimsQuery);

  const totalProjects = projects?.length ?? 0;
  const totalValue =
    projects?.reduce((sum, project) => sum + project.contractTotal, 0) ?? 0;

  const totalClaimed =
    claims?.reduce((sum, claim) => {
      const claimItems = (claim as any).items as ClaimItem[] | undefined;
      if (!claimItems) return sum;
      const claimTotal = claimItems.reduce(
        (itemSum, item) => itemSum + item.thisPeriod,
        0
      );
      return sum + claimTotal;
    }, 0) ?? 0;

  if (isLoadingProjects || isLoadingClaims || isUserLoading) {
    return <div>Loading...</div>;
  }
  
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

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard">
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Project
        </Button>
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
          value={`$${(totalClaimed / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-6 w-6 text-muted-foreground" />}
        />
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Active Projects</h2>
        <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {projects && projects.map((project) => (
            <Link href={`/projects/${project.id}`} key={project.id}>
              <ProjectCard project={project} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
