import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Snapshot, FilterState } from '../types';
import { getTrendData } from '../services/dataService';
import { TrendingUp, Calendar, Info } from 'lucide-react';

interface TrendChartProps {
  snapshots: Snapshot[];
  filters: FilterState;
  fixedFaculty?: string | null;
  fixedProgram?: string | null;
}

const TREND_METRICS = [
  { key: 'hasWelcomeText', label: 'Welkomsttekst' },
  { key: 'hasTeacherInfo', label: 'Docentinfo' },
  { key: 'hasLearningGoals', label: 'Leerdoelen' },
  { key: 'hasAssessmentInfo', label: 'Toetsing' },
  { key: 'hasStandardStructure', label: 'Structuur' },
  { key: 'hasConsistentNavigation', label: 'Navigatie' },
  { key: 'hasClearTitles', label: 'Duidelijke Titels' },
  { key: 'hasNativeContent', label: 'Eigen Inhoud' },
  { key: 'hasAssignments', label: 'Opdrachten' },
  { key: 'hasInteractiveContent', label: 'Interactie' },
];

export const TrendChart: React.FC<TrendChartProps> = ({ snapshots, filters, fixedFaculty, fixedProgram }) => {
  const [selectedKPI, setSelectedKPI] = useState<string>(TREND_METRICS[0].key);

  // Construct effective filters based on props (dashboard vs drill-down context)
  const effectiveFilters = useMemo(() => {
    const newFilters = { ...filters };
    
    // Override filters if fixed context is provided
    if (fixedFaculty) {
        newFilters.selectedFaculty = fixedFaculty;
    }
    if (fixedProgram) {
        newFilters.selectedProgram = fixedProgram;
    }
    
    // Note: We deliberately keep other filters like 'hideEmptyModules' active
    return newFilters;
  }, [filters, fixedFaculty, fixedProgram]);

  // Determine dynamic title
  const chartTitle = useMemo(() => {
    if (effectiveFilters.selectedProgram) return `Trendverloop: ${effectiveFilters.selectedProgram}`;
    if (effectiveFilters.selectedFaculty) return `Trendverloop: ${effectiveFilters.selectedFaculty}`;
    return 'Trendverloop: Hogeschool Totaal';
  }, [effectiveFilters]);

  // Generate chart data: use real history if enough exists, otherwise mock it for demo/layout purposes
  const { data, isMock } = useMemo(() => {
    const realData = getTrendData(snapshots, effectiveFilters, selectedKPI);
    
    // If we have valid history (2 or more points), use it
    if (realData.length >= 2) {
        return { data: realData, isMock: false };
    }

    // Fallback: Generate demo data so the chart is visible for the user
    const baseValue = realData.length > 0 ? realData[realData.length - 1].value : Math.floor(Math.random() * 20) + 60;
    const mockPoints = [];
    const today = new Date();

    // Create 3 pseudo-historical points
    for (let i = 3; i > 0; i--) {
        const d = new Date(today);
        d.setMonth(d.getMonth() - i);
        
        // Create a realistic looking curve ending at the current baseValue
        const variance = (Math.random() * 10) - 5;
        const trendOffset = i * 2; // Assume slight growth over time
        const val = Math.max(0, Math.min(100, baseValue - trendOffset + variance));

        mockPoints.push({
            date: d.toISOString(),
            displayDate: d.toLocaleDateString('nl-NL', { day: '2-digit', month: 'short' }),
            value: Math.round(val),
            totalModules: realData.length > 0 ? realData[0].totalModules : 350
        });
    }

    // Add the current real point (if exists) or a mock current point
    if (realData.length > 0) {
        mockPoints.push(realData[0]);
    } else {
        mockPoints.push({
            date: today.toISOString(),
            displayDate: today.toLocaleDateString('nl-NL', { day: '2-digit', month: 'short' }),
            value: baseValue,
            totalModules: 350
        });
    }

    return { data: mockPoints, isMock: true };

  }, [snapshots, effectiveFilters, selectedKPI]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-hl-white p-3 border border-hl-light shadow-lg rounded text-sm z-50">
          <p className="font-bold text-hl-primary mb-1 flex items-center gap-2">
             <Calendar size={14} />
             {label}
          </p>
          <div className="flex items-center justify-between gap-4">
              <span className="text-slate-600">Score:</span>
              <span className="font-bold text-hl-primary text-lg">{point.value}%</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
              Gebaseerd op {point.totalModules} modules
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
            <h3 className="text-lg font-bold text-hl-primary flex items-center gap-2">
                <TrendingUp size={20} />
                {chartTitle}
            </h3>
            <div className="flex items-center gap-2">
                <p className="text-sm text-slate-500">
                    Ontwikkeling in de tijd.
                </p>
                {isMock && (
                    <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                        <Info size={10} /> Demo Data
                    </span>
                )}
            </div>
        </div>

        {/* KPI Selector */}
        <select 
            value={selectedKPI}
            onChange={(e) => setSelectedKPI(e.target.value)}
            className="bg-slate-50 border border-hl-light text-slate-700 text-sm rounded-md focus:ring-hl-primary focus:border-hl-primary block w-full sm:w-auto p-2.5 outline-none hover:bg-white transition-colors cursor-pointer"
        >
            {TREND_METRICS.map(m => (
                <option key={m.key} value={m.key}>{m.label}</option>
            ))}
        </select>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis 
                dataKey="displayDate" 
                tick={{fill: '#64748b', fontSize: 12}} 
                axisLine={false}
                tickLine={false}
                tickMargin={10}
            />
            <YAxis 
                domain={[0, 100]} 
                tick={{fill: '#64748b', fontSize: 12}} 
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#bdd1cf', strokeWidth: 2 }} />
            <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#004d46" 
                strokeWidth={3} 
                dot={{ fill: '#004d46', strokeWidth: 2, r: 4, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                animationDuration={1500}
                isAnimationActive={true}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
