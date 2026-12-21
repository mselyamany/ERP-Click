import React, { useMemo, useState } from 'react';
import {
  BankBalancePoint,
  DashboardTimeframe,
  MonthlyCashFlowPoint
} from './dashboardAnalytics';
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronsUpDown,
  Filter,
  LineChart,
  MoreHorizontal,
  Plus
} from 'lucide-react';

interface ProfitLossChartCardProps {
  series: MonthlyCashFlowPoint[];
  formatCurrency: (val: number) => string;
  isAr: boolean;
  onOpenReports: () => void;
  onCreateInvoice?: () => void;
}

export const ProfitLossChartCard: React.FC<ProfitLossChartCardProps> = ({
  series,
  formatCurrency,
  isAr,
  onOpenReports,
  onCreateInvoice
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [chartMode, setChartMode] = useState<'bars' | 'line'>('bars');
  const [showIncome, setShowIncome] = useState(true);
  const [showOutflow, setShowOutflow] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const enriched = useMemo(
    () =>
      series.map(pt => {
        const outflow = pt.purchases + pt.expenses;
        const profit = pt.revenue - outflow;
        return { ...pt, outflow, profit };
      }),
    [series]
  );

  const hasData = enriched.some(p => p.revenue > 0 || p.outflow > 0);
  const totals = useMemo(
    () =>
      enriched.reduce(
        (acc, p) => ({
          revenue: acc.revenue + p.revenue,
          outflow: acc.outflow + p.outflow,
          profit: acc.profit + p.profit
        }),
        { revenue: 0, outflow: 0, profit: 0 }
      ),
    [enriched]
  );

  const activeIdx =
    hoveredIdx !== null && hoveredIdx < enriched.length ? hoveredIdx : enriched.length - 1;
  const activePoint = enriched[activeIdx];

  const maxVal = useMemo(() => {
    let m = 0;
    for (const p of enriched) {
      if (showIncome) m = Math.max(m, p.revenue);
      if (showOutflow) m = Math.max(m, p.outflow);
    }
    if (m <= 0) return 1000;
    const mag = Math.pow(10, Math.floor(Math.log10(m)));
    return Math.ceil(m / mag) * mag;
  }, [enriched, showIncome, showOutflow]);

  const svgW = 540;
  const svgH = 210;
  const padL = 52;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  const formatTick = (val: number) => {
    if (val === 0) return '0';
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
    return String(Math.round(val));
  };

  const getY = (v: number) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

  const buildPath = (key: 'revenue' | 'outflow') => {
    const pts = enriched.map((pt, i) => {
      const slotW = plotW / Math.max(1, enriched.length);
      return {
        x: padL + slotW * i + slotW / 2,
        y: getY(pt[key])
      };
    });
    return {
      pts,
      d: pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    };
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between min-h-[320px] relative">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'الربح والخسارة' : 'Profit and Loss'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {hasData
              ? `${isAr ? 'صافي الفترة:' : 'Period net:'} ${formatCurrency(totals.profit)}`
              : isAr
              ? 'إيراداتك ومصروفاتك على مدار الفترة، وما يتبقى كربح'
              : 'Your income and expenses over the year, and what’s left as profit'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          <button
            type="button"
            onClick={() => setShowFilters(prev => !prev)}
            title={isAr ? 'تصفية السلاسل' : 'Filter series'}
            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors ${
              showFilters
                ? 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowMenu(prev => !prev)}
            title={isAr ? 'خيارات التقرير' : 'Report options'}
            className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {showMenu && (
            <div className="absolute top-8 end-0 z-20 w-48 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg text-xs">
              <button
                type="button"
                onClick={() => {
                  setChartMode(m => (m === 'bars' ? 'line' : 'bars'));
                  setShowMenu(false);
                }}
                className="w-full text-start px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {chartMode === 'bars'
                  ? isAr
                    ? 'عرض كمنحنى اتجاه'
                    : 'Switch to Line Chart'
                  : isAr
                  ? 'عرض كأعمدة مقارنة'
                  : 'Switch to Bar Chart'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onOpenReports();
                }}
                className="w-full text-start px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between transition-colors"
              >
                <span>{isAr ? 'تقرير قائمة الدخل' : 'Open P&L Report'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Filter Bar */}
      {showFilters && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (showIncome && !showOutflow) return;
                setShowIncome(v => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                showIncome
                  ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  : 'border-dashed border-slate-200 dark:border-slate-800 text-slate-400'
              }`}
            >
              <span className="w-2 h-2 rounded-xs bg-indigo-600" />
              <span>{isAr ? 'الإيرادات' : 'Income'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (showOutflow && !showIncome) return;
                setShowOutflow(v => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                showOutflow
                  ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  : 'border-dashed border-slate-200 dark:border-slate-800 text-slate-400'
              }`}
            >
              <span className="w-2 h-2 rounded-xs bg-rose-500" />
              <span>{isAr ? 'المشتريات والمصروفات' : 'Expenses'}</span>
            </button>
          </div>
          <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setChartMode('bars')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                chartMode === 'bars'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {isAr ? 'أعمدة' : 'Bars'}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('line')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                chartMode === 'line'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {isAr ? 'خطي' : 'Line'}
            </button>
          </div>
        </div>
      )}

      {/* Body: Interactive Chart or Clean Minimal Empty State */}
      {!hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 gap-3">
          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
            {isAr
              ? 'إيراداتك ومصروفاتك على مدار العام، وما يتبقى كربح صافي.'
              : 'Your income and expenses over the year, and what’s left as profit.'}
          </p>
          {onCreateInvoice && (
            <button
              type="button"
              onClick={onCreateInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-slate-300 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إصدار أول فاتورة' : 'Create First Invoice'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3 flex-1 flex flex-col justify-between">
          <div className="w-full overflow-x-auto" dir="ltr">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[380px] h-52 select-none">
              {yTicks.map(t => {
                const y = padT + plotH - t * plotH;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeDasharray={t === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {formatTick(maxVal * t)}
                    </text>
                  </g>
                );
              })}

              {enriched.map((pt, i) => {
                const slotW = plotW / Math.max(1, enriched.length);
                const slotX = padL + slotW * i;
                const isSel = i === activeIdx;
                return (
                  <rect
                    key={`pl-bg-${pt.ym}`}
                    x={slotX + 2}
                    y={padT}
                    width={Math.max(4, slotW - 4)}
                    height={plotH}
                    rx="4"
                    className={isSel ? 'fill-slate-100/70 dark:fill-slate-800/50' : 'fill-transparent'}
                  />
                );
              })}

              {chartMode === 'bars' &&
                enriched.map((pt, i) => {
                  const slotW = plotW / Math.max(1, enriched.length);
                  const activeCols = (showIncome ? 1 : 0) + (showOutflow ? 1 : 0);
                  const barW = Math.min(20, Math.max(8, (slotW * 0.56) / Math.max(1, activeCols)));
                  const totalGroupW = activeCols * barW + (activeCols - 1) * 4;
                  const startX = padL + slotW * i + (slotW - totalGroupW) / 2;
                  const base = padT + plotH;
                  let colIdx = 0;

                  const incBar = showIncome ? (
                    <rect
                      x={startX + colIdx++ * (barW + 4)}
                      y={base - (pt.revenue > 0 ? Math.max(3, (pt.revenue / maxVal) * plotH) : 0)}
                      width={barW}
                      height={pt.revenue > 0 ? Math.max(3, (pt.revenue / maxVal) * plotH) : 0}
                      rx="3"
                      fill="#4f46e5"
                      opacity={hoveredIdx !== null && hoveredIdx !== i ? 0.38 : 0.92}
                    />
                  ) : null;

                  const outBar = showOutflow ? (
                    <rect
                      x={startX + colIdx++ * (barW + 4)}
                      y={base - (pt.outflow > 0 ? Math.max(3, (pt.outflow / maxVal) * plotH) : 0)}
                      width={barW}
                      height={pt.outflow > 0 ? Math.max(3, (pt.outflow / maxVal) * plotH) : 0}
                      rx="3"
                      fill="#e11d48"
                      opacity={hoveredIdx !== null && hoveredIdx !== i ? 0.38 : 0.86}
                    />
                  ) : null;

                  return (
                    <g key={`pl-b-${pt.ym}`}>
                      {incBar}
                      {outBar}
                    </g>
                  );
                })}

              {chartMode === 'line' && (
                <g>
                  {showIncome && (() => {
                    const { pts, d } = buildPath('revenue');
                    return (
                      <>
                        <path d={d} fill="none" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" />
                        {pts.map((p, idx) => (
                          <circle
                            key={`inc-${idx}`}
                            cx={p.x}
                            cy={p.y}
                            r={idx === activeIdx ? 4.5 : 2.8}
                            fill={idx === activeIdx ? '#ffffff' : '#4f46e5'}
                            stroke="#4f46e5"
                            strokeWidth="2"
                          />
                        ))}
                      </>
                    );
                  })()}
                  {showOutflow && (() => {
                    const { pts, d } = buildPath('outflow');
                    return (
                      <>
                        <path d={d} fill="none" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" />
                        {pts.map((p, idx) => (
                          <circle
                            key={`out-${idx}`}
                            cx={p.x}
                            cy={p.y}
                            r={idx === activeIdx ? 4.5 : 2.8}
                            fill={idx === activeIdx ? '#ffffff' : '#e11d48'}
                            stroke="#e11d48"
                            strokeWidth="2"
                          />
                        ))}
                      </>
                    );
                  })()}
                </g>
              )}

              {enriched.map((pt, i) => {
                const slotW = plotW / Math.max(1, enriched.length);
                const slotX = padL + slotW * i;
                return (
                  <g
                    key={`pl-hit-${pt.ym}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <text
                      x={slotX + slotW / 2}
                      y={svgH - 8}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        i === activeIdx
                          ? 'fill-slate-900 dark:fill-white font-semibold'
                          : 'fill-slate-400 dark:fill-slate-500'
                      }`}
                    >
                      {isAr ? pt.shortLabelAr : pt.shortLabelEn}
                    </text>
                    <rect x={slotX} y={padT} width={slotW} height={plotH + padB} fill="transparent" />
                  </g>
                );
              })}
            </svg>
          </div>

          {activePoint && (
            <div className="mt-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? activePoint.labelAr : activePoint.labelEn}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-indigo-600 dark:text-indigo-400">
                  {isAr ? 'الدخل:' : 'In:'} {formatCurrency(activePoint.revenue)}
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  {isAr ? 'المصروف:' : 'Out:'} {formatCurrency(activePoint.outflow)}
                </span>
                <span
                  className={
                    activePoint.profit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-rose-600 dark:text-rose-400 font-semibold'
                  }
                >
                  {isAr ? 'الصافي:' : 'Net:'} {formatCurrency(activePoint.profit)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface BankBalanceChartCardProps {
  points: BankBalancePoint[];
  currentCashBankBalance: number;
  cashAccountCount: number;
  timeframe: DashboardTimeframe;
  onTimeframeChange: (tf: DashboardTimeframe) => void;
  interval: 'monthly' | 'quarterly';
  onIntervalChange: (iv: 'monthly' | 'quarterly') => void;
  formatCurrency: (val: number) => string;
  isAr: boolean;
  onOpenAccounts: () => void;
  onCreatePayment: () => void;
}

export const BankBalanceChartCard: React.FC<BankBalanceChartCardProps> = ({
  points,
  currentCashBankBalance,
  cashAccountCount,
  timeframe,
  onTimeframeChange,
  interval,
  onIntervalChange,
  formatCurrency,
  isAr,
  onOpenAccounts,
  onCreatePayment
}) => {
  const [metric, setMetric] = useState<'balance' | 'net'>('balance');
  const [showMenu, setShowMenu] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasData =
    currentCashBankBalance !== 0 ||
    points.some(p => p.inflow > 0 || p.outflow > 0 || p.closingBalance !== 0);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx < points.length ? hoveredIdx : points.length - 1;
  const activePoint = points[activeIdx];

  const values = points.map(p => (metric === 'balance' ? p.closingBalance : p.netChange));
  const minVal = Math.min(0, ...values);
  const maxRaw = Math.max(100, ...values);
  const span = Math.max(1, maxRaw - minVal);

  const svgW = 540;
  const svgH = 210;
  const padL = 52;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

  const formatTick = (val: number) => {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs === 0) return '0';
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}K`;
    return `${sign}${Math.round(abs)}`;
  };

  const pts = points.map((p, i) => {
    const slotW = plotW / Math.max(1, points.length);
    const val = metric === 'balance' ? p.closingBalance : p.netChange;
    return {
      x: padL + slotW * i + slotW / 2,
      y: getY(val),
      val
    };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const zeroY = getY(0);
  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
      : '';

  const cycleTimeframe = () => {
    onTimeframeChange(timeframe === '3m' ? '6m' : timeframe === '6m' ? '12m' : '3m');
  };

  const timeframeLabel =
    timeframe === '3m'
      ? isAr
        ? 'آخر 3 أشهر'
        : 'Last 3 Months'
      : timeframe === '6m'
      ? isAr
        ? 'آخر 6 أشهر'
        : 'Last 6 Months'
      : isAr
      ? 'العام الماضي'
      : 'Last Year';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between min-h-[320px] relative">
      {/* Header matching screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isAr ? 'الرصيد المصرفي' : 'Bank Balance'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {cashAccountCount > 0
              ? isAr
                ? `رصيد ${cashAccountCount} حسابات نقدية وبنكية: ${formatCurrency(currentCashBankBalance)}`
                : `${cashAccountCount} cash & bank accounts · ${formatCurrency(currentCashBankBalance)}`
              : isAr
              ? 'محدّث تلقائياً من القيود وسندات القبض والصرف'
              : 'Synced live from ledger & payment entries'}
          </p>
        </div>

        {/* Controls Bar matching screenshot: [Filter] [Period] [Interval] [...] */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 relative">
          <button
            type="button"
            onClick={() => setMetric(m => (m === 'balance' ? 'net' : 'balance'))}
            title={
              metric === 'balance'
                ? isAr
                  ? 'عرض صافي التدفق الشهري'
                  : 'Show net monthly flow'
                : isAr
                ? 'عرض الرصيد التراكمي'
                : 'Show cumulative balance'
            }
            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors ${
              metric === 'net'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={cycleTimeframe}
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <span>{timeframeLabel}</span>
            <ChevronsUpDown className="w-3 h-3 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onIntervalChange(interval === 'monthly' ? 'quarterly' : 'monthly')}
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Calendar className="w-3 h-3 text-slate-500" />
            <span>
              {interval === 'monthly'
                ? isAr
                  ? 'شهرياً'
                  : 'Monthly'
                : isAr
                ? 'ربع سنوي'
                : 'Quarterly'}
            </span>
            <ChevronsUpDown className="w-3 h-3 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setShowMenu(prev => !prev)}
            title={isAr ? 'خيارات إضافية' : 'More options'}
            className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {showMenu && (
            <div className="absolute top-8 end-0 z-20 w-48 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onOpenAccounts();
                }}
                className="w-full text-start px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between transition-colors"
              >
                <span>{isAr ? 'حسابات البنوك والخزينة' : 'Bank & Cash Accounts'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onCreatePayment();
                }}
                className="w-full text-start px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {isAr ? 'تسجيل سند قبض / صرف' : 'New Payment Entry'}
              </button>
            </div>
          )}
        </div>
      </div>

      {!hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 gap-3">
          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
            <LineChart className="w-5 h-5" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
            {isAr
              ? 'كمية السيولة المتاحة في حساباتك المصرفية والنقدية شهراً بشهر.'
              : 'How much money sits in your bank accounts, month by month.'}
          </p>
        </div>
      ) : (
        <div className="mt-3 flex-1 flex flex-col justify-between">
          <div className="w-full overflow-x-auto" dir="ltr">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[380px] h-52 select-none">
              <defs>
                <linearGradient id="bankAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map(t => {
                const tickVal = minVal + span * t;
                const y = padT + plotH - t * plotH;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeDasharray={t === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {formatTick(tickVal)}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#bankAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {pts.map((p, idx) => (
                <circle
                  key={`bk-pt-${idx}`}
                  cx={p.x}
                  cy={p.y}
                  r={idx === activeIdx ? 4.8 : 3}
                  fill={idx === activeIdx ? '#ffffff' : '#0284c7'}
                  stroke="#0284c7"
                  strokeWidth="2"
                />
              ))}

              {points.map((pt, i) => {
                const slotW = plotW / Math.max(1, points.length);
                const slotX = padL + slotW * i;
                return (
                  <g
                    key={`bk-hit-${pt.key}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <text
                      x={slotX + slotW / 2}
                      y={svgH - 8}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        i === activeIdx
                          ? 'fill-slate-900 dark:fill-white font-semibold'
                          : 'fill-slate-400 dark:fill-slate-500'
                      }`}
                    >
                      {isAr ? pt.shortLabelAr : pt.shortLabelEn}
                    </text>
                    <rect x={slotX} y={padT} width={slotW} height={plotH + padB} fill="transparent" />
                  </g>
                );
              })}
            </svg>
          </div>

          {activePoint && (
            <div className="mt-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? activePoint.labelAr : activePoint.labelEn}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(activePoint.inflow)}
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  -{formatCurrency(activePoint.outflow)}
                </span>
                <span className="text-sky-700 dark:text-sky-400 font-semibold">
                  {metric === 'balance'
                    ? `${isAr ? 'الرصيد:' : 'Bal:'} ${formatCurrency(activePoint.closingBalance)}`
                    : `${isAr ? 'التدفق:' : 'Net:'} ${formatCurrency(activePoint.netChange)}`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
