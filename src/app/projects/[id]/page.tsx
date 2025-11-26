import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { projects, variations, rfis, eots } from '@/lib/data';
import { notFound } from 'next/navigation';
import {
  FileText,
  Calendar,
  DollarSign,
  Plus,
  HelpCircle,
  Clock,
} from 'lucide-react';
import { ProgressClaimChart } from '@/components/charts/progress-claim-chart';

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

export default function ProjectContractPage({
  params,
}: {
  params: { id: string };
}) {
  const project = projects.find((p) => p.id === params.id);
  if (!project) {
    notFound();
  }

  const projectVariations = variations.filter(
    (v) => v.projectId === project.id && v.status === 'Approved'
  );
  const variationsTotal = projectVariations.reduce(
    (sum, v) => sum + v.value,
    0
  );

  const openRfis = rfis.filter(
    (r) => r.projectId === project.id && r.status === 'Open'
  ).length;
  const pendingEots = eots.filter(
    (e) => e.projectId === project.id && e.status === 'Pending'
  ).length;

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
