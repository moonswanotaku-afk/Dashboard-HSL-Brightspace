import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, GraduationCap, Users, FileText, Filter, ChevronRight, AlertCircle, Building2, Upload,
  ClipboardCheck, Type, PenTool, UploadCloud, MousePointerClick, Users2, MessageSquare, Bell, CheckSquare, Lock, Video, Navigation, Ban, Settings, Search, History
} from 'lucide-react';
import { generateMockData, filterData, calculateKPIs, parseExcelFile, saveSnapshot, getStoredSnapshots, deleteSnapshot, clearHistory, calculateHistoricalStats } from './services/dataService';
import { ModuleData, FilterState, ViewMode, Snapshot } from './types';
import { InfoCard } from './components/InfoCard';
import { FacultyComparisonChart } from './components/FacultyComparisonChart';
import { ModuleTable } from './components/ModuleTable';
import { DrillDownView } from './components/DrillDownView';
import { FilterSettingsModal } from './components/FilterSettingsModal';
import { HistoryModal } from './components/HistoryModal';
import { TrendChart } from './components/TrendChart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Configuration for the 17 Metric Cards
const METRIC_GROUPS = [
  {
    title: "Basis & Uniformiteit",
    metrics: [
      { key: 'hasWelcomeText', label: 'Welkomsttekst', icon: LayoutDashboard, desc: 'Is er een welkomsttekst of introductiepagina?' },
      { key: 'hasTeacherInfo', label: 'Docentinfo', icon: Users, desc: 'Is er een contactpagina of docentinfo aanwezig?' },
      { key: 'hasStandardStructure', label: 'Structuur', icon: FileText, desc: 'Logische ordening in weken of thema’s?' },
      { key: 'hasConsistentNavigation', label: 'Navigatie', icon: Navigation, desc: 'Is de navigatie consistent met de standaard?' },
      { key: 'isEmpty', label: 'Leeg', icon: Ban, desc: 'Is de module leeg?' },
    ]
  },
  {
    title: "Inhoud & Kwaliteit",
    metrics: [
      { key: 'hasLearningGoals', label: 'Leerdoelen', icon: GraduationCap, desc: 'Zijn er leerdoelen of uitkomsten genoemd?' },
      { key: 'hasAssessmentInfo', label: 'Toetsing', icon: ClipboardCheck, desc: 'Informatie over wijze van toetsing & criteria?' },
      { key: 'hasClearTitles', label: 'Titels', icon: Type, desc: 'Duidelijke titels (geen "document1.pdf")?' },
      { key: 'hasNativeContent', label: 'Eigen Inhoud', icon: PenTool, desc: 'Eigen content in Brightspace (niet alleen PDF)?' },
    ]
  },
  {
    title: "Interactie & Activering",
    metrics: [
      { key: 'hasAssignments', label: 'Opdrachten', icon: UploadCloud, desc: 'Moeten studenten iets inleveren?' },
      { key: 'hasInteractiveContent', label: 'Interactie', icon: MousePointerClick, desc: 'Quiz, Poll, oefentoets of interactieve video?' },
      { key: 'hasCollaboration', label: 'Samenwerking', icon: Users2, desc: 'Groups, Discussions of FeedbackFruits?' },
      { key: 'hasDiscussions', label: 'Discussies', icon: MessageSquare, desc: 'Is er een Discussion forum opgenomen?' },
      { key: 'hasVideo', label: 'Video', icon: Video, desc: 'Worden er video\'s of filmpjes gebruikt?' },
    ]
  },
  {
    title: "Organisatie",
    metrics: [
      { key: 'hasAnnouncements', label: 'Nieuws', icon: Bell, desc: 'Zijn er Announcements geplaatst?' },
      { key: 'hasChecklists', label: 'Checklist', icon: CheckSquare, desc: 'Is er een overzicht met taken?' },
      { key: 'hasReleaseConditions', label: 'Release Conditions', icon: Lock, desc: 'Wordt content voorwaardelijk vrijgegeven?' },
    ]
  }
];

const App: React.FC = () => {
  // Application State
  const [rawData, setRawData] = useState<ModuleData[]>([]);
  const [dataContext, setDataContext] = useState<{ source: 'mock' | 'upload', label: string }>({ 
    source: 'mock', 
    label: 'Snapshot: November 2025' 
  });
  
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    hideEmptyModules: true,
    selectedFaculty: null,
    selectedProgram: null,
    hideGeneralInfo: true,
    hideNoLesson: true,
    excludedFaculties: [],
    excludedPrograms: [],
    excludedModuleIds: [],
  });

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  
  // Drill-down State
  const [viewMode, setViewMode] = useState<ViewMode>('DASHBOARD');
  const [activeMetric, setActiveMetric] = useState<keyof ModuleData | null>(null);
  const [activeMetricLabel, setActiveMetricLabel] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load initial data and history
  useEffect(() => {
    const data = generateMockData();
    setRawData(data);
    setSnapshots(getStoredSnapshots());
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const parsedData = await parseExcelFile(file);
        setRawData(parsedData);
        setDataContext({ source: 'upload', label: `Bestand: ${file.name}` });
        
        // Auto-save history snapshot upon upload
        const newSnapshot = saveSnapshot(file.name, parsedData);
        setSnapshots(prev => [newSnapshot, ...prev]);

        setFilters({ 
          searchQuery: '',
          hideEmptyModules: true,
          selectedFaculty: null, 
          selectedProgram: null,
          hideGeneralInfo: true,
          hideNoLesson: true,
          excludedFaculties: [],
          excludedPrograms: [],
          excludedModuleIds: [],
        });
        resetDrill();
      } catch (error) {
        console.error("Error parsing file", error);
        alert("Fout bij het lezen van het Excel bestand. Controleer of het formaat geldig is.");
      }
    }
  };

  // --- HISTORY MANAGEMENT ---

  const handleDeleteSnapshot = (id: string) => {
    const updated = deleteSnapshot(id);
    setSnapshots(updated);
  };

  const handleClearHistory = () => {
    clearHistory();
    setSnapshots([]);
  };

  // Derived Data
  const filteredData = useMemo(() => 
    filterData(rawData, filters),
    [rawData, filters]
  );

  const stats = useMemo(() => calculateKPIs(filteredData), [filteredData]);

  // Determine which comparison snapshot to use for trends
  // Strategy: If we just uploaded, snapshots[0] is current. snapshots[1] is previous.
  // Comparison is always against the *previous* stored snapshot.
  const comparisonSnapshot = useMemo(() => {
      if (snapshots.length < 2) return null;
      return snapshots[1]; // The second item is the previous measurement
  }, [snapshots]);

  // DYNAMIC HISTORICAL STATS:
  // Re-calculate historical percentages based on the CURRENT active filters (Faculty/Program)
  // This allows the trend indicators to be relevant for the Drill-down view.
  const historicalContextStats = useMemo(() => {
    if (!comparisonSnapshot) return null;
    return calculateHistoricalStats(comparisonSnapshot, filters);
  }, [comparisonSnapshot, filters]); // Re-run when filters change

  // Helper to calculate trend
  const getTrend = (key: string, currentPct: number): number | undefined => {
      // If we have search query or manual exclusions, trends might be misleading, 
      // but if we are just drilling down to Faculty/Program, we WANT to show them now.
      if (filters.searchQuery) return undefined;
      
      if (!historicalContextStats) return undefined;
      
      const prevPct = historicalContextStats[key];
      if (prevPct === undefined) return undefined;

      return currentPct - prevPct;
  };

  // Lists for Filter Modal (Use rawData to get ALL options, not just filtered ones)
  const allFaculties: string[] = useMemo(() => 
    Array.from<string>(new Set(rawData.map(d => d.faculty).filter(f => f && f.trim() !== ''))).sort(),
    [rawData]
  );
  
  const allPrograms: string[] = useMemo(() => 
    Array.from<string>(new Set(rawData.map(d => d.program).filter(p => p && p.trim() !== ''))).sort(),
    [rawData]
  );

  // Filter Dropdown Options (Depends on current context)
  const availableFacultiesDropdown: string[] = useMemo(() => 
    Array.from<string>(new Set(filteredData.map(d => d.faculty).filter(f => f && f.trim() !== ''))).sort(),
    [filteredData]
  );

  const availableProgramsDropdown: string[] = filters.selectedFaculty 
    ? Array.from<string>(new Set(rawData
        .filter(d => d.faculty === filters.selectedFaculty)
        // Apply existing exclusions logic for dropdowns too, loosely, but mostly we want valid options
        .filter(d => !filters.excludedPrograms.includes(d.program))
        .map(d => d.program)
        .filter(p => p && p.trim() !== '')
      )).sort()
    : [];

  // --- Handlers ---

  const handleFacultySelect = (faculty: string) => {
    // Treat empty string as null (reset)
    const value = faculty === "" ? null : faculty;
    setFilters(prev => ({ ...prev, selectedFaculty: value, selectedProgram: null }));
  };

  const handleProgramSelect = (program: string) => {
    const value = program === "" ? null : program;
    setFilters(prev => ({ ...prev, selectedProgram: value }));
  };

  const resetFilters = () => {
    setFilters(prev => ({ 
      ...prev,
      searchQuery: '',
      hideEmptyModules: true,
      selectedFaculty: null, 
      selectedProgram: null,
      hideGeneralInfo: true,
      hideNoLesson: true
      // NOTE: We do NOT reset manual exclusions here, only the view filters. 
      // Manual exclusions are reset in the modal.
    }));
    resetDrill();
  };
  
  const handleHeaderClick = () => {
    resetFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetDrill = () => {
    setViewMode('DASHBOARD');
    setActiveMetric(null);
    setActiveMetricLabel('');
  };

  // 1. Metric Click Handler (Entry point for Drill-down)
  const handleMetricClick = (key: string, label: string) => {
    setActiveMetric(key as keyof ModuleData);
    setActiveMetricLabel(label);
    setViewMode('DRILL');
  };

  // 2. Drill Select Handler (Going Deeper)
  const handleDrillSelect = (value: string) => {
    if (!filters.selectedFaculty) {
        handleFacultySelect(value);
    } else if (!filters.selectedProgram) {
        handleProgramSelect(value);
    }
  };

  // 3. Drill Back Handler (Going Up)
  const handleDrillBack = () => {
    if (filters.selectedProgram) {
        setFilters(prev => ({ ...prev, selectedProgram: null }));
    } else if (filters.selectedFaculty) {
        setFilters(prev => ({ ...prev, selectedFaculty: null }));
    } else {
        resetDrill();
    }
  };

  // 4. Exclusion Handlers
  const handleToggleFacultyExclusion = (faculty: string) => {
    setFilters(prev => {
        const isExcluded = prev.excludedFaculties.includes(faculty);
        return {
            ...prev,
            excludedFaculties: isExcluded 
                ? prev.excludedFaculties.filter(f => f !== faculty)
                : [...prev.excludedFaculties, faculty]
        };
    });
  };

  const handleToggleProgramExclusion = (program: string) => {
    setFilters(prev => {
        const isExcluded = prev.excludedPrograms.includes(program);
        return {
            ...prev,
            excludedPrograms: isExcluded 
                ? prev.excludedPrograms.filter(p => p !== program)
                : [...prev.excludedPrograms, program]
        };
    });
  };

  const handleResetExclusions = () => {
      setFilters(prev => ({
          ...prev,
          excludedFaculties: [],
          excludedPrograms: [],
          excludedModuleIds: []
      }));
  };

  const handleHideModule = (moduleId: string) => {
      setFilters(prev => ({
          ...prev,
          excludedModuleIds: [...prev.excludedModuleIds, moduleId]
      }));
  };

  // Determine Drill Level based on Filters
  const getDrillLevel = () => {
    if (filters.selectedProgram) return 'MODULE_LIST';
    if (filters.selectedFaculty) return 'PROGRAM_LIST';
    return 'FACULTY_LIST';
  };

  const getContextLabel = () => {
    if (filters.selectedProgram) return `Opleiding: ${filters.selectedProgram}`;
    if (filters.selectedFaculty) return `Faculteit: ${filters.selectedFaculty}`;
    return 'Hogeschool Leiden (Totaal)';
  };

  // Chart Data for dashboard
  const kpiChartData = [
    { name: 'Welkomst', value: stats.hasWelcomeText, total: stats.total, pct: Math.round((stats.hasWelcomeText / stats.total) * 100) || 0 },
    { name: 'Docent', value: stats.hasTeacherInfo, total: stats.total, pct: Math.round((stats.hasTeacherInfo / stats.total) * 100) || 0 },
    { name: 'Doelen', value: stats.hasLearningGoals, total: stats.total, pct: Math.round((stats.hasLearningGoals / stats.total) * 100) || 0 },
    { name: 'Toetsing', value: stats.hasAssessmentInfo, total: stats.total, pct: Math.round((stats.hasAssessmentInfo / stats.total) * 100) || 0 },
    { name: 'Structuur', value: stats.hasStandardStructure, total: stats.total, pct: Math.round((stats.hasStandardStructure / stats.total) * 100) || 0 },
    { name: 'Content', value: stats.hasNativeContent, total: stats.total, pct: Math.round((stats.hasNativeContent / stats.total) * 100) || 0 },
  ];

  const excludedCount = filters.excludedFaculties.length + filters.excludedPrograms.length + filters.excludedModuleIds.length;

  const CustomKPIChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-hl-white p-3 border border-hl-light shadow-lg rounded text-sm z-50">
          <p className="font-bold text-hl-primary mb-1">{label}</p>
          <div className="flex items-center justify-between gap-4">
              <span className="text-slate-600">Score:</span>
              <span className="font-bold text-hl-primary">{data.pct}%</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
              <span className="font-medium text-slate-700">{data.value}</span> van de <span className="font-medium text-slate-700">{data.total}</span> modules
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12 font-sans">
      {/* HEADER */}
      <header className="bg-hl-white border-b border-hl-light sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4 cursor-pointer" onClick={handleHeaderClick}>
            <img 
                src="logo.png" 
                alt="Hogeschool Leiden Logo" 
                className="h-12 w-auto object-contain"
                onError={(e) => {
                    // Fallback if logo.png missing
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
            />
            {/* Fallback Logo Block */}
            <div className="hidden h-12 w-12 bg-hl-primary text-white flex items-center justify-center font-bold text-xl rounded">HL</div>
            
            <div className="border-l border-hl-light pl-4 h-10 flex flex-col justify-center">
              <h1 className="text-xl font-bold text-hl-primary tracking-tight">Brightspace Monitor</h1>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Onderwijs & Innovatie</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
                onClick={() => setIsFilterModalOpen(true)}
                className={`hidden md:flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors shadow-sm border ${excludedCount > 0 ? 'bg-hl-light/20 border-hl-primary text-hl-primary' : 'bg-hl-white border-hl-light text-slate-600 hover:bg-slate-50'}`}
            >
                <Settings size={18} />
                Filters
                {excludedCount > 0 && <span className="bg-hl-primary text-white text-[10px] px-1.5 py-0.5 rounded-full">{excludedCount}</span>}
            </button>

            <button 
              onClick={() => setIsHistoryModalOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors shadow-sm border bg-hl-white border-hl-light text-slate-600 hover:bg-slate-50"
            >
               <History size={18} />
               Historie Beheer
            </button>

            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".xlsx, .xls" />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="hidden md:flex items-center gap-2 bg-hl-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-hl-secondary transition-colors shadow-sm"
            >
              <Upload size={18} />
              Upload Dataset
            </button>
            
            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-400 uppercase">Huidige Data</span>
              <span className="text-sm font-medium text-hl-primary truncate max-w-[200px]">{dataContext.label}</span>
            </div>
          </div>
        </div>
      </header>

      {/* MODALS */}
      <FilterSettingsModal 
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        allFaculties={allFaculties}
        allPrograms={allPrograms}
        excludedFaculties={filters.excludedFaculties}
        excludedPrograms={filters.excludedPrograms}
        excludedModuleCount={filters.excludedModuleIds.length}
        onToggleFaculty={handleToggleFacultyExclusion}
        onToggleProgram={handleToggleProgramExclusion}
        onResetExclusions={handleResetExclusions}
      />

      <HistoryModal 
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        snapshots={snapshots}
        onDelete={handleDeleteSnapshot}
        onClearAll={handleClearHistory}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* BREADCRUMBS & FILTERS */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <nav className="flex items-center text-sm font-medium text-slate-500">
             <button onClick={resetFilters} className={`hover:text-hl-primary transition-colors ${!filters.selectedFaculty ? 'text-hl-primary font-bold' : ''}`}>Hogeschool</button>
             {filters.selectedFaculty && <><ChevronRight size={16} className="mx-2 text-hl-light" /><span className={`${!filters.selectedProgram ? 'text-hl-primary font-bold' : ''}`}>{filters.selectedFaculty}</span></>}
             {filters.selectedProgram && <><ChevronRight size={16} className="mx-2 text-hl-light" /><span className="text-hl-primary font-bold">{filters.selectedProgram}</span></>}
             
             {/* Add breadcrumb for metric if active */}
             {viewMode === 'DRILL' && activeMetricLabel && (
                <>
                    <ChevronRight size={16} className="mx-2 text-hl-light" />
                    <span className="text-hl-primary bg-hl-light/20 px-3 py-1 rounded-full text-xs font-bold border border-hl-light">
                        {activeMetricLabel}
                    </span>
                </>
             )}
          </nav>

          {/* FILTER BAR */}
          <div className="flex flex-wrap items-center gap-3 bg-hl-white p-2 rounded-lg border border-hl-light shadow-sm">
            {/* Search Input */}
            <div className="relative group">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hl-secondary group-focus-within:text-hl-primary" />
              <input 
                type="text" 
                placeholder="Zoek module..." 
                value={filters.searchQuery}
                onChange={(e) => setFilters(prev => ({...prev, searchQuery: e.target.value}))}
                className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-transparent hover:bg-white hover:border-hl-light focus:bg-white focus:border-hl-primary focus:outline-none rounded-md text-hl-primary placeholder-slate-400 w-40 sm:w-56 transition-all"
              />
            </div>

            <div className="w-px h-4 bg-hl-light hidden sm:block"></div>
            
            <Filter size={16} className="text-hl-secondary ml-2" />
            
            {/* FACULTY DROPDOWN */}
            <select 
              className="bg-transparent text-sm font-medium text-hl-primary focus:outline-none cursor-pointer hover:text-hl-secondary border border-transparent hover:border-hl-light rounded px-2 py-1 transition-colors"
              value={filters.selectedFaculty || ''}
              onChange={(e) => handleFacultySelect(e.target.value)}
            >
              <option value="">Alle Faculteiten</option>
              {allFaculties.map(f => <option key={f} value={f}>{f}</option>)}
            </select>

            <ChevronRight size={14} className="text-hl-light hidden sm:block" />

            {/* PROGRAM DROPDOWN */}
            <select 
              className={`bg-transparent text-sm font-medium text-hl-primary focus:outline-none border border-transparent rounded px-2 py-1 transition-colors ${
                !filters.selectedFaculty 
                  ? 'opacity-50 cursor-not-allowed' 
                  : 'cursor-pointer hover:text-hl-secondary hover:border-hl-light'
              }`}
              value={filters.selectedProgram || ''}
              onChange={(e) => handleProgramSelect(e.target.value)}
              disabled={!filters.selectedFaculty}
            >
              <option value="">Alle Opleidingen</option>
              {availableProgramsDropdown.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            
            {/* Ruis Filters - Always available */}
            <div className="w-px h-4 bg-hl-light hidden sm:block ml-2"></div>
            <div className="flex items-center gap-4 px-2">
               <label 
                 className="flex items-center gap-2 cursor-pointer group"
                 title="Verberg modules die gemarkeerd zijn als 'Algemene informatie pagina' (ruisfilter)"
               >
                <input 
                  type="checkbox" 
                  checked={filters.hideGeneralInfo}
                  onChange={(e) => setFilters(prev => ({...prev, hideGeneralInfo: e.target.checked}))}
                  className="rounded text-hl-primary focus:ring-hl-primary border-hl-light h-4 w-4"
                />
                <span className="text-xs text-slate-600 group-hover:text-hl-primary transition-colors">Verberg Info</span>
              </label>

              <label 
                 className="flex items-center gap-2 cursor-pointer group"
                 title="Verberg modules die gemarkeerd zijn als 'Geen lesmodule' of 'Sandbox' (ruisfilter)"
               >
                <input 
                  type="checkbox" 
                  checked={filters.hideNoLesson}
                  onChange={(e) => setFilters(prev => ({...prev, hideNoLesson: e.target.checked}))}
                  className="rounded text-hl-primary focus:ring-hl-primary border-hl-light h-4 w-4"
                />
                <span className="text-xs text-slate-600 group-hover:text-hl-primary transition-colors">Verberg Geen Les</span>
              </label>

              <label 
                 className="flex items-center gap-2 cursor-pointer group"
                 title="Verberg modules die als 'Leeg' zijn aangemerkt"
               >
                <input 
                  type="checkbox" 
                  checked={filters.hideEmptyModules}
                  onChange={(e) => setFilters(prev => ({...prev, hideEmptyModules: e.target.checked}))}
                  className="rounded text-hl-primary focus:ring-hl-primary border-hl-light h-4 w-4"
                />
                <span className="text-xs text-slate-600 group-hover:text-hl-primary transition-colors">Verberg Lege Modules</span>
              </label>
            </div>
          </div>
        </div>

        {/* --- VIEW SWITCHER --- */}

        {viewMode === 'DASHBOARD' ? (
            // --- DASHBOARD VIEW ---
            <>
                {/* METRICS GRID */}
                <div className="space-y-8 mb-10">
                {METRIC_GROUPS.map((group) => (
                    <div key={group.title}>
                    <h2 className="text-sm font-bold text-hl-secondary uppercase tracking-wider mb-3 ml-1">{group.title}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {group.metrics.map((metric) => {
                          const currentPct = stats.total > 0 ? Math.round((stats[metric.key as keyof typeof stats] / stats.total) * 100) : 0;
                          const trend = getTrend(metric.key, currentPct);
                          
                          return (
                            <InfoCard 
                                key={metric.key}
                                title={metric.label}
                                value={stats[metric.key as keyof typeof stats]}
                                total={stats.total}
                                icon={<metric.icon size={20} />}
                                description={metric.desc}
                                onClick={() => handleMetricClick(metric.key, metric.label)}
                                isSelected={activeMetric === metric.key}
                                trend={trend}
                            />
                          );
                        })}
                    </div>
                    </div>
                ))}
                </div>

                {/* TREND CHART - Always Visible (Moved to Middle) */}
                <div className="mb-10 my-8">
                    <TrendChart snapshots={snapshots} filters={filters} />
                </div>

                {/* MAIN CONTENT AREA */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* LEFT: Charts */}
                <div className="lg:col-span-2 space-y-8">
                    {!filters.selectedFaculty && (
                    <FacultyComparisonChart 
                        data={filteredData} 
                        selectedMetric={activeMetric}
                        metricLabel={activeMetricLabel}
                    />
                    )}
                    
                    <div className="bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm">
                    <h3 className="text-lg font-semibold text-hl-primary mb-2">
                        {filters.selectedProgram ? `Focus KPI's: ${filters.selectedProgram}` : filters.selectedFaculty ? `Focus KPI's: ${filters.selectedFaculty}` : 'Hogeschool Focus KPI\'s'}
                    </h3>
                    <p className="text-sm text-slate-500 mb-6">Selectie van belangrijke basis-indicatoren.</p>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={kpiChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                            <Tooltip content={<CustomKPIChartTooltip />} cursor={{fill: '#f1f5f9'}} />
                            <Bar dataKey="pct" name="Percentage" radius={[4, 4, 0, 0]} barSize={50}>
                            {kpiChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.pct > 70 ? '#004d46' : '#7ba39f'} />
                            ))}
                            </Bar>
                        </BarChart>
                        </ResponsiveContainer>
                    </div>
                    </div>

                    {(filters.selectedFaculty || filters.searchQuery) && <ModuleTable data={filteredData} onHideModule={handleHideModule} />}
                </div>

                {/* RIGHT: Coaching Panel - REMOVED, only Faculty shortcut remains */}
                <div className="space-y-6">
                    
                    {!filters.selectedFaculty && (
                    <div className="bg-hl-white p-6 rounded-lg border border-hl-light shadow-sm sticky top-24">
                        <h3 className="font-semibold text-hl-primary mb-4">Snel naar Faculteit</h3>
                        <div className="space-y-2">
                            {availableFacultiesDropdown.map(f => (
                            <button key={f} onClick={() => handleFacultySelect(f)} className="w-full text-left px-4 py-3 rounded-md hover:bg-slate-50 border border-transparent hover:border-hl-light text-slate-600 text-sm flex justify-between items-center transition-all group">
                                <span className="flex items-center gap-2 group-hover:text-hl-primary"><Building2 size={16} className="text-slate-400 group-hover:text-hl-secondary" />{f}</span>
                                <ChevronRight size={14} className="text-slate-300 group-hover:text-hl-secondary" />
                            </button>
                            ))}
                        </div>
                    </div>
                    )}
                </div>
                </div>
            </>
        ) : (
            // --- DRILL DOWN VIEW ---
            <DrillDownView 
                data={filteredData}
                metricKey={activeMetric!}
                metricLabel={activeMetricLabel}
                level={getDrillLevel()}
                onSelect={handleDrillSelect}
                onBack={handleDrillBack}
                onHideModule={handleHideModule}
                contextLabel={getContextLabel()}
                historyData={comparisonSnapshot?.data || []}
                snapshots={snapshots}
                filters={filters}
            />
        )}
      </main>
    </div>
  );
};

export default App;