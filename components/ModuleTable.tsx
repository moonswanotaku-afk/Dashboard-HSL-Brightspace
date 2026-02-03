import React, { useState } from 'react';
import { ModuleData } from '../types';
import { CheckCircle2, XCircle, EyeOff, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface ModuleTableProps {
  data: ModuleData[];
  onHideModule: (moduleId: string) => void;
}

export const ModuleTable: React.FC<ModuleTableProps> = ({ data, onHideModule }) => {
  const [sortKey, setSortKey] = useState<keyof ModuleData>('name');
  const [sortAsc, setSortAsc] = useState(true);

  // Sorting logic handles Strings, Booleans, and potentially Dates
  const sortedData = [...data].sort((a, b) => {
    const valA = a[sortKey];
    const valB = b[sortKey];

    // Handle Booleans (false < true)
    if (typeof valA === 'boolean' && typeof valB === 'boolean') {
        return sortAsc ? (valA === valB ? 0 : valA ? 1 : -1) : (valA === valB ? 0 : valA ? -1 : 1);
    }

    // Handle Strings (Case insensitive)
    if (typeof valA === 'string' && typeof valB === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }

    // Default fallback
    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const handleSort = (key: keyof ModuleData) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true); // Default to True/A-Z when switching columns
    }
  };

  const BooleanIcon = ({ value }: { value: boolean }) => (
    value ? 
    <CheckCircle2 className="w-5 h-5 text-hl-primary mx-auto" /> : 
    <XCircle className="w-5 h-5 text-slate-300 mx-auto" />
  );

  const Th = ({ 
    label, 
    sortField, 
    className = "", 
    align = "left" 
  }: { 
    label: string, 
    sortField: keyof ModuleData, 
    className?: string,
    align?: "left" | "center" | "right"
  }) => (
    <th 
      onClick={() => handleSort(sortField)}
      className={`px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-50 transition-colors group select-none ${className}`}
    >
      <div className={`flex items-center gap-1 ${align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}`}>
        {label}
        <span className={`transition-all duration-200 ${sortKey === sortField ? 'text-hl-primary opacity-100' : 'text-slate-300 opacity-0 group-hover:opacity-100'}`}>
          {sortKey === sortField ? (
            sortAsc ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} />
          )}
        </span>
      </div>
    </th>
  );

  return (
    <div className="bg-hl-white rounded-lg border border-hl-light shadow-sm overflow-hidden">
      <div className="p-4 border-b border-hl-light bg-slate-50/50 flex justify-between items-center">
        <h3 className="font-semibold text-hl-primary">Module Detailoverzicht</h3>
        <span className="text-xs text-slate-500 italic">Docentnamen zijn geanonimiseerd</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-hl-light">
          <thead className="bg-slate-50">
            <tr>
              <Th label="Module" sortField="name" className="min-w-[200px]" />
              <Th label="Code" sortField="code" />
              <Th label="Welkomst" sortField="hasWelcomeText" align="center" />
              <Th label="Docent Info" sortField="hasTeacherInfo" align="center" />
              <Th label="Leerdoelen" sortField="hasLearningGoals" align="center" />
              <Th label="Structuur" sortField="hasStandardStructure" align="center" />
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Actie</th>
            </tr>
          </thead>
          <tbody className="bg-hl-white divide-y divide-hl-light">
            {sortedData.map((module) => (
              <tr key={module.id} className="hover:bg-hl-light/20 transition-colors group">
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="text-sm font-medium text-slate-900">{module.name}</div>
                  <div className="text-xs text-slate-500">
                     Docent {String(module.id).includes('-') ? String(module.id).split('-')[1] : module.id}
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-500 font-mono">
                  {module.code}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-center"><BooleanIcon value={module.hasWelcomeText} /></td>
                <td className="px-4 py-3 whitespace-nowrap text-center"><BooleanIcon value={module.hasTeacherInfo} /></td>
                <td className="px-4 py-3 whitespace-nowrap text-center"><BooleanIcon value={module.hasLearningGoals} /></td>
                <td className="px-4 py-3 whitespace-nowrap text-center"><BooleanIcon value={module.hasStandardStructure} /></td>
                <td className="px-4 py-3 whitespace-nowrap text-center">
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            onHideModule(module.id);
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
      <div className="p-3 bg-slate-50 border-t border-hl-light text-xs text-slate-500 text-center">
        Totaal {sortedData.length} modules getoond
      </div>
    </div>
  );
};
