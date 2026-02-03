import React from 'react';
import { X, RefreshCw, EyeOff, CheckSquare, Square } from 'lucide-react';

interface FilterSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allFaculties: string[];
  allPrograms: string[];
  excludedFaculties: string[];
  excludedPrograms: string[];
  excludedModuleCount: number;
  onToggleFaculty: (faculty: string) => void;
  onToggleProgram: (program: string) => void;
  onResetExclusions: () => void;
}

export const FilterSettingsModal: React.FC<FilterSettingsModalProps> = ({
  isOpen,
  onClose,
  allFaculties,
  allPrograms,
  excludedFaculties,
  excludedPrograms,
  excludedModuleCount,
  onToggleFaculty,
  onToggleProgram,
  onResetExclusions,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-hl-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-hl-light">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-hl-light">
          <div>
            <h2 className="text-xl font-bold text-hl-primary">Beheer Zichtbaarheid</h2>
            <p className="text-sm text-slate-500 mt-1">Vink uit om een onderdeel te verbergen uit de resultaten.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-hl-primary transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Faculteiten */}
          <div>
            <h3 className="font-semibold text-hl-primary mb-3 flex items-center gap-2">
              <span className="w-1 h-4 bg-hl-primary rounded-full"></span>
              Faculteiten
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allFaculties.map(faculty => {
                const isExcluded = excludedFaculties.includes(faculty);
                return (
                  <label key={faculty} className="flex items-center gap-3 p-3 rounded border border-hl-light hover:bg-slate-50 cursor-pointer transition-colors select-none">
                    <div 
                        className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${!isExcluded ? 'bg-hl-primary text-white' : 'bg-slate-100 border border-slate-300 text-transparent'}`}
                    >
                        { !isExcluded && <CheckSquare size={14} /> }
                    </div>
                    <input 
                      type="checkbox" 
                      className="hidden"
                      checked={!isExcluded}
                      onChange={() => onToggleFaculty(faculty)}
                    />
                    <span className={isExcluded ? 'text-slate-400 line-through' : 'text-slate-700'}>
                      {faculty}
                    </span>
                    {isExcluded && <EyeOff size={14} className="ml-auto text-slate-400" />}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Opleidingen */}
          <div>
            <h3 className="font-semibold text-hl-primary mb-3 flex items-center gap-2">
              <span className="w-1 h-4 bg-hl-primary rounded-full"></span>
              Opleidingen
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allPrograms.map(program => {
                const isExcluded = excludedPrograms.includes(program);
                return (
                  <label key={program} className="flex items-center gap-3 p-3 rounded border border-hl-light hover:bg-slate-50 cursor-pointer transition-colors select-none">
                    <div 
                        className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${!isExcluded ? 'bg-hl-primary text-white' : 'bg-slate-100 border border-slate-300 text-transparent'}`}
                    >
                        { !isExcluded && <CheckSquare size={14} /> }
                    </div>
                    <input 
                      type="checkbox" 
                      className="hidden"
                      checked={!isExcluded}
                      onChange={() => onToggleProgram(program)}
                    />
                    <span className={isExcluded ? 'text-slate-400 line-through' : 'text-slate-700 text-sm'}>
                      {program}
                    </span>
                    {isExcluded && <EyeOff size={14} className="ml-auto text-slate-400" />}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Module Summary */}
          <div className="bg-slate-50 p-4 rounded-lg border border-hl-light">
             <div className="flex items-center justify-between">
                <div>
                    <h4 className="font-semibold text-hl-primary">Individuele Modules</h4>
                    <p className="text-sm text-slate-500">
                        {excludedModuleCount === 0 
                            ? "Er zijn momenteel geen losse modules verborgen."
                            : `${excludedModuleCount} module(s) zijn handmatig verborgen.`
                        }
                    </p>
                </div>
                {excludedModuleCount > 0 && (
                    <EyeOff size={20} className="text-slate-400" />
                )}
             </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-hl-light bg-slate-50 flex justify-between items-center rounded-b-lg">
          <button 
            onClick={onResetExclusions}
            className="flex items-center gap-2 text-slate-500 hover:text-hl-primary transition-colors text-sm font-medium px-4 py-2"
          >
            <RefreshCw size={16} />
            Reset alle verborgen items
          </button>
          
          <button 
            onClick={onClose}
            className="bg-hl-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-hl-secondary transition-colors shadow-sm"
          >
            Klaar
          </button>
        </div>
      </div>
    </div>
  );
};