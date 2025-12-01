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
import { useMemo } from 'react';
import { AddRfiForm } from '@/components/requests/add-rfi-form';
import { EditRfiForm } from '@/components/requests/edit-rfi-form';
import { AddEotForm } from '@/components/requests/add-eot-form';
import { EditEotForm } from '@/components/requests/edit-eot-form';
import { useRfi } from '@/hooks/use-rfi';
import { useEot } from '@/hooks/use-eot';

function RfiTab({ projectId }: { projectId: string }) {
  const { rfis, addRfi, updateRfi, isLoading } = useRfi(projectId);

  const handleAddRfi = (newRfiData: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => {
      addRfi(newRfiData);
  };

  const handleUpdateRfi = (updatedRfi: RequestForInformation) => {
      updateRfi(updatedRfi.id, updatedRfi);
  };

  const nextRfiNo = useMemo(() => {
    return (rfis.length > 0 ? Math.max(...rfis.map(r => r.rfiNo)) : 0) + 1;
  }, [rfis]);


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
            {rfis?.map((rfi) => (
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
    const { eots, addEot, updateEot, isLoading } = useEot(projectId);

    const handleAddEot = (newEotData: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => {
        addEot(newEotData);
    };

    const handleUpdateEot = (updatedEot: ExtensionOfTime) => {
        updateEot(updatedEot.id, updatedEot);
    };

    const nextEotNo = useMemo(() => {
      return (eots.length > 0 ? Math.max(...eots.map(e => e.eotNo)) : 0) + 1;
    }, [eots]);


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
            {eots?.map((eot) => (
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
