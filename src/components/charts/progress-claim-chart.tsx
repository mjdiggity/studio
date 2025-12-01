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
import { useEffect, useState, useMemo } from 'react';
import { useProjects } from '@/hooks/use-projects';
import { useClaims } from '@/hooks/use-claims';

export function ProgressClaimChart({ projectId }: { projectId: string }) {
  const { projects, isLoading: isProjectsLoading } = useProjects();
  const { claims, isLoading: isClaimsLoading } = useClaims(projectId);
  
  const project = useMemo(() => {
    return projects.find((p: Project) => p.id === projectId);
  }, [projects, projectId]);

  const approvedClaims = useMemo(() => {
    return claims.filter((c: Claim) => c.status === 'Approved');
  }, [claims]);

  const isLoading = isProjectsLoading || isClaimsLoading;

  if (isLoading || !project) return null;

  const totalClaimed = approvedClaims.reduce((acc, claim) => {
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
