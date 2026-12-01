'use client';

import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { cn } from '@/lib/utils';

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode;
    color?: string;
  };
};

type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error('useChart must be used within a <ChartContainer />');
  return ctx;
}

export function ChartContainer({
  id,
  className,
  children,
  config,
  style,
  ...props
}: React.ComponentProps<'div'> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'];
}) {
  const uniqueId = React.useId().replace(/:/g, '');
  const chartId = `chart-${id || uniqueId}`;

  const cssVars = React.useMemo(() => {
    const vars: Record<string, string> = {};
    for (const [key, item] of Object.entries(config)) {
      if (item.color) {
        vars[`--color-${key}`] = item.color;
      }
    }
    return vars as React.CSSProperties;
  }, [config]);

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        style={{ ...cssVars, ...style }}
        className={cn(
          'flex w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-slate-500 [&_.recharts-cartesian-grid_line]:stroke-slate-200/80 [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-slate-100/70 [&_.recharts-surface]:outline-none',
          className
        )}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;

interface TooltipPayloadItem {
  name?: string | number;
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  hideLabel = false,
  formatter,
  labelFormatter,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadItem>;
  label?: string | number;
  className?: string;
  hideLabel?: boolean;
  formatter?: (value: number | string, name: string, item: TooltipPayloadItem) => React.ReactNode;
  labelFormatter?: (label: string | number, payload: ReadonlyArray<TooltipPayloadItem>) => React.ReactNode;
}) {
  const { config } = useChart();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const displayLabel = labelFormatter ? labelFormatter(label ?? '', payload) : label;

  return (
    <div
      className={cn(
        'min-w-[8.5rem] rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs',
        className
      )}
    >
      {!hideLabel && displayLabel !== undefined && displayLabel !== '' && (
        <div className="mb-1.5 font-semibold text-slate-900">{displayLabel}</div>
      )}
      <div className="space-y-1">
        {payload.map((item, index) => {
          const key = String(item.dataKey ?? item.name ?? index);
          const itemConfig = config[key] || config[String(item.name ?? '')];
          const indicatorColor =
            item.color ||
            (typeof item.payload?.fill === 'string' ? item.payload.fill : undefined) ||
            itemConfig?.color ||
            '#0284c7';
          const nameLabel = itemConfig?.label ?? item.name ?? key;
          const rawVal = item.value ?? 0;

          return (
            <div key={`${key}-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: indicatorColor }}
                />
                <span>{nameLabel}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatter ? formatter(rawVal, String(nameLabel), item) : rawVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ChartLegend = RechartsPrimitive.Legend;

export function ChartLegendContent({
  payload,
  className,
}: {
  payload?: ReadonlyArray<{ value?: string; dataKey?: string | number; color?: string }>;
  className?: string;
}) {
  const { config } = useChart();
  if (!payload || payload.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-4 pt-2 text-[11px]', className)}>
      {payload.map((entry, idx) => {
        const key = String(entry.dataKey ?? entry.value ?? idx);
        const itemConfig = config[key];
        return (
          <div key={`${key}-${idx}`} className="flex items-center gap-1.5 text-slate-600">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: entry.color || itemConfig?.color || '#0284c7' }}
            />
            <span>{itemConfig?.label || entry.value}</span>
          </div>
        );
      })}
    </div>
  );
}
