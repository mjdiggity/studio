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
  TableFooter,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useParams } from 'next/navigation';
import { Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Variation } from '@/lib/types';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { AddVariationForm } from '@/components/variations/add-variation-form';
import { EditVariationForm } from '@/components/variations/edit-variation-form';

const createSyncedStore = <T,>(keyPrefix: string) => {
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
    
    const getInitialState = () => {
      if (memoryState.has(id)) return memoryState.get(id)!;
      if (typeof window !== 'undefined') {
        try {
          const savedData = window.localStorage.getItem(storeKey);
          const data = savedData ? JSON.parse(savedData) : [];
          memoryState.set(id, data);
          return data;
        } catch (e) {
          console.error(`Failed to initialize ${storeKey} from localStorage:`, e);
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

      const callback = (data: T[]) => {
        setState(data);
      };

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

    const addItem = (newItem: Omit<T, 'id' | 'projectId'>) => {
        const currentData = memoryState.get(id) || [];
        const fullNewItem = { ...newItem, id: `item-${Date.now()}`, projectId: id } as T;
        updateStateAndNotify(id, [...currentData, fullNewItem]);
    };
    
    const updateItem = (itemId: string, updates: Partial<T>) => {
        const currentData = memoryState.get(id) || [];
        const updatedData = currentData.map(item => (item as any).id === itemId ? { ...item, ...updates } : item);
        updateStateAndNotify(id, updatedData);
    }

    return { state, isLoading, addItem, updateItem };
  };

  return { useStore };
};

const variationsStore = createSyncedStore<Variation>('variations');

export default function ProjectVariationsPage() {
  const params = useParams();
  const projectId = params.id as string;
  const { state: projectVariations, isLoading, addItem, updateItem } = variationsStore.useStore(projectId);

  const handleAddVariation = useCallback((newVariationData: Omit<Variation, 'id' | 'projectId'>) => {
    const currentVariations = projectVariations || [];
    const lastVoNum = currentVariations
      .map(v => parseInt(v.voNo.replace('VO-', ''), 10))
      .filter(n => !isNaN(n))
      .reduce((max, num) => Math.max(max, num), 0);
    const nextVoNo = `VO-${String(lastVoNum + 1).padStart(2, '0')}`;
      
    addItem({ ...newVariationData, voNo: nextVoNo } as Omit<Variation, 'id' | 'projectId'>);
  }, [addItem, projectVariations]);

  const handleUpdateVariation = useCallback((updatedVariation: Variation) => {
    updateItem(updatedVariation.id, updatedVariation);
  }, [updateItem]);

  const nextVoNo = useMemo(() => {
    if(!projectVariations) return 'VO-01';
    const lastVoNum = projectVariations
      .map(v => parseInt(v.voNo.replace('VO-', ''), 10))
      .filter(n => !isNaN(n))
      .reduce((max, num) => Math.max(max, num), 0);
    return `VO-${String(lastVoNum + 1).padStart(2, '0')}`;
  }, [projectVariations]);

  const approvedTotal = useMemo(() => {
    if(!projectVariations) return 0;
    return projectVariations
        .filter(v => v.status === 'Approved')
        .reduce((sum, v) => sum + v.value, 0);
  }, [projectVariations]);


  if (isLoading) {
    return <div>Loading variations...</div>;
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const getStatusClass = (status: 'Proposed' | 'Approved' | 'Rejected') => {
    switch (status) {
      case 'Approved':
        return 'bg-green-600';
      case 'Rejected':
        return 'bg-red-600';
      case 'Proposed':
        return 'bg-blue-600';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Variations</CardTitle>
        <AddVariationForm onVariationAdded={handleAddVariation} nextVoNo={nextVoNo} />
      </CardHeader>
      <CardContent>
       {projectVariations && projectVariations.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>VO No.</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-center">EOT Days</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectVariations.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-medium">{v.voNo}</TableCell>
                <TableCell>{v.description}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(v.value)}
                </TableCell>
                <TableCell className="text-center">{v.eotDays}</TableCell>
                <TableCell>
                  <Badge className={cn(getStatusClass(v.status))}>
                    {v.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {v.attachmentUrl && (
                    <Button variant="ghost" size="icon">
                      <Paperclip className="h-4 w-4" />
                    </Button>
                  )}
                  <EditVariationForm variation={v} onVariationUpdated={handleUpdateVariation} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
                <TableCell colSpan={2} className="font-bold text-right">Total Approved</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(approvedTotal)}</TableCell>
                <TableCell colSpan={3}></TableCell>
            </TableRow>
          </TableFooter>
        </Table>
         ) : (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
                <h3 className="mt-4 text-lg font-semibold">No Variations Found</h3>
                <p className="mb-4 mt-2 text-sm text-muted-foreground">
                Get started by adding your first project variation.
                </p>
                <AddVariationForm onVariationAdded={handleAddVariation} nextVoNo={nextVoNo} />
            </div>
        )}
      </CardContent>
    </Card>
  );
}
