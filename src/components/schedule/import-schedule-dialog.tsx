
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { parseSchedule } from '@/ai/flows/parse-schedule-flow';
import { Upload } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { ScheduleItem } from '@/lib/types';


const sampleData = `ID,Task Name,Start,Finish
1,Project Kick-off,2024-08-01,2024-08-02
2,Requirement Gathering,2024-08-03,2024-08-10
3,Design Phase,2024-08-11,2024-08-25
4,Development Sprint 1,2024-08-26,2024-09-08`;

type ImportScheduleDialogProps = {
  projectId: string;
  onTasksImported: (newTasks: Omit<ScheduleItem, 'id' | 'projectId' | 'percentageComplete'>[]) => void;
};

export function ImportScheduleDialog({ projectId, onTasksImported }: ImportScheduleDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [scheduleText, setScheduleText] = useState(sampleData);
  const { toast } = useToast();

  const handleImport = async () => {
    if (!scheduleText.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please paste schedule data into the text area.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await parseSchedule({ scheduleText });
      if (result.tasks && result.tasks.length > 0) {
        onTasksImported(result.tasks);
        toast({
          title: 'Import Successful',
          description: `${result.tasks.length} tasks have been added to your schedule.`,
        });
        setOpen(false);
      } else {
        toast({
          variant: 'destructive',
          title: 'Import Failed',
          description: 'The AI could not parse any tasks from the provided text. Please check the format.',
        });
      }
    } catch (error) {
      console.error('Failed to parse schedule', error);
      toast({
        variant: 'destructive',
        title: 'An Error Occurred',
        description: 'Failed to import schedule. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" />
          Import from MS Project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Schedule</DialogTitle>
          <DialogDescription>
            Paste the content from your schedule file (e.g., CSV, text) below. The AI will parse the tasks, start dates, and finish dates.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Textarea
            placeholder="Paste your schedule data here..."
            value={scheduleText}
            onChange={(e) => setScheduleText(e.target.value)}
            className="h-64"
          />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handleImport} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Import Tasks
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
