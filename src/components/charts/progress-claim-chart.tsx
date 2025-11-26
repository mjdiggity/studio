'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { claims, projects } from '@/lib/data';

export function ProgressClaimChart({ projectId }: { projectId: string }) {
  const project = projects.find((p) => p.id === projectId);
  const projectClaims = claims.filter((c) => c.projectId === projectId && c.status === 'Approved');
  
  if (!project) return null;

  const totalClaimed = projectClaims.reduce((acc, claim) => {
    return acc + claim.items.reduce((itemAcc, item) => itemAcc + item.thisPeriod, 0);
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
  }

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
            formatter={(value: number, name: string) => [`${formatCurrency(value)} (${(value / project.contractTotal * 100).toFixed(1)}%)`, name]}
          />
          <Legend
            formatter={(value) => <span className="capitalize text-muted-foreground">{value}</span>}
          />
          <Bar dataKey="claimed" stackId="a" fill="var(--color-chart-1)" name="Total Claimed" />
          <Bar dataKey="balance" stackId="a" fill="var(--color-chart-5)" name="Balance" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
