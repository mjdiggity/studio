'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { Project, Claim } from '@/lib/types';
import { useEffect, useState } from 'react';

export function ProgressClaimChart({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [projectClaims, setProjectClaims] = useState<Claim[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fetch project
    const savedProjectsRaw = localStorage.getItem('projects');
    const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
    const foundProject = allProjects.find((p: Project) => p.id === projectId);
    setProject(foundProject || null);
    
    // Fetch claims
    const savedClaimsRaw = localStorage.getItem(`claims_${projectId}`);
    const allClaims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];
    setProjectClaims(allClaims.filter((c: Claim) => c.status === 'Approved'));

    setIsLoading(false);
  }, [projectId]);

  if (isLoading || !project) return null;

  const totalClaimed = projectClaims.reduce((acc, claim) => {
    if (!claim.claimItems) return acc;
    return (
      acc +
      claim.claimItems.reduce((itemAcc, item) => itemAcc + item.thisPeriod, 0)
    );
  }, 0);

  const balance = project.contractTotal - totalClaimed;

  const data = [
    {
      name: project.name,
      claimed: totalClaimed,
      balance: balance,
    },
  ];

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(2)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value}`;
  };

  return (
    <div className="h-[150px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
          stackOffset="expand"
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" hide domain={[0, 1]} />
          <YAxis type="category" dataKey="name" hide />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${formatCurrency(value)} (${(
                (value / project.contractTotal) *
                100
              ).toFixed(1)}%)`,
              name,
            ]}
          />
          <Legend
            formatter={(value) => (
              <span className="capitalize text-muted-foreground">{value}</span>
            )}
          />
          <Bar
            dataKey="claimed"
            stackId="a"
            fill="hsl(var(--chart-1))"
            name="Total Claimed"
          />
          <Bar
            dataKey="balance"
            stackId="a"
            fill="hsl(var(--chart-5))"
            name="Balance"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
