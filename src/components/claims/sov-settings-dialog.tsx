'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { Project, SovItem } from '@/lib/types';
import { PlusCircle, Trash2 } from 'lucide-react';
import { useSov } from '@/hooks/use-sov';
import { useState, useEffect } from 'react';

type SovSettingsDialogProps = {
  children: React.ReactNode;
  projectId: string;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

export function SovSettingsDialog({
  children,
  projectId,
}: SovSettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { sovItems, addItem, updateItem, deleteItem, totalValue } = useSov(projectId);
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    if (open) {
      const savedProjectsRaw = localStorage.getItem('projects');
      const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
      const foundProject = allProjects.find((p: Project) => p.id === projectId);
      setProject(foundProject || null);
    }
  }, [open, projectId]);

  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemValue, setNewItemValue] = useState('');

  const handleAddItem = () => {
    if (!newItemDescription.trim() || !newItemValue.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please enter a description and value for the new item.',
      });
      return;
    }
    addItem({
      description: newItemDescription,
      value: parseFloat(newItemValue),
    });
    setNewItemDescription('');
    setNewItemValue('');
  };
  
  const handleSaveChanges = () => {
    toast({
      title: 'Success',
      description: 'Schedule of Values has been saved.',
    });
    setOpen(false);
  }
  
  const difference = (project?.contractTotal || 0) - totalValue;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Schedule of Values (SOV) Settings</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="h-96 overflow-y-auto rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 bg-muted">
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[200px] text-right">Value</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sovItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          updateItem(item.id, { description: e.target.value })
                        }
                        className="h-8 border-none focus-visible:ring-1"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        value={item.value}
                        onChange={(e) =>
                          updateItem(item.id, {
                            value: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="h-8 border-none text-right focus-visible:ring-1"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteItem(item.id)}
                        className="h-8 w-8"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                 {/* New Item Input Row */}
                <TableRow>
                  <TableCell>
                    <Input
                      placeholder="Enter new item description..."
                      value={newItemDescription}
                      onChange={(e) => setNewItemDescription(e.target.value)}
                      className="h-8"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={newItemValue}
                      onChange={(e) => setNewItemValue(e.target.value)}
                      className="h-8 text-right"
                    />
                  </TableCell>
                  <TableCell>
                    <Button onClick={handleAddItem} size="sm" className="h-8">
                      <PlusCircle className="mr-2 h-4 w-4" /> Add
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <div className='grid grid-cols-3 gap-4'>
            <div className='flex justify-start items-center gap-4 p-2 bg-muted rounded-md'>
              <span className='font-semibold'>Contract Value:</span>
              <span className='font-bold text-lg'>{formatCurrency(project?.contractTotal || 0)}</span>
            </div>
            <div className='flex justify-start items-center gap-4 p-2 bg-muted rounded-md'>
              <span className='font-semibold'>SOV Total:</span>
              <span className='font-bold text-lg'>{formatCurrency(totalValue)}</span>
            </div>
            <div className='flex justify-start items-center gap-4 p-2 bg-muted rounded-md'>
              <span className='font-semibold'>Difference:</span>
              <span className={`font-bold text-lg ${difference !== 0 ? 'text-destructive' : ''}`}>{formatCurrency(difference)}</span>
            </div>
          </div>
        </div>
        <DialogFooter>
           <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
          <Button onClick={handleSaveChanges}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
