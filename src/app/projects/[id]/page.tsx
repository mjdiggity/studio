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
  User,
  Home,
  FilePen
} from 'lucide-react';
import { ProgressClaimChart } from '@/components/charts/progress-claim-chart';
import type { Project, Variation, RequestForInformation as Rfi, ExtensionOfTime as Eot } from '@/lib/types';
import { useState, useEffect } from 'react';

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
  
  const [project, setProject] = useState<Project | null>(null);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [rfis, setRfis] = useState<Rfi[]>([]);
  const [eots, setEots] = useState<Eot[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedProjects = localStorage.getItem('projects');
    const allProjects = savedProjects ? JSON.parse(savedProjects) : [];
    const foundProject = allProjects.find((p: Project) => p.id === projectId) || null;
    setProject(foundProject);

    const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
    const allVariations = savedVariationsRaw
      ? JSON.parse(savedVariationsRaw)
      : [];
    setVariations(allVariations);
    
    const savedRfisRaw = localStorage.getItem(`rfis_${projectId}`);
    const allRfis = savedRfisRaw
      ? JSON.parse(savedRfisRaw)
      : [];
    setRfis(allRfis);

    const savedEotsRaw = localStorage.getItem(`eots_${projectId}`);
    const allEots = savedEotsRaw
      ? JSON.parse(savedEotsRaw)
      : [];
    setEots(allEots);
    
    setIsLoading(false);
  }, [projectId]);


  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!project) {
    notFound();
  }

  const projectVariations =
    variations?.filter((v) => v.status === 'Approved') ?? [];
  const variationsTotal = projectVariations.reduce((sum, v) => sum + v.value, 0);

  const openRfis = rfis?.filter((r) => !r.answer).length ?? 0;
  const pendingEots = eots?.filter((e) => e.status === 'Pending').length ?? 0;
  const pendingVos = variations?.filter((v) => v.status === 'Proposed').length ?? 0;
  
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
                 <StatListItem
                    label="Client"
                    value={project.client}
                    icon={<User className="h-5 w-5" />}
                 />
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
