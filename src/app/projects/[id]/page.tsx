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
} from 'lucide-react';
import { ProgressClaimChart } from '@/components/charts/progress-claim-chart';
import type { Project, Variation, RequestForInformation as Rfi, ExtensionOfTime as Eot } from '@/lib/types';
import { useState, useEffect } from 'react';


// Mock data to replace Firebase
const mockProjects: Project[] = [
  {
    id: 'project-1',
    name: 'Downtown Tower',
    client: 'Acme Corporation',
    startDate: '2024-01-15',
    finishDate: '2025-06-30',
    contractTotal: 50000000,
    companyId: 'mock-company',
  },
  {
    id: 'project-2',
    name: 'Suburban Mall',
    client: 'Global Retail Inc.',
    startDate: '2023-08-01',
    finishDate: '2024-12-20',
    contractTotal: 75000000,
    companyId: 'mock-company',
  },
];

const mockVariations: Variation[] = [
    { id: 'v1', projectId: 'project-1', voNo: 'VO1', description: 'Additional floor', value: 500000, eotDays: 10, status: 'Approved' },
];

const mockRfis: Rfi[] = [
    { id: 'rfi1', projectId: 'project-1', rfiNo: 1, subject: 'Foundation specs', details: '...', dateRequested: '2024-02-01', dateDue: '2024-02-08' },
];

const mockEots: Eot[] = [
    { id: 'eot1', projectId: 'project-1', eotNo: 1, reason: 'Weather delay', daysRequested: 5, dateRequested: '2024-03-01', status: 'Pending' },
];


function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-medium text-muted-foreground">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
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
    const foundProject = mockProjects.find(p => p.id === projectId) || null;
    setProject(foundProject);

    const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
    const allVariations = savedVariationsRaw
      ? JSON.parse(savedVariationsRaw)
      : mockVariations.filter(v => v.projectId === projectId);
    setVariations(allVariations);
    
    const savedRfisRaw = localStorage.getItem(`rfis_${projectId}`);
    const allRfis = savedRfisRaw
      ? JSON.parse(savedRfisRaw)
      : mockRfis.filter(r => r.projectId === projectId);
    setRfis(allRfis);

    const savedEotsRaw = localStorage.getItem(`eots_${projectId}`);
    const allEots = savedEotsRaw
      ? JSON.parse(savedEotsRaw)
      : mockEots.filter(e => e.projectId === projectId);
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

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Client"
          value={project.client}
          icon={<FileText className="h-5 w-5" />}
        />
        <StatCard
          title="Start Date"
          value={new Date(project.startDate).toLocaleDateString()}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatCard
          title="Finish Date"
          value={new Date(project.finishDate).toLocaleDateString()}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatCard
          title="Contract Total"
          value={`$${(project.contractTotal / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          title="Variations Total"
          value={`$${(variationsTotal / 1000000).toFixed(2)}M`}
          icon={<Plus className="h-5 w-5" />}
        />
        <StatCard
          title="Revised Total"
          value={`$${((project.contractTotal + variationsTotal) / 1000000).toFixed(2)}M`}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          title="Open RFIs"
          value={openRfis.toString()}
          icon={<HelpCircle className="h-5 w-5" />}
        />
        <StatCard
          title="Pending EOTs"
          value={pendingEots.toString()}
          icon={<Clock className="h-5 w-5" />}
        />
      </div>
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
