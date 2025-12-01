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
import type { Claim } from '@/lib/types';
import { useRouter } from 'next/navigation';

const claimFormSchema = z.object({
  claimPeriodFrom: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  claimPeriodTo: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  claimDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date',
  }),
  retentionPercentage: z.coerce.number().min(0, 'Must be positive').max(100, 'Cannot exceed 100'),
});

type ClaimFormValues = z.infer<typeof claimFormSchema>;

type AddClaimFormProps = {
  children: React.ReactNode;
  onClaimAdded: (claim: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems'>) => Promise<Claim | null>;
  projectId: string;
  isDisabled?: boolean;
};

export function AddClaimForm({ children, onClaimAdded, projectId, isDisabled }: AddClaimFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<ClaimFormValues>({
    resolver: zodResolver(claimFormSchema),
    defaultValues: {
      claimPeriodFrom: '',
      claimPeriodTo: '',
      claimDate: '',
      retentionPercentage: 5,
    },
  });

  const onSubmit = async (values: ClaimFormValues) => {
    if (isDisabled) {
        toast({
            variant: "destructive",
            title: "Cannot Create Claim",
            description: "A draft claim already exists. Please approve or delete the existing draft first.",
        });
        return;
    }
    const newClaim = await onClaimAdded(values);

    if (newClaim) {
        toast({
          title: 'Claim Created',
          description: `A new draft claim has been created. Please enter the claim details.`,
        });

        form.reset();
        setOpen(false);

        router.push(`/projects/${projectId}/claims/${newClaim.id}`);
    } else {
         toast({
            variant: "destructive",
            title: "Failed to Create Claim",
            description: "There was an error creating the claim. Please try again.",
        });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Claim</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="claimPeriodFrom"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Claim Period From</FormLabel>
                    <FormControl>
                        <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="claimPeriodTo"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Claim Period To</FormLabel>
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
              name="claimDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Claim Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="retentionPercentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Retention Percentage</FormLabel>
                  <FormControl>
                    <div className="relative">
                       <Input type="number" {...field} className="pr-6"/>
                       <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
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
              <Button type="submit">Create Claim</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}