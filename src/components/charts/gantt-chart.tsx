'use client';
import { useSchedule } from '@/hooks/use-schedule';
import { addDays, differenceInDays, format, isValid } from 'date-fns';
import { useMemo } from 'react';
import { EditScheduleItemForm } from '../schedule/edit-schedule-item-form';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type GanttChartProps = {
  projectId: string;
  projectStartDate: string;
  projectFinishDate: string;
};

export function GanttChart({
  projectId,
  projectStartDate,
  projectFinishDate,
}: GanttChartProps) {
  const { tasks, deleteTask } = useSchedule(projectId);

  const startDate = useMemo(() => new Date(projectStartDate), [projectStartDate]);
  const endDate = useMemo(() => new Date(projectFinishDate), [projectFinishDate]);
  
  if (!isValid(startDate) || !isValid(endDate)) {
      return <div>Error: Invalid project start or finish date.</div>
  }

  const totalDays = Math.max(1, differenceInDays(endDate, startDate));

  const months = useMemo(() => {
    const monthArray = [];
    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      monthArray.push(new Date(currentDate));
      currentDate.setMonth(currentDate.getMonth() + 1);
      currentDate.setDate(1);
    }
    return monthArray;
  }, [startDate, endDate]);

  return (
    <div className="w-full overflow-x-auto">
      <div className="relative grid min-w-[1200px] grid-cols-1 gap-y-1 pt-8">
        {/* Month Headers */}
        <div
          className="sticky top-0 z-10 grid h-8 bg-background border-b"
          style={{
            gridTemplateColumns: `minmax(100px, 0.5fr) minmax(250px, 1.5fr) repeat(2, minmax(100px, 0.5fr)) minmax(100px, 0.5fr) minmax(400px, 4fr)`,
          }}
        >
          <div className="px-2 font-semibold text-muted-foreground text-sm">Actions</div>
          <div className="px-2 font-semibold text-muted-foreground text-sm">Task Name</div>
          <div className="px-2 font-semibold text-muted-foreground text-sm">Start Date</div>
          <div className="px-2 font-semibold text-muted-foreground text-sm">Finish Date</div>
          <div className="px-2 font-semibold text-muted-foreground text-sm text-center">% Complete</div>
          <div className="relative border-l">
            {months.map((month, index) => {
                const monthStart = month;
                const left =
                (differenceInDays(monthStart, startDate) / totalDays) * 100;
                return (
                  <div key={index} style={{ left: `${left}%`}} className="absolute h-full top-0">
                    <div className="absolute text-center text-xs text-muted-foreground">
                        {format(month, 'MMM yy')}
                    </div>
                    <div className="h-full w-px bg-border -ml-px mt-8"></div>
                  </div>
                );
            })}
          </div>
        </div>
        {/* Task Rows */}
        {tasks.map((task) => {
          const taskStart = new Date(task.startDate);
          const taskEnd = new Date(task.finishDate);

          if (!isValid(taskStart) || !isValid(taskEnd)) {
              console.warn(`Skipping task with invalid date: ${task.name}`);
              return null;
          }

          const left =
            (differenceInDays(taskStart, startDate) / totalDays) * 100;
          const width =
            (differenceInDays(taskEnd, taskStart) / totalDays) * 100;

          return (
            <div
              key={task.id}
              className="grid h-10 items-center border-b"
              style={{ gridTemplateColumns: `minmax(100px, 0.5fr) minmax(250px, 1.5fr) repeat(2, minmax(100px, 0.5fr)) minmax(100px, 0.5fr) minmax(400px, 4fr)` }}
            >
               <div className="text-left px-2">
                    <EditScheduleItemForm task={task} />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                         <Button variant="ghost" size="icon" className="text-muted-foreground opacity-70 hover:opacity-100">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the task.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteTask(task.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                </div>
              <div className="truncate px-2 text-sm font-medium">
                {task.name}
              </div>
               <div className="truncate px-2 text-sm text-muted-foreground">
                {format(taskStart, 'dd/MM/yyyy')}
              </div>
               <div className="truncate px-2 text-sm text-muted-foreground">
                {format(taskEnd, 'dd/MM/yyyy')}
              </div>
              <div className="truncate px-2 text-sm text-muted-foreground text-center">
                {task.percentageComplete}%
              </div>
              <div className="relative h-full w-full border-l">
                 <div
                  className="absolute top-1/2 h-6 -translate-y-1/2 rounded-sm flex items-center bg-[#989898]/50"
                  style={{ left: `${left}%`, width: `${width}%` }}
                  title={`${task.name}: ${format(
                    taskStart,
                    'dd/MM/yy'
                  )} - ${format(taskEnd, 'dd/MM/yy')}`}
                >
                  <div
                    className="h-full rounded-sm bg-[#989898]"
                    style={{ width: `${task.percentageComplete}%` }}
                  >
                  </div>
                  <span className="absolute left-2 text-xs font-medium text-white mix-blend-difference whitespace-nowrap overflow-hidden">
                    {task.name} - {task.percentageComplete}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
