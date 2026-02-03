import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ModuleData } from '../types';

interface FacultyComparisonChartProps {
  data: ModuleData[];
  selectedMetric?: keyof ModuleData | null;
  metricLabel?: string;
}

export const FacultyComparisonChart: React.FC<FacultyComparisonChartProps> = ({ data, selectedMetric, metricLabel }) => {
  // Aggregate data by faculty
  const faculties = Array.from(new Set(data.map(d => d.faculty)));
  
  const chartData = faculties.map(faculty => {
    const facultyModules = data.filter(d => d.faculty === faculty);
    const total = facultyModules.length;
    
    let score = 0;
    let matchingCount = 0;

    if (selectedMetric) {
      // Calculate percentage for the specific selected metric
      matchingCount = facultyModules.filter(d => d[selectedMetric] === true).length;
      score = total === 0 ? 0 : Math.round((matchingCount / total) * 100);
    } else {
      // Default: Calculate "Average Adoption Score" (Basisinrichting)
      const sumWelcome = facultyModules.filter(d => d.hasWelcomeText).length;
      const sumTeacher = facultyModules.filter(d => d.hasTeacherInfo).length;
      const sumGoals = facultyModules.filter(d => d.hasLearningGoals).length;
      const sumStructure = facultyModules.filter(d => d.hasStandardStructure).length;

      // Note: matchingCount represents the total points here, not modules
      matchingCount = sumWelcome + sumTeacher + sumGoals + sumStructure; 
      
      // Average score calculation
      score = total === 0 ? 0 : Math.round(
        (matchingCount / (4 * total)) * 100
      );
    }

    return {
      name: faculty,
      score: score,
      totalModules: total,
      matchingCount: matchingCount
    };
  });

  // Custom tooltip to show context
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-hl-white p-3 border border-hl-light shadow-lg rounded text-sm z-50 min-w-[200px]">
          <p className="font-bold text-hl-primary mb-2">{label}</p>
          
          <div className="flex justify-between items-center gap-4 mb-1">
            <span className="text-slate-600">Score:</span>
            <span className="font-bold text-hl-primary text-lg">{data.score}%</span>
          </div>
          
          <div className="border-t border-hl-light my-2 pt-2">
            {selectedMetric ? (
                <>
                    <p className="text-xs text-slate-500">
                        Criteria behaald: <span className="font-medium text-slate-700">{data.matchingCount}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                        Totaal modules: <span className="font-medium text-slate-700">{data.totalModules}</span>
                    </p>
                </>
            ) : (
                <>
                     <p className="text-xs text-slate-500 italic mb-1">
                        Gemiddelde over 4 basiscriteria
                    </p>
                    <p className="text-xs text-slate-500">
                        Totaal modules: <span className="font-medium text-slate-700">{data.totalModules}</span>
                    </p>
                </>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const title = selectedMetric 
    ? `Faculteit Vergelijking: ${metricLabel}` 
    : "Faculteit Vergelijking (Algemene Basisinrichting)";

  const subtitle = selectedMetric 
    ? `Percentage modules per faculteit dat voldoet aan criterium '${metricLabel}'.`
    : "Gemiddeld percentage behaalde basiscriteria per faculteit.";

  return (
    <div className="bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm transition-all">
      <h3 className="text-lg font-semibold text-hl-primary mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6">{subtitle}</p>
      
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis 
              type="category" 
              dataKey="name" 
              width={150} 
              tick={{fill: '#475569', fontSize: 12}} 
            />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#f1f5f9'}} />
            <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={30}>
               {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={'#004d46'} /> // Using hl-primary
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};