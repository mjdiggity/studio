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
import type { RequestForInformation } from '@/lib/types';
import { PlusCircle } from 'lucide-react';
import { Textarea } from '../ui/textarea';

const rfiFormSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  details: z.string().min(1, 'Details are required'),
  dateRequested: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  dateDue: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
});

type RfiFormValues = z.infer<typeof rfiFormSchema>;

type AddRfiFormProps = {
  onRfiAdded: (rfi: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => void;
  nextRfiNo: number;
};

export function AddRfiForm({ onRfiAdded, nextRfiNo }: AddRfiFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  
  const today = new Date();
  const dueDate = new Date();
  dueDate.setDate(today.getDate() + 7);

  const form = useForm<RfiFormValues>({
    resolver: zodResolver(rfiFormSchema),
    defaultValues: {
      subject: '',
      details: '',
      dateRequested: today.toISOString().split('T')[0],
      dateDue: dueDate.toISOString().split('T')[0],
    },
  });

  const onSubmit = (values: RfiFormValues) => {
    onRfiAdded(values);

    toast({
      title: 'RFI Created',
      description: `RFI-${String(nextRfiNo).padStart(2, '0')} has been successfully created.`,
    });

    form.reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add RFI
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New RFI</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="details"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Details/Question</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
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
                name="dateDue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date Due</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Create RFI</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
