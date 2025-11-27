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
import { useSchedule } from '@/hooks/use-schedule';
import type { ScheduleItem } from '@/lib/types';
import { Edit } from 'lucide-react';
import { Slider } from '../ui/slider';

const scheduleItemFormSchema = z.object({
  name: z.string().min(1, 'Task name is required'),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  finishDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  percentageComplete: z.coerce.number().min(0).max(100),
});

type ScheduleItemFormValues = z.infer<typeof scheduleItemFormSchema>;

type EditScheduleItemFormProps = {
    task: ScheduleItem;
};


export function EditScheduleItemForm({ task }: EditScheduleItemFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { updateTask } = useSchedule(task.projectId);

  const form = useForm<ScheduleItemFormValues>({
    resolver: zodResolver(scheduleItemFormSchema),
    defaultValues: task,
  });
  
  const percentageComplete = form.watch('percentageComplete');


  useEffect(() => {
    form.reset(task);
  }, [task, form]);

  const onSubmit = (values: ScheduleItemFormValues) => {
    updateTask(task.id, values);
    
    toast({
      title: 'Task Updated',
      description: `Task "${values.name}" has been successfully updated.`,
    });

    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-muted-foreground opacity-70 hover:opacity-100">
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Task Name</FormLabel>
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
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="finishDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Finish Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
             <FormField
              control={form.control}
              name="percentageComplete"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Percentage Complete: {field.value}%</FormLabel>
                  <FormControl>
                     <Slider
                        value={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                        defaultValue={[task.percentageComplete]}
                        max={100}
                        step={1}
                      />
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
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
