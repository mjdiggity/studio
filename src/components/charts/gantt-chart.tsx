'use client';
import { useSchedule } from '@/hooks/use-schedule';
import { format, isValid } from 'date-fns';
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

  const { dateRange, totalDays } = useMemo(() => {
    const start = new Date(projectStartDate);
    const end = new Date(projectFinishDate);
    if (!isValid(start) || !isValid(end)) {
      return { dateRange: [], totalDays: 0 };
    }
    const range = [];
    let current = start;
    let days = 0;
    while (current <= end) {
      range.push(new Date(current));
      current.setDate(current.getDate() + 1);
      days++;
    }
    return { dateRange: range, totalDays: days };
  }, [projectStartDate, projectFinishDate]);
  
  const getDayPosition = (date: Date) => {
    const start = new Date(projectStartDate);
    if(!isValid(date) || !isValid(start)) return 0;
    const diffTime = Math.abs(date.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="w-full overflow-x-auto border rounded-lg">
      <div className="relative grid min-w-[1800px]">

        {/* HEADER ROW */}
        <div 
          className="sticky top-0 z-10 grid bg-muted/50 border-b font-semibold"
          style={{
            gridTemplateColumns: `100px 250px 100px 100px 100px 1fr`,
          }}
        >
          <div className="flex items-center border-r p-2">Actions</div>
          <div className="flex items-center border-r p-2">Task Name</div>
          <div className="flex items-center border-r p-2">Start Date</div>
          <div className="flex items-center border-r p-2">Finish Date</div>
          <div className="flex items-center border-r p-2">% Complete</div>
          <div className="flex items-center p-2">Timeline</div>
        </div>

        {/* TASK ROWS */}
        {tasks.map((task, rowIndex) => {
          const taskStart = new Date(task.startDate);
          const taskEnd = new Date(task.finishDate);

          if (!isValid(taskStart) || !isValid(taskEnd)) {
            console.warn(`Skipping task with invalid date: ${task.name}`);
            return null;
          }

          const startDay = getDayPosition(taskStart);
          const duration = Math.ceil(Math.abs(taskEnd.getTime() - taskStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
          const left = (startDay / totalDays) * 100;
          const width = (duration / totalDays) * 100;

          return (
            <div
              key={task.id}
              className="grid contents text-sm"
              style={{
                gridTemplateColumns: `100px 250px 100px 100px 100px 1fr`,
                 backgroundColor: rowIndex % 2 === 0 ? 'transparent' : 'hsl(var(--muted)/0.3)',
              }}
            >
              <div className="flex items-center gap-1 border-r p-2">
                  <EditScheduleItemForm task={task} />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                       <Button variant="ghost" size="icon" className="text-muted-foreground opacity-70 hover:opacity-100 h-8 w-8">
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
              <div className="border-r p-2 flex items-center truncate">{task.name}</div>
              <div className="border-r p-2 flex items-center text-muted-foreground">{format(taskStart, 'dd/MM/yy')}</div>
              <div className="border-r p-2 flex items-center text-muted-foreground">{format(taskEnd, 'dd/MM/yy')}</div>
              <div className="border-r p-2 flex items-center text-muted-foreground">{task.percentageComplete}%</div>
              <div className="relative border-b" style={{ gridColumn: '6 / 7' }}>
                  <div
                    className="absolute my-2 h-6 rounded-sm flex items-center bg-[#989898]/50"
                    style={{ left: `${left}%`, width: `${width}%` }}
                    title={`${task.name}: ${task.percentageComplete}%`}
                  >
                    <div
                      className="h-full rounded-sm bg-[#989898]"
                      style={{ width: `${task.percentageComplete}%` }}
                    ></div>
                    <span className="absolute left-2 text-xs font-medium text-white mix-blend-difference whitespace-nowrap overflow-hidden pr-2">
                      {task.name}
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
