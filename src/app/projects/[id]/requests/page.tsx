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
import { rfis, eots } from '@/lib/data';
import { Mail, PlusCircle } from 'lucide-react';

function RfiTab({ projectId }: { projectId: string }) {
  const projectRfis = rfis.filter((r) => r.projectId === projectId);
  const outlookMailTo = (rfi: typeof projectRfis[0]) => {
      const subject = `RFI: ${rfi.rfiNo} - ${rfi.question}`;
      const body = `Dear Team,\n\nPlease provide information regarding the following RFI:\n\n${rfi.question}\n\nThank you.`;
      return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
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
            {projectRfis.map((rfi) => (
              <TableRow key={rfi.id}>
                <TableCell className="font-medium">{rfi.rfiNo}</TableCell>
                <TableCell>{new Date(rfi.date).toLocaleDateString()}</TableCell>
                <TableCell>{rfi.question}</TableCell>
                <TableCell>
                  <Badge variant={rfi.status === 'Open' ? 'destructive' : 'default'}>
                    {rfi.status}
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
  const projectEots = eots.filter((e) => e.projectId === projectId);
  const getStatusClass = (status: 'Pending' | 'Approved' | 'Rejected') => {
    switch (status) {
      case 'Approved':
        return 'bg-green-600';
      case 'Rejected':
        return 'bg-red-600';
      case 'Pending':
        return 'bg-blue-600';
    }
  }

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
            {projectEots.map((eot) => (
              <TableRow key={eot.id}>
                <TableCell className="font-medium">{eot.eotNo}</TableCell>
                <TableCell>{new Date(eot.date).toLocaleDateString()}</TableCell>
                <TableCell>{eot.description}</TableCell>
                <TableCell className="text-center">{eot.daysClaimed}</TableCell>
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
  params: { id: string };
}) {
  return (
    <Tabs defaultValue="rfi">
      <TabsList>
        <TabsTrigger value="rfi">RFI Register</TabsTrigger>
        <TabsTrigger value="eot">EOT Register</TabsTrigger>
      </TabsList>
      <TabsContent value="rfi" className="mt-4">
        <RfiTab projectId={params.id} />
      </TabsContent>
      <TabsContent value="eot" className="mt-4">
        <EotTab projectId={params.id} />
      </TabsContent>
    </Tabs>
  );
}
