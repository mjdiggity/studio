'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Mail, PlusCircle } from 'lucide-react';
import type { RequestForInformation, ExtensionOfTime } from '@/lib/types';
import { use } from 'react';

function RfiTab({ projectId }: { projectId: string }) {
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const rfiQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects', projectId, 'requestsForInformation')
  }, [firestore, companyId, projectId, user]);
  const { data: projectRfis, isLoading } = useCollection<RequestForInformation>(rfiQuery);

  const outlookMailTo = (rfi: RequestForInformation) => {
    const subject = `RFI: ${rfi.id} - ${rfi.subject}`;
    const body = `Dear Team,\n\nPlease provide information regarding the following RFI:\n\n${rfi.details}\n\nThank you.`;
    return `mailto:?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  if (isLoading) return <div>Loading RFIs...</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>RFI Register</CardTitle>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add RFI
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>RFI No.</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Question</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectRfis?.map((rfi) => (
              <TableRow key={rfi.id}>
                <TableCell className="font-medium">{rfi.id}</TableCell>
                <TableCell>
                  {new Date(rfi.dateRequested).toLocaleDateString()}
                </TableCell>
                <TableCell>{rfi.subject}</TableCell>
                <TableCell>
                  <Badge variant={!rfi.answer ? 'destructive' : 'default'}>
                    {!rfi.answer ? 'Open' : 'Closed'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <a href={outlookMailTo(rfi)}>
                    <Button variant="ghost" size="icon">
                      <Mail className="h-4 w-4" />
                    </Button>
                  </a>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function EotTab({ projectId }: { projectId: string }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const companyId = 'acme-inc'; // Static companyId

    const eotQuery = useMemoFirebase(() => {
      if (!firestore || !companyId || !projectId || !user) return null;
      return collection(firestore, 'companies', companyId, 'projects', projectId, 'extensionsOfTime')
    }, [firestore, companyId, projectId, user]);
    const { data: projectEots, isLoading } = useCollection<ExtensionOfTime>(eotQuery);


  const getStatusClass = (status: 'Pending' | 'Approved' | 'Rejected') => {
    switch (status) {
      case 'Approved':
        return 'bg-green-600';
      case 'Rejected':
        return 'bg-red-600';
      case 'Pending':
        return 'bg-blue-600';
    }
  };

  if (isLoading) return <div>Loading EOTs...</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>EOT Register</CardTitle>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add EOT
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>EOT No.</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-center">Days Claimed</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectEots?.map((eot) => (
              <TableRow key={eot.id}>
                <TableCell className="font-medium">{eot.id}</TableCell>
                <TableCell>
                  {new Date(eot.dateRequested).toLocaleDateString()}
                </TableCell>
                <TableCell>{eot.reason}</TableCell>
                <TableCell className="text-center">{eot.daysRequested}</TableCell>
                <TableCell>
                  <Badge className={getStatusClass(eot.status)}>{eot.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default function ProjectRequestsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = use(params);
  return (
    <Tabs defaultValue="rfi">
      <TabsList>
        <TabsTrigger value="rfi">RFI Register</TabsTrigger>
        <TabsTrigger value="eot">EOT Register</TabsTrigger>
      </TabsList>
      <TabsContent value="rfi" className="mt-4">
        <RfiTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="eot" className="mt-4">
        <EotTab projectId={projectId} />
      </TabsContent>
    </Tabs>
  );
}
