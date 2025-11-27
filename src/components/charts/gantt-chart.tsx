'use client';
import type { ScheduleItem } from '@/lib/types';
import { addDays, differenceInDays, format, isValid } from 'date-fns';
import { useMemo } from 'react';

type GanttChartProps = {
  tasks: ScheduleItem[];
  projectStartDate: string;
  projectFinishDate: string;
};

export function GanttChart({
  tasks,
  projectStartDate,
  projectFinishDate,
}: GanttChartProps) {
  const startDate = useMemo(() => new Date(projectStartDate), [projectStartDate]);
  const endDate = useMemo(() => new Date(projectFinishDate), [projectFinishDate]);
  
  if (!isValid(startDate) || !isValid(endDate)) {
      return <div>Error: Invalid project start or finish date.</div>
  }

  const totalDays = differenceInDays(endDate, startDate);

  const months = useMemo(() => {
    const monthArray = [];
    let currentDate = startDate;
    while (currentDate <= endDate) {
      monthArray.push(new Date(currentDate));
      currentDate = addDays(currentDate, 30); // Approximate month
    }
    return monthArray;
  }, [startDate, endDate]);

  return (
    <div className="w-full overflow-x-auto">
      <div className="relative grid min-w-[800px] grid-cols-1 gap-2 pt-8">
        {/* Month Headers */}
        <div
          className="sticky top-0 z-10 grid h-8 bg-background"
          style={{
            gridTemplateColumns: `200px repeat(${months.length}, 1fr)`,
          }}
        >
          <div className="border-r"></div>
          {months.map((month, index) => {
            const monthStart = month;
            const left =
              (differenceInDays(monthStart, startDate) / totalDays) * 100;
            return (
              <div
                key={index}
                className="absolute text-center text-xs text-muted-foreground"
                style={{ left: `${left}%` }}
              >
                {format(month, 'MMM yy')}
              </div>
            );
          })}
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
              className="grid h-10 items-center border-t"
              style={{ gridTemplateColumns: '200px 1fr' }}
            >
              <div className="truncate px-2 text-sm font-medium">
                {task.name}
              </div>
              <div className="relative h-full w-full">
                <div
                  className="absolute top-1/2 h-5 -translate-y-1/2 rounded-sm bg-muted"
                  style={{ left: `${left}%`, width: `${width}%` }}
                  title={`${task.name}: ${format(
                    taskStart,
                    'dd/MM/yy'
                  )} - ${format(taskEnd, 'dd/MM/yy')}`}
                >
                  <div
                    className="h-full rounded-sm bg-primary/80"
                    style={{ width: `${task.percentageComplete}%` }}
                  >
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-primary-foreground">
                      {task.percentageComplete > 10
                        ? `${task.percentageComplete}%`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
