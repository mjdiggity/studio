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
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { RequestForInformation } from '@/lib/types';
import { Edit } from 'lucide-react';
import { Textarea } from '../ui/textarea';

const rfiFormSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  details: z.string().min(1, 'Details are required'),
  answer: z.string().optional(),
  dateAnswered: z.string().optional(),
});

type RfiFormValues = z.infer<typeof rfiFormSchema>;

type EditRfiFormProps = {
  rfi: RequestForInformation;
  onRfiUpdated: (rfi: RequestForInformation) => void;
};

export function EditRfiForm({ rfi, onRfiUpdated }: EditRfiFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<RfiFormValues>({
    resolver: zodResolver(rfiFormSchema),
    defaultValues: {
      subject: rfi.subject,
      details: rfi.details,
      answer: rfi.answer || '',
      dateAnswered: rfi.dateAnswered || '',
    },
  });

  useEffect(() => {
    form.reset({
      ...rfi,
      answer: rfi.answer || '',
      dateAnswered: rfi.dateAnswered || '',
    });
  }, [rfi, form]);

  const onSubmit = (values: RfiFormValues) => {
    // If an answer is provided and there wasn't one before, set the answered date.
    if (values.answer && !rfi.answer) {
        values.dateAnswered = new Date().toISOString().split('T')[0];
    }
    // If the answer is cleared, clear the answered date.
    if (!values.answer) {
        values.dateAnswered = undefined;
    }

    onRfiUpdated({
      ...rfi,
      ...values,
    });

    toast({
      title: 'RFI Updated',
      description: `RFI-${String(rfi.rfiNo).padStart(2, '0')} has been updated.`,
    });

    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit RFI No. {`RFI-${String(rfi.rfiNo).padStart(2, '0')}`}</DialogTitle>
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
            <FormField
              control={form.control}
              name="answer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Answer</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             {form.watch('answer') && (
                <FormField
                control={form.control}
                name="dateAnswered"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Date Answered</FormLabel>
                    <FormControl>
                        <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
