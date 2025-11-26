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
import type { Variation } from '@/lib/types';
import { PlusCircle } from 'lucide-react';

const variationFormSchema = z.object({
  voNo: z.string().min(1, 'VO No. is required'),
  description: z.string().min(1, 'Description is required'),
  value: z.coerce.number().min(0, 'Value must be a positive number'),
  eotDays: z.coerce.number().min(0, 'EOT days must be a positive number'),
  status: z.enum(['Proposed', 'Approved', 'Rejected']),
});

type VariationFormValues = z.infer<typeof variationFormSchema>;

type AddVariationFormProps = {
  onVariationAdded: (variation: Omit<Variation, 'id' | 'projectId'>) => void;
  nextVoNo: string;
};

export function AddVariationForm({ onVariationAdded, nextVoNo }: AddVariationFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<VariationFormValues>({
    resolver: zodResolver(variationFormSchema),
    defaultValues: {
      voNo: nextVoNo,
      description: '',
      value: 0,
      eotDays: 0,
      status: 'Proposed',
    },
  });

  useEffect(() => {
    form.setValue('voNo', nextVoNo);
  }, [nextVoNo, form]);


  const onSubmit = (values: VariationFormValues) => {
    onVariationAdded(values);

    toast({
      title: 'Variation Created',
      description: `${values.voNo} has been successfully created.`,
    });

    const nextNum = parseInt(nextVoNo.replace('VO-', ''), 10) + 1;

    form.reset({
      voNo: `VO-${String(nextNum).padStart(2, '0')}`,
      description: '',
      value: 0,
      eotDays: 0,
      status: 'Proposed',
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Variation
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Variation</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="voNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>VO No.</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Value</FormLabel>
                    <FormControl>
                        <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="eotDays"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>EOT Days</FormLabel>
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
                      <SelectItem value="Proposed">Proposed</SelectItem>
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
              <Button type="submit">Create Variation</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
