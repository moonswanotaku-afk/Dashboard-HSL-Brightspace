import React from 'react';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface InfoCardProps {
  title: string;
  value: number;
  total: number;
  icon: React.ReactNode;
  description: string;
  onClick?: () => void;
  isSelected?: boolean;
  trend?: number; // Difference in percentage points vs previous snapshot
}

export const InfoCard: React.FC<InfoCardProps> = ({ title, value, total, icon, description, onClick, isSelected, trend }) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div 
      onClick={onClick}
      className={`
        bg-hl-white p-6 rounded-lg border shadow-sm flex flex-col justify-between 
        hover:shadow-md transition-all cursor-pointer relative group
        ${isSelected ? 'border-hl-primary ring-1 ring-hl-primary' : 'border-hl-light hover:border-hl-accent'}
      `}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-lg transition-colors ${isSelected ? 'bg-hl-primary text-white' : 'bg-hl-light/20 text-hl-primary group-hover:bg-hl-primary group-hover:text-white'}`}>
          {icon}
        </div>
        
        {/* Top Right: Count or Trend if available */}
        <div className="flex flex-col items-end">
             <span className="text-sm font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100 mb-1">
               n={total}
             </span>
        </div>
      </div>
      
      <div>
        <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
        <div className="flex items-center gap-3">
          <span className={`text-3xl font-bold ${isSelected ? 'text-hl-primary' : 'text-slate-800'}`}>{percentage}%</span>
          
          {/* Trend Indicator */}
          {trend !== undefined && (
            <div className={`flex items-center text-xs font-semibold px-1.5 py-0.5 rounded ${
              trend > 0 ? 'text-hl-secondary bg-hl-secondary/10' : 
              trend < 0 ? 'text-hl-accent bg-slate-100' : 'text-slate-400 bg-slate-50'
            }`}>
              {trend > 0 && <ArrowUp size={12} className="mr-0.5" />}
              {trend < 0 && <ArrowDown size={12} className="mr-0.5" />}
              {trend === 0 && <Minus size={12} className="mr-0.5" />}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-2 line-clamp-2">{description}</p>
      </div>

      <div className="w-full bg-slate-100 rounded-full h-2 mt-4 overflow-hidden">
        <div 
          className="bg-hl-primary h-2 rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};