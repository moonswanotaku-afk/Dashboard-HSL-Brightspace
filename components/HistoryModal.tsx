import React from 'react';
import { X, Trash2, History, Calendar, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { Snapshot } from '../types';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshots: Snapshot[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  snapshots,
  onDelete,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-hl-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-hl-light">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-hl-light">
          <div className="flex items-center gap-3">
            <div className="bg-hl-primary/10 p-2 rounded-lg text-hl-primary">
                <History size={24} />
            </div>
            <div>
                <h2 className="text-xl font-bold text-hl-primary">Historie Beheer</h2>
                <p className="text-sm text-slate-500 mt-1">Beheer eerdere metingen voor trendanalyse.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-hl-primary transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {snapshots.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-12 text-slate-400">
                <History size={48} className="mb-4 opacity-20" />
                <p className="text-lg font-medium text-slate-600">Geen historie gevonden</p>
                <p className="text-sm">Upload een Excel bestand om een nieuwe meting te starten.</p>
            </div>
          ) : (
            <div className="space-y-3">
                <div className="flex items-center gap-2 mb-4 bg-blue-50 text-blue-700 p-3 rounded-md text-sm border border-blue-100">
                     <AlertCircle size={16} />
                     <span>De bovenste meting is de huidige referentie. De meting daaronder wordt gebruikt voor trendvergelijking.</span>
                </div>
                {snapshots.map((snap, index) => (
                    <div key={snap.id} className="flex items-center justify-between p-4 bg-slate-50 border border-hl-light rounded-lg hover:shadow-sm transition-all group">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                             {/* Index Badge */}
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'bg-hl-primary text-white' : 'bg-slate-200 text-slate-500'}`}>
                                {index + 1}
                             </div>

                             <div className="flex flex-col">
                                <span className="font-semibold text-slate-800 flex items-center gap-2">
                                    <FileSpreadsheet size={16} className="text-hl-secondary" />
                                    {snap.fileName}
                                </span>
                                <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                    <Calendar size={12} />
                                    {new Date(snap.date).toLocaleDateString('nl-NL', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </span>
                             </div>

                             <div className="text-sm text-slate-500 bg-white px-3 py-1 rounded border border-slate-200">
                                Modules: <span className="font-medium text-slate-800">{snap.totalModules}</span>
                             </div>
                        </div>

                        <button 
                            onClick={() => onDelete(snap.id)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                            title="Verwijder deze meting"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-hl-light bg-slate-50 flex justify-between items-center rounded-b-lg">
          <button 
            onClick={() => {
                if(window.confirm('Weet je zeker dat je de volledige historie wilt wissen?')) {
                    onClearAll();
                }
            }}
            disabled={snapshots.length === 0}
            className="flex items-center gap-2 text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium px-4 py-2"
          >
            <Trash2 size={16} />
            Alles Wissen
          </button>
          
          <button 
            onClick={onClose}
            className="bg-hl-white border border-hl-light text-slate-600 px-6 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors"
          >
            Sluiten
          </button>
        </div>
      </div>
    </div>
  );
};