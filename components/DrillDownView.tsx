import React from 'react';
import { ModuleData, SimplifiedModuleData, Snapshot, FilterState } from '../types';
import { ChevronRight, Building2, GraduationCap, CheckCircle2, XCircle, ArrowLeft, EyeOff, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { TrendChart } from './TrendChart';

interface DrillDownViewProps {
  data: ModuleData[];
  metricKey: keyof ModuleData;
  metricLabel: string;
  level: 'FACULTY_LIST' | 'PROGRAM_LIST' | 'MODULE_LIST';
  onSelect: (value: string) => void;
  onBack: () => void;
  onHideModule?: (moduleId: string) => void;
  contextLabel: string;
  historyData?: SimplifiedModuleData[];
  snapshots: Snapshot[];
  filters: FilterState;
}

export const DrillDownView: React.FC<DrillDownViewProps> = ({ 
  data, metricKey, metricLabel, level, onSelect, onBack, onHideModule, contextLabel, historyData, snapshots, filters 
}) => {

  // Helper to calculate trend for a specific group (Faculty or Program)
  const getTrend = (groupName: string, type: 'faculty' | 'program', currentPct: number): number | null => {
      if (!historyData || historyData.length === 0) return null;
      
      const historyGroup = historyData.filter(m => m[type] === groupName);
      if (historyGroup.length === 0) return null; // New faculty/program not in history

      const histTotal = historyGroup.length;
      // Note: metricKey access needs type assertion or string index access on SimplifiedModuleData
      const histValid = historyGroup.filter(m => m[metricKey as string] === true).length;
      const histPct = histTotal > 0 ? Math.round((histValid / histTotal) * 100) : 0;
      
      return currentPct - histPct;
  };

  // --- Render Functions ---

  const renderFacultyList = () => {
    // 1. Group by Faculty
    const groups: Record<string, ModuleData[]> = {};
    data.forEach(m => {
      if (!groups[m.faculty]) groups[m.faculty] = [];
      groups[m.faculty].push(m);
    });

    const items = Object.keys(groups).sort().map(faculty => {
      const modules = groups[faculty];
      const total = modules.length;
      const valid = modules.filter(m => m[metricKey] === true).length;
      const pct = total > 0 ? Math.round((valid / total) * 100) : 0;
      const trend = getTrend(faculty, 'faculty', pct);
      return { label: faculty, total, valid, pct, trend };
    });

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div 
            key={item.label}
            onClick={() => onSelect(item.label)}
            className="bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm hover:shadow-md hover:border-hl-accent transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-hl-light/20 text-hl-primary rounded-lg group-hover:bg-hl-primary group-hover:text-white transition-colors">
                <Building2 size={24} />
              </div>
              <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100">n={item.total}</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">{item.label}</h3>
            <p className="text-sm text-slate-500 mb-4">{metricLabel}</p>
            
            <div className="flex items-end gap-2 mb-2">
              <span className="text-3xl font-bold text-hl-primary">{item.pct}%</span>
              
              {/* Trend Indicator */}
              {item.trend !== null && (
                  <div className={`flex items-center text-xs font-semibold px-1.5 py-0.5 rounded mb-1 ${
                      item.trend > 0 ? 'text-hl-secondary bg-hl-secondary/10' : 
                      item.trend < 0 ? 'text-hl-accent bg-slate-100' : 'text-slate-400 bg-slate-50'
                  }`}>
                      {item.trend > 0 ? <ArrowUp size={12} className="mr-0.5" /> : 
                       item.trend < 0 ? <ArrowDown size={12} className="mr-0.5" /> : 
                       <Minus size={12} className="mr-0.5" />}
                      {Math.abs(item.trend)}%
                  </div>
              )}

              <span className="text-sm text-slate-400 mb-1 ml-auto">({item.valid}/{item.total})</span>
            </div>
            
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-500 ${item.pct >= 70 ? 'bg-hl-primary' : 'bg-hl-accent'}`} 
                style={{ width: `${item.pct}%` }} 
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderProgramList = () => {
    // 1. Group by Program
    const groups: Record<string, ModuleData[]> = {};
    data.forEach(m => {
      if (!groups[m.program]) groups[m.program] = [];
      groups[m.program].push(m);
    });

    const items = Object.keys(groups).sort().map(program => {
      const modules = groups[program];
      const total = modules.length;
      const valid = modules.filter(m => m[metricKey] === true).length;
      const pct = total > 0 ? Math.round((valid / total) * 100) : 0;
      const trend = getTrend(program, 'program', pct);
      return { label: program, total, valid, pct, trend };
    });

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div 
            key={item.label}
            onClick={() => onSelect(item.label)}
            className="bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm hover:shadow-md hover:border-hl-accent transition-all cursor-pointer group"
          >
             <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-hl-light/20 text-hl-primary rounded-lg group-hover:bg-hl-primary group-hover:text-white transition-colors">
                <GraduationCap size={24} />
              </div>
              <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100">n={item.total}</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1 line-clamp-1" title={item.label}>{item.label}</h3>
            <p className="text-sm text-slate-500 mb-4">{metricLabel}</p>
            
            <div className="flex items-end gap-2 mb-2">
              <span className="text-3xl font-bold text-hl-primary">{item.pct}%</span>

              {/* Trend Indicator */}
              {item.trend !== null && (
                  <div className={`flex items-center text-xs font-semibold px-1.5 py-0.5 rounded mb-1 ${
                      item.trend > 0 ? 'text-hl-secondary bg-hl-secondary/10' : 
                      item.trend < 0 ? 'text-hl-accent bg-slate-100' : 'text-slate-400 bg-slate-50'
                  }`}>
                      {item.trend > 0 ? <ArrowUp size={12} className="mr-0.5" /> : 
                       item.trend < 0 ? <ArrowDown size={12} className="mr-0.5" /> : 
                       <Minus size={12} className="mr-0.5" />}
                      {Math.abs(item.trend)}%
                  </div>
              )}

              <span className="text-sm text-slate-400 mb-1 ml-auto">({item.valid}/{item.total})</span>
            </div>
             <div className="w-full bg-slate-100 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-500 ${item.pct >= 70 ? 'bg-hl-primary' : 'bg-hl-accent'}`} 
                style={{ width: `${item.pct}%` }} 
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderModuleList = () => {
    // Sort modules: Not complying first, then alphabetical
    const sorted = [...data].sort((a, b) => {
        if (a[metricKey] === b[metricKey]) return a.name.localeCompare(b.name);
        return a[metricKey] ? 1 : -1;
    });

    return (
      <div className="bg-hl-white rounded-lg border border-hl-light shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-hl-light">
                <thead className="bg-slate-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Module</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Code</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Docent</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Status: {metricLabel}</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Actie</th>
                    </tr>
                </thead>
                <tbody className="bg-hl-white divide-y divide-hl-light">
                    {sorted.map(m => (
                        <tr key={m.id} className="hover:bg-hl-light/20 transition-colors group">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{m.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-mono">{m.code}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                {String(m.id).includes('-') ? `Docent ${String(m.id).split('-')[1]}` : m.id}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap flex justify-center">
                                {m[metricKey] ? (
                                    <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-hl-light/20 text-hl-primary text-xs font-medium">
                                        <CheckCircle2 size={14} /> Aanwezig
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-medium">
                                        <XCircle size={14} /> Ontbreekt
                                    </span>
                                )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onHideModule && onHideModule(m.id);
                                    }}
                                    className="p-1 text-slate-300 hover:text-slate-500 hover:bg-slate-100 rounded transition-colors"
                                    title="Verberg deze module uit resultaten"
                                >
                                    <EyeOff size={16} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Detail Header */}
      <div className="flex items-center justify-between bg-hl-white p-4 rounded-lg border border-hl-light shadow-sm">
        <div className="flex items-center gap-4">
            <button 
                onClick={onBack}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
                title="Terug"
            >
                <ArrowLeft size={20} />
            </button>
            <div>
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    Detailanalyse: <span className="text-hl-primary">{metricLabel}</span>
                </h2>
                <p className="text-sm text-slate-500">{contextLabel}</p>
            </div>
        </div>
        <div className="hidden sm:block text-right">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Huidig Niveau</span>
            <div className="font-semibold text-hl-primary">
                {level === 'FACULTY_LIST' && 'Overzicht per Faculteit'}
                {level === 'PROGRAM_LIST' && 'Overzicht per Opleiding'}
                {level === 'MODULE_LIST' && 'Module Lijst'}
            </div>
        </div>
      </div>
      
      {/* CONTEXTUAL TREND CHART */}
      <div className="my-6">
        <TrendChart 
            snapshots={snapshots}
            filters={filters}
            // If we are listing programs, we are inside a Faculty -> Fixed Faculty
            fixedFaculty={level === 'PROGRAM_LIST' ? filters.selectedFaculty : (level === 'MODULE_LIST' ? filters.selectedFaculty : undefined)}
            // If we are listing modules, we are inside a Program -> Fixed Program
            fixedProgram={level === 'MODULE_LIST' ? filters.selectedProgram : undefined}
        />
      </div>

      {/* Content */}
      {level === 'FACULTY_LIST' && renderFacultyList()}
      {level === 'PROGRAM_LIST' && renderProgramList()}
      {level === 'MODULE_LIST' && renderModuleList()}
    </div>
  );
};