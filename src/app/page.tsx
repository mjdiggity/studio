import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/dashboard/stat-card';
import { ProjectCard } from '@/components/dashboard/project-card';
import { PageHeader } from '@/components/layout/page-header';
import { projects, claims } from '@/lib/data';
import { DollarSign, HardHat, PlusCircle } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const totalProjects = projects.length;
  const totalValue = projects.reduce(
    (sum, project) => sum + project.contractTotal,
    0
  );
  const totalClaimed = claims.reduce((sum, claim) => {
    const claimTotal = claim.items.reduce(
      (itemSum, item) => itemSum + item.thisPeriod,
      0
    );
    return sum + claimTotal;
  }, 0);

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
          {projects.map((project) => (
            <Link href={`/projects/${project.id}`} key={project.id}>
              <ProjectCard project={project} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
