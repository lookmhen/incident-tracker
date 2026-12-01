'use client';

import * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-1 text-xs select-none', className)}
      classNames={{
        months: 'flex flex-col sm:flex-row gap-4',
        month: 'space-y-3',
        month_caption: 'flex justify-center pt-1 relative items-center',
        caption_label: 'text-xs font-semibold text-slate-900',
        nav: 'flex items-center gap-1',
        button_previous:
          'absolute left-1 top-1 h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer',
        button_next:
          'absolute right-1 top-1 h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-8 text-[11px] font-medium text-slate-400 text-center pb-1',
        week: 'flex w-full mt-1',
        day: 'h-8 w-8 p-0 text-center relative',
        day_button:
          'h-8 w-8 rounded-lg font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-900 inline-flex items-center justify-center cursor-pointer transition-colors',
        selected: '[&>button]:bg-sky-600 [&>button]:text-white [&>button]:hover:bg-sky-700',
        range_start: '[&>button]:bg-sky-600 [&>button]:text-white [&>button]:rounded-l-lg',
        range_end: '[&>button]:bg-sky-600 [&>button]:text-white [&>button]:rounded-r-lg',
        range_middle: '[&>button]:bg-sky-100 [&>button]:text-sky-900 [&>button]:rounded-none',
        today: '[&>button]:ring-1 [&>button]:ring-sky-400 [&>button]:font-bold',
        outside: '[&>button]:text-slate-300',
        disabled: '[&>button]:text-slate-300 [&>button]:cursor-not-allowed',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          ),
      }}
      {...props}
    />
  );
}
