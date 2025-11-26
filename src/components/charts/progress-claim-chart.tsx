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
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import type { Project, Claim, ClaimItem } from '@/lib/types';

export function ProgressClaimChart({ projectId }: { projectId: string }) {
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const projectRef = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return doc(firestore, 'companies', companyId, 'projects', projectId)
  }, [firestore, companyId, projectId, user]);
  const claimsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects', projectId, 'claims')
  }, [firestore, companyId, projectId, user]);

  const { data: project, isLoading: projectLoading } = useDoc<Project>(projectRef);
  const { data: projectClaims, isLoading: claimsLoading } = useCollection<Claim>(claimsQuery);

  if (projectLoading || claimsLoading || !project) return null;

  const approvedClaims = projectClaims?.filter(c => c.status === 'Approved') || [];

  const totalClaimed = approvedClaims.reduce((acc, claim) => {
    const claimItems = (claim as any).claimItems as ClaimItem[] | undefined;
    if (!claimItems) return acc;
    return (
      acc +
      claimItems.reduce((itemAcc, item) => itemAcc + item.thisPeriod, 0)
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
            fill="var(--color-chart-1)"
            name="Total Claimed"
          />
          <Bar
            dataKey="balance"
            stackId="a"
            fill="var(--color-chart-5)"
            name="Balance"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
