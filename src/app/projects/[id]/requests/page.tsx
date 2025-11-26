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
import { Mail } from 'lucide-react';
import type { RequestForInformation, ExtensionOfTime } from '@/lib/types';
import { useParams } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { AddRfiForm } from '@/components/requests/add-rfi-form';
import { EditRfiForm } from '@/components/requests/edit-rfi-form';
import { AddEotForm } from '@/components/requests/add-eot-form';
import { EditEotForm } from '@/components/requests/edit-eot-form';

const mockRfis: RequestForInformation[] = [
    { id: 'rfi-1', projectId: 'project-1', rfiNo: 1, subject: 'Foundation specs', details: '...', dateRequested: '2024-02-01', dateDue: '2024-02-08', answer: 'Answer provided.' },
    { id: 'rfi-2', projectId: 'project-1', rfiNo: 2, subject: 'Window material', details: '...', dateRequested: '2024-03-15', dateDue: '2024-03-22' },
];

const mockEots: ExtensionOfTime[] = [
    { id: 'eot-1', projectId: 'project-1', eotNo: 1, reason: 'Weather delay', daysRequested: 5, dateRequested: '2024-03-01', status: 'Pending', daysApproved: 0 },
    { id: 'eot-2', projectId: 'project-2', eotNo: 1, reason: 'Client-side changes', daysRequested: 10, dateRequested: '2024-01-20', status: 'Approved', daysApproved: 10 },
];

function RfiTab({ projectId }: { projectId: string }) {
  const [projectRfis, setProjectRfis] = useState<RequestForInformation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedRfisRaw = localStorage.getItem(`rfis_${projectId}`);
    const allRfis = savedRfisRaw
      ? JSON.parse(savedRfisRaw)
      : mockRfis.filter(r => r.projectId === projectId);
    setProjectRfis(allRfis);
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) {
        localStorage.setItem(`rfis_${projectId}`, JSON.stringify(projectRfis));
    }
  }, [projectRfis, projectId, isLoading]);
  
  const handleAddRfi = (newRfiData: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => {
      const newRfi: RequestForInformation = {
          ...newRfiData,
          id: `rfi-${Date.now()}`,
          projectId: projectId,
          rfiNo: (projectRfis.length > 0 ? Math.max(...projectRfis.map(r => r.rfiNo)) : 0) + 1,
      };
      setProjectRfis(prev => [...prev, newRfi]);
  };

  const handleUpdateRfi = (updatedRfi: RequestForInformation) => {
      setProjectRfis(prev => 
          prev.map(r => r.id === updatedRfi.id ? updatedRfi : r)
      );
  };

  const nextRfiNo = useMemo(() => {
    return (projectRfis.length > 0 ? Math.max(...projectRfis.map(r => r.rfiNo)) : 0) + 1;
  }, [projectRfis]);


  const outlookMailTo = (rfi: RequestForInformation) => {
    const subject = `RFI: ${`RFI-${String(rfi.rfiNo).padStart(2, '0')}`} - ${rfi.subject}`;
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
        <AddRfiForm onRfiAdded={handleAddRfi} nextRfiNo={nextRfiNo} />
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
                <TableCell className="font-medium">{`RFI-${String(rfi.rfiNo).padStart(2, '0')}`}</TableCell>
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
                  <EditRfiForm rfi={rfi} onRfiUpdated={handleUpdateRfi} />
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
        const savedEotsRaw = localStorage.getItem(`eots_${projectId}`);
        const allEots = savedEotsRaw
          ? JSON.parse(savedEotsRaw)
          : mockEots.filter(e => e.projectId === projectId);
        setProjectEots(allEots);
        setIsLoading(false);
    }, [projectId]);

    useEffect(() => {
      if (!isLoading) {
          localStorage.setItem(`eots_${projectId}`, JSON.stringify(projectEots));
      }
    }, [projectEots, projectId, isLoading]);

    const handleAddEot = (newEotData: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => {
        const newEot: ExtensionOfTime = {
            ...newEotData,
            id: `eot-${Date.now()}`,
            projectId: projectId,
            eotNo: (projectEots.length > 0 ? Math.max(...projectEots.map(e => e.eotNo)) : 0) + 1,
            status: 'Pending',
        };
        setProjectEots(prev => [...prev, newEot]);
    };

    const handleUpdateEot = (updatedEot: ExtensionOfTime) => {
        setProjectEots(prev => 
            prev.map(e => e.id === updatedEot.id ? updatedEot : e)
        );
    };

    const nextEotNo = useMemo(() => {
      return (projectEots.length > 0 ? Math.max(...projectEots.map(e => e.eotNo)) : 0) + 1;
    }, [projectEots]);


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
        <AddEotForm onEotAdded={handleAddEot} nextEotNo={nextEotNo} />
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
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectEots?.map((eot) => (
              <TableRow key={eot.id}>
                <TableCell className="font-medium">{`EOT-${String(eot.eotNo).padStart(2, '0')}`}</TableCell>
                <TableCell>
                  {new Date(eot.dateRequested).toLocaleDateString()}
                </TableCell>
                <TableCell>{eot.reason}</TableCell>
                <TableCell className="text-center">{eot.daysRequested}</TableCell>
                <TableCell>
                  <Badge className={getStatusClass(eot.status)}>{eot.status}</Badge>
                </TableCell>
                 <TableCell className="text-right">
                    <EditEotForm eot={eot} onEotUpdated={handleUpdateEot} />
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
