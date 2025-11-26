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
import { Mail, PlusCircle } from 'lucide-react';
import type { RequestForInformation, ExtensionOfTime } from '@/lib/types';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const mockRfis: RequestForInformation[] = [
    { id: 'rfi-1', projectId: 'project-1', subject: 'Foundation specs', details: '...', dateRequested: '2024-02-01', dateDue: '2024-02-08', answer: 'Answer provided.' },
    { id: 'rfi-2', projectId: 'project-1', subject: 'Window material', details: '...', dateRequested: '2024-03-15', dateDue: '2024-03-22' },
];

const mockEots: ExtensionOfTime[] = [
    { id: 'eot-1', projectId: 'project-1', reason: 'Weather delay', daysRequested: 5, dateRequested: '2024-03-01', status: 'Pending', daysApproved: 0 },
    { id: 'eot-2', projectId: 'project-2', reason: 'Client-side changes', daysRequested: 10, dateRequested: '2024-01-20', status: 'Approved', daysApproved: 10 },
];

function RfiTab({ projectId }: { projectId: string }) {
  const [projectRfis, setProjectRfis] = useState<RequestForInformation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setProjectRfis(mockRfis.filter(r => r.projectId === projectId));
    setIsLoading(false);
  }, [projectId]);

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
    const [projectEots, setProjectEots] = useState<ExtensionOfTime[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setProjectEots(mockEots.filter(e => e.projectId === projectId));
        setIsLoading(false);
    }, [projectId]);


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

export default function ProjectRequestsPage() {
  const params = useParams();
  const projectId = params.id as string;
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
