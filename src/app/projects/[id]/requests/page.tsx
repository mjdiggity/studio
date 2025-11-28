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

// Centralized store for cross-component state synchronization
const createSyncedStore = <T extends {id: string}>(keyPrefix: string) => {
    const listeners: Map<string, Set<(data: T[]) => void>> = new Map();
    const memoryState: Map<string, T[]> = new Map();

    const getStoreKey = (id: string) => `${keyPrefix}_${id}`;

    const updateStateAndNotify = (id: string, newState: T[]) => {
        const storeKey = getStoreKey(id);
        memoryState.set(id, newState);
        try {
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(storeKey, JSON.stringify(newState));
                window.dispatchEvent(new StorageEvent('storage', { key: storeKey }));
            }
        } catch (e) {
            console.error(`Failed to save ${storeKey} to localStorage:`, e);
        }
        listeners.get(id)?.forEach((listener) => listener(newState));
    };

    const useStore = (id: string) => {
        const storeKey = getStoreKey(id);
        
        const getInitialState = (): T[] => {
            if (memoryState.has(id)) return memoryState.get(id)!;
            if (typeof window !== 'undefined') {
                try {
                    const savedData = window.localStorage.getItem(storeKey);
                    const data = savedData ? JSON.parse(savedData) : [];
                    memoryState.set(id, data);
                    return data;
                } catch (e) {
                    console.error(`Failed to initialize ${storeKey} from localStorage:`, e);
                    memoryState.set(id, []);
                    return [];
                }
            }
            return [];
        };

        const [state, setState] = useState<T[]>(getInitialState);
        const [isLoading, setIsLoading] = useState(true);

        useEffect(() => {
            const initialData = getInitialState();
            setState(initialData);
            setIsLoading(false);

            const callback = (data: T[]) => setState(data);

            if (!listeners.has(id)) {
                listeners.set(id, new Set());
            }
            listeners.get(id)!.add(callback);

            const handleStorageChange = (e: StorageEvent) => {
                if (e.key === storeKey) {
                    const newData = getInitialState();
                    setState(newData);
                }
            };

            window.addEventListener('storage', handleStorageChange);

            return () => {
                listeners.get(id)?.delete(callback);
                window.removeEventListener('storage', handleStorageChange);
            };
        }, [id, storeKey]);

        const addItem = (newItem: Omit<T, 'id'>) => {
            const currentData = memoryState.get(id) || [];
            const fullNewItem = { ...newItem, id: `${keyPrefix}-${Date.now()}` } as T;
            updateStateAndNotify(id, [...currentData, fullNewItem]);
        };

        const updateItem = (itemId: string, updates: Partial<T>) => {
            const currentData = memoryState.get(id) || [];
            const updatedData = currentData.map(item => item.id === itemId ? { ...item, ...updates } : item);
            updateStateAndNotify(id, updatedData);
        };

        return { state, isLoading, addItem, updateItem };
    };

    return { useStore };
};


const rfiStore = createSyncedStore<RequestForInformation>('rfis');
const eotStore = createSyncedStore<ExtensionOfTime>('eots');


function RfiTab({ projectId }: { projectId: string }) {
  const { state: projectRfis, isLoading, addItem, updateItem } = rfiStore.useStore(projectId);

  const handleAddRfi = (newRfiData: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => {
      const currentRfis = projectRfis || [];
      const newRfiNo = (currentRfis.length > 0 ? Math.max(...currentRfis.map(r => r.rfiNo)) : 0) + 1;
      addItem({ ...newRfiData, projectId, rfiNo: newRfiNo });
  };

  const handleUpdateRfi = (updatedRfi: RequestForInformation) => {
      updateItem(updatedRfi.id, updatedRfi);
  };

  const nextRfiNo = useMemo(() => {
    const currentRfis = projectRfis || [];
    return (currentRfis.length > 0 ? Math.max(...currentRfis.map(r => r.rfiNo)) : 0) + 1;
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
    const { state: projectEots, isLoading, addItem, updateItem } = eotStore.useStore(projectId);

    const handleAddEot = (newEotData: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => {
        const currentEots = projectEots || [];
        const newEotNo = (currentEots.length > 0 ? Math.max(...currentEots.map(e => e.eotNo)) : 0) + 1;
        addItem({ ...newEotData, projectId, eotNo: newEotNo, status: 'Pending' });
    };

    const handleUpdateEot = (updatedEot: ExtensionOfTime) => {
        updateItem(updatedEot.id, updatedEot);
    };

    const nextEotNo = useMemo(() => {
      const currentEots = projectEots || [];
      return (currentEots.length > 0 ? Math.max(...currentEots.map(e => e.eotNo)) : 0) + 1;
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
