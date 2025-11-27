'use client';
import { useMemo } from 'react';
import {
  format,
  isValid,
  eachMonthOfInterval,
  startOfMonth,
  endOfMonth,
  differenceInDays,
  addDays,
} from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog';
import { EditScheduleItemForm } from '../schedule/edit-schedule-item-form';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ScheduleItem } from '@/lib/types';
import { useSchedule } from '@/hooks/use-schedule';

type GanttChartProps = {
  projectId: string;
  tasks: ScheduleItem[];
  projectStartDate: string;
  projectFinishDate: string;
};

const TASK_HEIGHT = 40;
const TASK_TOP_MARGIN = 16;
const HEADER_HEIGHT = 40;

export function GanttChart({
  projectId,
  tasks,
  projectStartDate,
  projectFinishDate,
}: GanttChartProps) {
  const { deleteTask } = useSchedule(projectId);

  const { months, totalDays, dateToPositionX } = useMemo(() => {
    const start = new Date(projectStartDate);
    const end = new Date(projectFinishDate);
    if (!isValid(start) || !isValid(end) || start > end) {
      return { months: [], totalDays: 0, dateToPositionX: () => 0 };
    }

    const intervalMonths = eachMonthOfInterval({ start, end });
    const totalDiffDays = differenceInDays(end, start) + 1;

    const dateToX = (date: Date): number => {
      if (!isValid(date)) return 0;
      const daysFromStart = differenceInDays(date, start);
      return (daysFromStart / totalDiffDays) * 100;
    };

    return {
      months: intervalMonths,
      totalDays: totalDiffDays,
      dateToPositionX: dateToX,
    };
  }, [projectStartDate, projectFinishDate]);

  return (
    <div className="w-full overflow-hidden rounded-lg border">
      <div
        className="grid grid-cols-[minmax(600px,1fr)_2fr]"
        style={{
          height: `${
            tasks.length * (TASK_HEIGHT + TASK_TOP_MARGIN) + HEADER_HEIGHT + 40
          }px`,
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 grid grid-cols-[80px_1fr_100px_100px_100px] items-center border-b border-r bg-muted/50 p-2 font-semibold"
          style={{ height: `${HEADER_HEIGHT}px` }}
        >
          <div className="text-sm">Actions</div>
          <div className="text-sm">Task Name</div>
          <div className="text-sm text-center">Start</div>
          <div className="text-sm text-center">Finish</div>
          <div className="text-sm text-center">% Complete</div>
        </div>
        <div
          className="sticky top-0 z-10 border-b bg-muted/50"
          style={{ height: `${HEADER_HEIGHT}px` }}
        >
          <div className="relative h-full">
            {months.map((month, index) => {
              const monthStart = startOfMonth(month);
              const monthEnd = endOfMonth(month);
              const left = dateToPositionX(monthStart);
              const right = dateToPositionX(addDays(monthEnd, 1));
              const width = right - left;

              return (
                <div
                  key={index}
                  className="absolute flex h-full items-center justify-center border-r"
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  <span className="text-sm font-semibold">
                    {format(month, 'MMM yyyy')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Task List Body */}
        <div className="border-r">
          {tasks.map((task, index) => (
            <div
              key={task.id}
              className="grid grid-cols-[80px_1fr_100px_100px_100px] items-center border-b"
              style={{ height: `${TASK_HEIGHT + TASK_TOP_MARGIN}px` }}
            >
              <div className="flex items-center justify-center gap-1 p-2">
                <EditScheduleItemForm task={task} />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground opacity-70 hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently
                        delete the task.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteTask(task.id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              <span className="truncate pr-2 text-sm">{task.name}</span>
              <span className="text-center text-sm text-muted-foreground">
                {isValid(new Date(task.startDate))
                  ? format(new Date(task.startDate), 'dd/MM/yy')
                  : ''}
              </span>
              <span className="text-center text-sm text-muted-foreground">
                {isValid(new Date(task.finishDate))
                  ? format(new Date(task.finishDate), 'dd/MM/yy')
                  : ''}
              </span>
              <span className="text-center text-sm font-medium">
                {task.percentageComplete}%
              </span>
            </div>
          ))}
        </div>

        {/* Gantt Bars Body */}
        <div className="relative">
          {tasks.map((task, index) => {
            const taskStart = new Date(task.startDate);
            const taskEnd = new Date(task.finishDate);
            if (!isValid(taskStart) || !isValid(taskEnd)) return null;

            const leftPercent = dateToPositionX(taskStart);
            const rightPercent = dateToPositionX(addDays(taskEnd, 1));
            const widthPercent = rightPercent - leftPercent;

            return (
              <div
                key={task.id}
                className="absolute"
                style={{
                  top: `${
                    index * (TASK_HEIGHT + TASK_TOP_MARGIN) +
                    TASK_TOP_MARGIN / 2
                  }px`,
                  left: `${leftPercent}%`,
                  width: `${widthPercent}%`,
                  height: `${TASK_HEIGHT}px`,
                }}
              >
                <div
                  className="relative h-full rounded bg-[#F58220]/50"
                  title={`${task.name}: ${task.percentageComplete}%`}
                >
                  <div
                    className="h-full rounded bg-[#F58220]"
                    style={{ width: `${task.percentageComplete}%` }}
                  />
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap pr-2 text-xs font-medium text-white mix-blend-difference">
                    {task.name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
