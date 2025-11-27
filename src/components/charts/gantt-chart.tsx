'use client';
import { useSchedule } from '@/hooks/use-schedule';
import { addDays, differenceInDays, endOfMonth, format, getDaysInMonth, isValid, startOfMonth } from 'date-fns';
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

  const { months, totalGridColumns } = useMemo(() => {
    const start = startOfMonth(new Date(projectStartDate));
    const end = endOfMonth(new Date(projectFinishDate));
    const monthArray = [];
    let currentDate = start;
    let totalCols = 0;
    while (currentDate <= end) {
      const daysInMonth = getDaysInMonth(currentDate);
      monthArray.push({
        date: new Date(currentDate),
        days: daysInMonth,
      });
      totalCols += daysInMonth;
      currentDate = addDays(startOfMonth(currentDate), 32); // Move to next month
    }
    return { months: monthArray, totalGridColumns: totalCols };
  }, [projectStartDate, projectFinishDate]);
  
  const projectStartDay = useMemo(() => new Date(projectStartDate), [projectStartDate]);

  if (!isValid(projectStartDay)) {
      return <div>Error: Invalid project start or finish date.</div>
  }

  const getGridPosition = (date: Date) => {
    return differenceInDays(date, projectStartDay) + 1;
  };
  
  return (
    <div className="w-full overflow-x-auto border rounded-lg">
      <div className="relative grid min-w-[1800px]">

        {/* HEADER ROW */}
        <div 
          className="sticky top-0 z-10 grid bg-muted/50 border-b font-semibold text-sm text-muted-foreground"
          style={{
            gridTemplateColumns: `250px 100px 100px 1fr`,
            gridTemplateRows: 'auto auto',
          }}
        >
          {/* Static Headers */}
          <div className="row-span-2 flex items-center border-r p-2">Task Name</div>
          <div className="row-span-2 flex items-center border-r p-2">Start Date</div>
          <div className="row-span-2 flex items-center border-r p-2">Finish Date</div>
          
          {/* Month Headers */}
          <div 
            className="grid"
            style={{
              gridTemplateColumns: months.map(m => `${m.days}fr`).join(' '),
              gridColumn: '4 / 5',
              gridRow: '1 / 2',
            }}
          >
            {months.map((month, index) => (
              <div key={index} className="border-r text-center py-1">
                {format(month.date, 'MMMM yyyy')}
              </div>
            ))}
          </div>

          {/* Day Headers (optional, could be added for more detail) */}
          <div
             className="grid border-t"
             style={{
                gridTemplateColumns: `repeat(${totalGridColumns}, 1fr)`,
                gridColumn: '4 / 5',
                gridRow: '2 / 3',
             }}
          >
            {/* You could render day numbers here if needed */}
          </div>
        </div>

        {/* TASK ROWS */}
        {tasks.map((task, rowIndex) => {
          const taskStart = new Date(task.startDate);
          const taskEnd = new Date(task.finishDate);

          if (!isValid(taskStart) || !isValid(taskEnd)) {
            console.warn(`Skipping task with invalid date: ${task.name}`);
            return null;
          }

          const startCol = getGridPosition(taskStart);
          const endCol = getGridPosition(taskEnd) + 1;

          return (
            <div
              key={task.id}
              className="grid contents text-sm"
              style={{
                 backgroundColor: rowIndex % 2 === 0 ? 'transparent' : 'hsl(var(--muted)/0.3)',
              }}
            >
              <div className="flex items-center gap-1 border-r p-2 truncate">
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
                  <span className='truncate'>{task.name}</span>
              </div>
              <div className="flex items-center border-r p-2 text-muted-foreground">{format(taskStart, 'dd/MM/yy')}</div>
              <div className="flex items-center border-r p-2 text-muted-foreground">{format(taskEnd, 'dd/MM/yy')}</div>
              <div className="relative border-b" style={{ gridColumn: '4 / 5' }}>
                  <div
                    className="absolute my-2 h-6 rounded-sm flex items-center bg-[#989898]/50"
                    style={{ 
                      gridColumn: `${startCol} / ${endCol}`,
                      // We can use grid for positioning now
                      left: `calc(100% / ${totalGridColumns} * ${startCol - 1})`,
                      width: `calc(100% / ${totalGridColumns} * ${endCol - startCol})`
                    }}
                    title={`${task.name}: ${task.percentageComplete}%`}
                  >
                    <div
                      className="h-full rounded-sm bg-[#989898]"
                      style={{ width: `${task.percentageComplete}%` }}
                    ></div>
                    <span className="absolute left-2 text-xs font-medium text-white mix-blend-difference whitespace-nowrap overflow-hidden pr-2">
                      {task.name} - {task.percentageComplete}%
                    </span>
                  </div>
              </div>
            </div>
          );
        })}
         {/* Grid lines for months */}
         <div 
            className="absolute inset-0 grid pointer-events-none"
            style={{
              gridTemplateColumns: `250px 100px 100px 1fr`,
            }}
         >
            <div 
              className="grid"
              style={{
                gridTemplateColumns: months.map(m => `${m.days}fr`).join(' '),
                gridColumn: '4 / 5',
              }}
            >
              {months.map((_, index) => (
                <div key={index} className="border-r"></div>
              ))}
            </div>
         </div>
      </div>
    </div>
  );
}
