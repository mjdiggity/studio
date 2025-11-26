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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { ExtensionOfTime } from '@/lib/types';
import { Edit } from 'lucide-react';
import { Textarea } from '../ui/textarea';

const eotFormSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
  daysRequested: z.coerce.number().min(0, 'Must be a positive number'),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
  daysApproved: z.coerce.number().min(0, 'Must be a positive number').optional(),
});

type EotFormValues = z.infer<typeof eotFormSchema>;

type EditEotFormProps = {
  eot: ExtensionOfTime;
  onEotUpdated: (eot: ExtensionOfTime) => void;
};

export function EditEotForm({ eot, onEotUpdated }: EditEotFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<EotFormValues>({
    resolver: zodResolver(eotFormSchema),
    defaultValues: {
      reason: eot.reason,
      daysRequested: eot.daysRequested,
      status: eot.status,
      daysApproved: eot.daysApproved,
    },
  });

  useEffect(() => {
    form.reset(eot);
  }, [eot, form]);

  const onSubmit = (values: EotFormValues) => {
    onEotUpdated({
      ...eot,
      ...values,
    });

    toast({
      title: 'EOT Updated',
      description: `EOT-${String(eot.eotNo).padStart(2, '0')} has been updated.`,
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit EOT No. {`EOT-${String(eot.eotNo).padStart(2, '0')}`}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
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
              <FormField
                control={form.control}
                name="daysApproved"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Days Approved</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Approved">Approved</SelectItem>
                      <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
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
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
