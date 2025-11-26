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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { ExtensionOfTime } from '@/lib/types';
import { PlusCircle } from 'lucide-react';
import { Textarea } from '../ui/textarea';

const eotFormSchema = z.object({
  dateRequested: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  reason: z.string().min(1, 'Reason is required'),
  daysRequested: z.coerce.number().min(1, 'Must be at least 1 day'),
});

type EotFormValues = z.infer<typeof eotFormSchema>;

type AddEotFormProps = {
  onEotAdded: (eot: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => void;
  nextEotNo: number;
};

export function AddEotForm({ onEotAdded, nextEotNo }: AddEotFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<EotFormValues>({
    resolver: zodResolver(eotFormSchema),
    defaultValues: {
      dateRequested: new Date().toISOString().split('T')[0],
      reason: '',
      daysRequested: 0,
    },
  });

  const onSubmit = (values: EotFormValues) => {
    onEotAdded(values);

    toast({
      title: 'EOT Created',
      description: `EOT-${String(nextEotNo).padStart(2,'0')} has been successfully created.`,
    });

    form.reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add EOT
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New EOT</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="dateRequested"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date Requested</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for EOT</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="daysRequested"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Days Requested</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Create EOT</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
