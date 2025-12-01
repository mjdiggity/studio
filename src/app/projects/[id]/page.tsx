'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useParams, notFound } from 'next/navigation';
import {
  FileText,
  Calendar,
  DollarSign,
  Plus,
  HelpCircle,
  Clock,
  Home,
  FilePen
} from 'lucide-react';
import { ProgressClaimChart } from '@/components/charts/progress-claim-chart';
import type { Project } from '@/lib/types';
import { useMemo } from 'react';
import { useProjects } from '@/hooks/use-projects';
import { useVariations } from '@/hooks/use-variations';
import { useRfi } from '@/hooks/use-rfi';
import { useEot } from '@/hooks/use-eot';

function StatListItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-md">
      <div className="flex items-center gap-3">
        <div className="text-muted-foreground">{icon}</div>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

export default function ProjectContractPage() {
  const params = useParams();
  const projectId = params.id as string;
  
  const { projects, isLoading: isProjectsLoading } = useProjects();
  const { variations, isLoading: isVariationsLoading } = useVariations(projectId);
  const { rfis, isLoading: isRfisLoading } = useRfi(projectId);
  const { eots, isLoading: isEotsLoading } = useEot(projectId);

  const project = useMemo(() => {
    return projects.find((p: Project) => p.id === projectId);
  }, [projects, projectId]);

  const isLoading = isProjectsLoading || isVariationsLoading || isRfisLoading || isEotsLoading;

  const {
    variationsTotal,
    openRfis,
    pendingEots,
    pendingVos
  } = useMemo(() => {
    const approvedVariations = variations?.filter((v) => v.status === 'Approved') ?? [];
    const variationsTotal = approvedVariations.reduce((sum, v) => sum + v.value, 0);
    const openRfis = rfis?.filter((r) => !r.answer).length ?? 0;
    const pendingEots = eots?.filter((e) => e.status === 'Pending').length ?? 0;
    const pendingVos = variations?.filter((v) => v.status === 'Proposed').length ?? 0;
    
    return { variationsTotal, openRfis, pendingEots, pendingVos };
  }, [variations, rfis, eots]);


  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!project) {
    notFound();
  }
  
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);


  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Contract Summary</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Column 1: Project Details */}
              <div className="space-y-2">
                <h3 className="px-3 text-sm font-semibold text-muted-foreground">Project Details</h3>
                 {project.address && (
                    <StatListItem
                        label="Address"
                        value={project.address}
                        icon={<Home className="h-5 w-5" />}
                    />
                 )}
                <StatListItem
                    label="Start Date"
                    value={new Date(project.startDate).toLocaleDateString()}
                    icon={<Calendar className="h-5 w-5" />}
                />
                 <StatListItem
                    label="Completion Date"
                    value={new Date(project.finishDate).toLocaleDateString()}
                    icon={<Calendar className="h-5 w-5" />}
                />
              </div>

              {/* Column 2: Financial Summary */}
              <div className="space-y-2">
                 <h3 className="px-3 text-sm font-semibold text-muted-foreground">Financials</h3>
                 <StatListItem
                    label="Contract Total"
                    value={formatCurrency(project.contractTotal)}
                    icon={<FileText className="h-5 w-5" />}
                />
                <StatListItem
                    label="Variations Total"
                    value={formatCurrency(variationsTotal)}
                    icon={<Plus className="h-5 w-5" />}
                />
                <StatListItem
                    label="Revised Total"
                    value={formatCurrency(project.contractTotal + variationsTotal)}
                    icon={<DollarSign className="h-5 w-5" />}
                />
              </div>

              {/* Column 3: Action Items */}
              <div className="space-y-2">
                 <h3 className="px-3 text-sm font-semibold text-muted-foreground">Action Items</h3>
                 <StatListItem
                    label="Open RFIs"
                    value={openRfis.toString()}
                    icon={<HelpCircle className="h-5 w-5" />}
                />
                <StatListItem
                    label="Pending EOTs"
                    value={pendingEots.toString()}
                    icon={<Clock className="h-5 w-5" />}
                />
                <StatListItem
                    label="Pending VOs"
                    value={pendingVos.toString()}
                    icon={<FilePen className="h-5 w-5" />}
                />
              </div>
            </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Progress Claim Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <ProgressClaimChart projectId={project.id} />
        </CardContent>
      </Card>
    </div>
  );
}
