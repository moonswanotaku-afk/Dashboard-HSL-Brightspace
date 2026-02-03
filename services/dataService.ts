import { ModuleData, FilterState, Snapshot, SimplifiedModuleData } from '../types';
import * as XLSX from 'xlsx';

// Helper to generate random date within last year
const getRandomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime())).toISOString();
};

// Mock data generator simulating an Excel import
export const generateMockData = (): ModuleData[] => {
  const faculties = ['Management & Bedrijf', 'Science & Technology', 'Zorg & Welzijn', 'Educatie'];
  const programs: Record<string, string[]> = {
    'Management & Bedrijf': ['Commerciële Economie (CE)', 'Bedrijfskunde (BK)', 'Human Resource Management (HRM)'],
    'Science & Technology': ['Informatica (INF)', 'Bio-Informatica (BIN)', 'Chemie (CH)'],
    'Zorg & Welzijn': ['Verpleegkunde (VPK)', 'Fysiotherapie (FT)'],
    'Educatie': ['Pabo', 'Tweedegraads Lerarenopleiding']
  };

  const data: ModuleData[] = [];
  const TOTAL_MODULES = 350;

  for (let i = 0; i < TOTAL_MODULES; i++) {
    const faculty = faculties[Math.floor(Math.random() * faculties.length)];
    const programList = programs[faculty];
    const program = programList[Math.floor(Math.random() * programList.length)];
    
    // Simulate deriving program code from module name
    const programCode = program.split('(')[1]?.replace(')', '') || program.substring(0, 3).toUpperCase();
    const moduleName = `${programCode}-M${Math.floor(Math.random() * 4) + 1}-${Math.floor(Math.random() * 1000)}`;

    const isActive = Math.random() > 0.15; // 15% are inactive/old
    const qualityFactor = faculty === 'Science & Technology' ? 0.7 : 0.5;
    
    // Determine if module is effectively empty
    const isEmpty = Math.random() < 0.05;

    // Simulate "Opmerkingen" for noise filtering
    let comments = '';
    const commentRand = Math.random();
    if (commentRand < 0.05) {
      comments = 'Algemene informatie pagina voor studenten';
    } else if (commentRand < 0.10) {
      comments = 'Dit is geen lesmodule, maar een sandbox';
    }

    data.push({
      id: `MOD-${i}`,
      name: `Module ${moduleName}: Inleiding`,
      code: moduleName,
      faculty: faculty,
      program: program,
      isActive: isActive,
      lastAccessDate: getRandomDate(new Date(2024, 0, 1), new Date()),
      comments: comments,
      
      // KPIs
      isEmpty: isEmpty,
      hasWelcomeText: !isEmpty && Math.random() < qualityFactor + 0.1,
      hasLearningGoals: !isEmpty && Math.random() < qualityFactor - 0.1,
      hasTeacherInfo: !isEmpty && Math.random() < qualityFactor,
      hasAssessmentInfo: !isEmpty && Math.random() < qualityFactor - 0.05,
      hasStandardStructure: !isEmpty && Math.random() < qualityFactor + 0.1,
      hasClearTitles: !isEmpty && Math.random() < qualityFactor + 0.2,
      hasNativeContent: !isEmpty && Math.random() < qualityFactor - 0.15, // Often just PDFs
      hasAssignments: !isEmpty && Math.random() < 0.8,
      hasInteractiveContent: !isEmpty && Math.random() < 0.3,
      hasCollaboration: !isEmpty && Math.random() < 0.2,
      hasDiscussions: !isEmpty && Math.random() < 0.25,
      hasAnnouncements: !isEmpty && Math.random() < 0.6,
      hasChecklists: !isEmpty && Math.random() < 0.1,
      hasReleaseConditions: !isEmpty && Math.random() < 0.15,
      hasVideo: !isEmpty && Math.random() < 0.4,
      hasConsistentNavigation: !isEmpty && Math.random() < qualityFactor + 0.05,
    });
  }

  return data;
};

// Excel Parsing Logic
export const parseExcelFile = async (file: File): Promise<ModuleData[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // 1. Tabblad Selectie (Prioriteit: "Modules" -> Index 1 -> Index 0)
        let targetSheetName = workbook.SheetNames.find(n => n.trim().toLowerCase() === 'modules');
        
        if (!targetSheetName) {
           if (workbook.SheetNames.length >= 2) {
             targetSheetName = workbook.SheetNames[1];
           } else {
             targetSheetName = workbook.SheetNames[0];
           }
        }
        
        const worksheet = workbook.Sheets[targetSheetName];
        
        // 2. Data Extractie & Header Detectie
        // We converteren de sheet naar een Array of Arrays (header: 1) om zelf de header rij te zoeken
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        
        if (!rawData || rawData.length === 0) {
            throw new Error("Het bestand lijkt leeg te zijn.");
        }

        // Zoek naar de rij die 'Brightspace_ModuleName' bevat
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(rawData.length, 20); i++) { // Scan de eerste 20 rijen
            const rowStr = rawData[i].map(c => String(c).toLowerCase()).join(' ');
            if (rowStr.includes('brightspace_modulename')) {
                headerRowIndex = i;
                break;
            }
        }

        if (headerRowIndex === -1) {
            // Fallback: Als we de specifieke kolom niet vinden, gokken we op rij 0
            headerRowIndex = 0;
            console.warn("Kon header 'Brightspace_ModuleName' niet vinden, gebruikt rij 1.");
        }

        const headers = rawData[headerRowIndex].map(h => String(h).trim());
        const dataRows = rawData.slice(headerRowIndex + 1);

        // 2b. Specifiek zoeken naar de 'Opmerkingen' kolom index
        const commentColIndex = headers.findIndex(h => {
          const lowerH = h.toLowerCase();
          return lowerH.includes('opmerking') || 
                 lowerH.includes('comment') || 
                 lowerH.includes('notes') || 
                 lowerH.includes('bijzonderheden');
        });

        console.log("Comments column found at index:", commentColIndex, "Header name:", commentColIndex !== -1 ? headers[commentColIndex] : 'NOT FOUND');

        const mappedData: ModuleData[] = dataRows.map((row, index) => {
          
          // Helper om waarde op te halen via exacte header match
          const getVal = (colName: string): any => {
              const colIndex = headers.findIndex(h => h.toLowerCase() === colName.toLowerCase().trim());
              return colIndex !== -1 ? row[colIndex] : null;
          };

          // 3. Waarde Conversie (Strikte check op 'Waar'/'Onwaar')
          const getBool = (colName: string): boolean => {
            const val = getVal(colName);
            if (val === undefined || val === null) return false;
            
            // Als Excel het al als boolean geeft
            if (typeof val === 'boolean') return val;
            
            const s = String(val).toLowerCase().trim();
            
            // Positieve waarden
            if (s === 'waar' || s === 'true' || s === 'yes' || s === 'ja' || s === '1') return true;
            
            // Alle andere waarden (inclusief 'onwaar', 'false', '', 'nee', '0') worden false
            return false;
          };

          const name = getVal('Brightspace_ModuleName') || `Module ${index}`;
          const code = getVal('IFW_ModuleCode') || getVal('Brightspace_ModuleCode') || `UNK-${index}`;
          const facultyRaw = getVal('Faculteit');
          const lastAccessRaw = getVal('IFW_Module MutationDate') || new Date().toISOString();
          
          // Opmerkingen uitlezen met de flexibele index
          let safeComments = '';
          if (commentColIndex !== -1) {
              const rawComment = row[commentColIndex];
              if (rawComment !== undefined && rawComment !== null) {
                  safeComments = String(rawComment).trim();
              }
          }
          
          // ROBUUSTHEID: Forceer string en default waarde voor Faculteit
          let safeFaculty = 'Overig';
          if (facultyRaw && String(facultyRaw).trim().length > 0) {
            safeFaculty = String(facultyRaw).trim();
          }

          // 4. Programma/Opleiding Afleiding
          let program = getVal('Kolom1'); // Mogelijke kolomnaam
          
          // Als programma leeg is, probeer af te leiden uit Code of Naam
          if (!program || String(program).trim() === '' || String(program).toLowerCase().includes('unknown')) {
             program = 'Onbekend'; // Default start waarde
             const combinedStr = (String(name) + ' ' + String(code)).toUpperCase();
             
             if (combinedStr.includes('CE') || combinedStr.includes('COMMERC')) program = 'Commerciële Economie (CE)';
             else if (combinedStr.includes('BK') || combinedStr.includes('BEDRIJF')) program = 'Bedrijfskunde (BK)';
             else if (combinedStr.includes('HRM')) program = 'Human Resource Management (HRM)';
             else if (combinedStr.includes('INF')) program = 'Informatica (INF)';
             else if (combinedStr.includes('BIN') || combinedStr.includes('BIO')) program = 'Bio-Informatica (BIN)';
             else if (combinedStr.includes('CH') || combinedStr.includes('CHEM')) program = 'Chemie (CH)';
             else if (combinedStr.includes('VPK') || combinedStr.includes('VERPLEEG')) program = 'Verpleegkunde (VPK)';
             else if (combinedStr.includes('FT') || combinedStr.includes('FYSIO')) program = 'Fysiotherapie (FT)';
             else if (combinedStr.includes('PABO')) program = 'Pabo';
          }

          const safeProgram = String(program).trim();

          // 5. Exacte Mapping naar Internal Keys
          return {
            id: String(getVal('IFW_CentralModuleID') || getVal('Brightspace_ModuleIdentifier') || `IMP-${index}`),
            name: String(name),
            code: String(code),
            faculty: safeFaculty,
            program: safeProgram,
            isActive: true, // Aanname: aanwezig in export = actief
            lastAccessDate: new Date(lastAccessRaw).toISOString(),
            comments: safeComments,
            
            // Mapping van specifieke vragen naar keys
            hasWelcomeText: getBool('Staat er een welkomsttekst of introductiepagina in de module?'),
            hasLearningGoals: getBool('Zijn er leerdoelen of leeruitkomsten genoemd?'),
            hasTeacherInfo: getBool('Is er een contactpagina of docentinfo aanwezig?'),
            hasAssessmentInfo: getBool('Is er informatie opgenomen over de wijze van toetsing en beoordelingscriteria?'),
            hasStandardStructure: getBool('Is de inhoud logisch geordend in weken of thema’s?'),
            hasClearTitles: getBool("Hebben onderdelen (eenheden, pagina en documenten) duidelijke titels (geen 'document1.pdf')?"),
            
            // Samengestelde content check
            hasNativeContent: getBool("Is er naast geüpload materiaal, ook eigen inhoud in Brightspace aangemaakt?") || 
                              getBool("Staan de teksten in Brightspace (ipv bv alleen een pdf studiehandleiding)"),
            
            hasAssignments: getBool('Moeten studenten iets uploaden/inleveren (opdrachten)?'),
            hasInteractiveContent: getBool('Zijn er interactieve materialen of toetsvormen (bijv. Quiz, Poll, oefentoets, video met vragen)?'),
            hasCollaboration: getBool('Is er de mogelijkheid tot samenwerking of peerfeedback (Groups, Discussions, FeedbackFruits)?'),
            hasDiscussions: getBool('Is er een Discussion forum opgenomen in de module?'),
            hasAnnouncements: getBool('Zijn er Announcements / nieuwsberichten geplaatst?'),
            hasChecklists: getBool('Is er een Checklist / overzicht met taken?'),
            hasReleaseConditions: getBool('Worden Release Conditions gebruikt (bijv. iets wordt pas zichtbaar na afronden)?'),
            hasVideo: getBool("Worden er video's of andere filmpjes gebruikt? (YouTube, MediaMission etc)"),
            hasConsistentNavigation: getBool('Is de navigatie consistent (bv zelfde indeling als andere modules)?'),
            isEmpty: getBool('Module is leeg'),
          };
        });

        // Filter eventuele lege rijen (waar naam undefined is of door Excel artefacten)
        const validData = mappedData.filter(d => d.name && d.name !== 'undefined');

        resolve(validData);
      } catch (error) {
        console.error("Parse Error:", error);
        reject(error);
      }
    };
    
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

export const filterData = (
  data: ModuleData[], 
  filters: FilterState
): ModuleData[] => {
  return data.filter(item => {
    // Safety 1: Check of item bestaat
    if (!item) return false;

    // 1. Basic Filters
    // Removed: "Show Inactive" filter
    
    // NEW: Hide Empty Modules
    if (filters.hideEmptyModules && item.isEmpty) return false;
    
    if (filters.selectedFaculty) {
        const itemFaculty = (item.faculty || '').toString();
        if (itemFaculty !== filters.selectedFaculty) return false;
    }

    if (filters.selectedProgram) {
        const itemProgram = (item.program || '').toString();
        if (itemProgram !== filters.selectedProgram) return false;
    }

    // 2. Search Logic
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      const matchesName = item.name.toLowerCase().includes(query);
      const matchesCode = item.code.toLowerCase().includes(query);
      
      if (!matchesName && !matchesCode) {
        return false;
      }
    }

    // 3. Ruis Filtering (Opmerkingen)
    if (filters.hideGeneralInfo && item.comments && item.comments.toLowerCase().includes('algemene informatie pagina')) {
      return false;
    }
    if (filters.hideNoLesson && item.comments && item.comments.toLowerCase().includes('dit is geen lesmodule')) {
      return false;
    }

    // 4. Manual Exclusions
    if (filters.excludedFaculties && filters.excludedFaculties.includes(item.faculty)) {
        return false;
    }
    if (filters.excludedPrograms && filters.excludedPrograms.includes(item.program)) {
        return false;
    }
    if (filters.excludedModuleIds && filters.excludedModuleIds.includes(item.id)) {
        return false;
    }

    return true;
  });
};

const KPI_KEYS: (keyof ModuleData)[] = [
    'hasWelcomeText', 'hasLearningGoals', 'hasTeacherInfo', 'hasAssessmentInfo',
    'hasStandardStructure', 'hasClearTitles', 'hasNativeContent', 'hasAssignments',
    'hasInteractiveContent', 'hasCollaboration', 'hasDiscussions', 'hasAnnouncements',
    'hasChecklists', 'hasReleaseConditions', 'hasVideo', 'hasConsistentNavigation', 'isEmpty'
];

export const calculateKPIs = (data: ModuleData[] | SimplifiedModuleData[]) => {
  const total = data.length;
  // Initialize result with total
  const result: any = { total };
  
  // Calculate count for every boolean property in ModuleData
  KPI_KEYS.forEach(key => {
    // We use 'as any' here because simplified data uses string indexing but shares the same boolean keys
    result[key] = total > 0 ? data.filter((d: any) => d[key] === true).length : 0;
  });

  return result;
};

// --- HISTORY / SNAPSHOT LOGIC ---

const HISTORY_STORAGE_KEY = 'BS_MONITOR_HISTORY';

export const getStoredSnapshots = (): Snapshot[] => {
  try {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    // Sort descending by date
    return parsed.sort((a: Snapshot, b: Snapshot) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  } catch (e) {
    console.error("Failed to load history", e);
    return [];
  }
};

export const saveSnapshot = (fileName: string, data: ModuleData[]): Snapshot => {
  const stats = calculateKPIs(data);
  const total = stats.total;
  
  const metrics: Record<string, number> = {};
  
  // Convert counts to percentages for storage
  Object.keys(stats).forEach(key => {
    if (key !== 'total') {
      metrics[key] = total > 0 ? Math.round((stats[key] / total) * 100) : 0;
    }
  });

  // Create Simplified Data for Drill-down filtering
  // We strip heavy text fields (id, name, comments, dates) to save LocalStorage space
  const simplifiedData: SimplifiedModuleData[] = data.map(d => {
      const simple: SimplifiedModuleData = {
          faculty: d.faculty,
          program: d.program
      };
      
      // Copy boolean flags
      KPI_KEYS.forEach(key => {
          simple[key as string] = d[key];
      });

      return simple;
  });

  const newSnapshot: Snapshot = {
    id: Date.now().toString(),
    date: new Date().toISOString(),
    fileName,
    totalModules: total,
    metrics,
    data: simplifiedData // Store the drill-down capable data
  };

  const currentHistory = getStoredSnapshots();
  // Add new to top
  const updatedHistory = [newSnapshot, ...currentHistory];
  
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory));
  } catch (e) {
    console.error("Failed to save snapshot (Storage full?)", e);
    alert("Kon de historie niet opslaan. Mogelijk is de lokale opslag vol.");
  }

  return newSnapshot;
};

export const deleteSnapshot = (id: string): Snapshot[] => {
  const current = getStoredSnapshots();
  const updated = current.filter(s => s.id !== id);
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const clearHistory = () => {
  localStorage.removeItem(HISTORY_STORAGE_KEY);
};

// --- HISTORICAL DRILL DOWN CALCULATION ---

export const calculateHistoricalStats = (snapshot: Snapshot, filters: FilterState) => {
    // If the snapshot is old and doesn't have the new 'data' field, return null (can't filter)
    if (!snapshot.data || snapshot.data.length === 0) {
        return null;
    }

    // Filter the simplified history data based on current active filters
    const filteredHistory = snapshot.data.filter(item => {
        // 1. Filter by Faculty if selected
        if (filters.selectedFaculty) {
            if (item.faculty !== filters.selectedFaculty) return false;
        }

        // 2. Filter by Program if selected
        if (filters.selectedProgram) {
            if (item.program !== filters.selectedProgram) return false;
        }

        // Note: We deliberately ignore 'showInactive', 'searchQuery' and manual exclusions 
        // for historical trends to keep the comparison relatively stable and performance high.
        // We assume the snapshot contains what was "active" at that time.

        return true;
    });

    if (filteredHistory.length === 0) return null;

    // Calculate percentages for this subset
    const stats = calculateKPIs(filteredHistory);
    const total = stats.total;
    const metrics: Record<string, number> = {};
    
    Object.keys(stats).forEach(key => {
        if (key !== 'total') {
            metrics[key] = total > 0 ? Math.round((stats[key] / total) * 100) : 0;
        }
    });

    return metrics;
};

// --- TREND DATA GENERATION FOR CHART ---

export interface TrendPoint {
  date: string;
  displayDate: string;
  value: number;
  totalModules: number;
}

export const getTrendData = (snapshots: Snapshot[], filters: FilterState, metricKey: string): TrendPoint[] => {
    // 1. Sort snapshots: Oldest first for the chart
    const sortedSnapshots = [...snapshots].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const trends: TrendPoint[] = [];

    sortedSnapshots.forEach(snap => {
        if (!snap.data || snap.data.length === 0) return;

        // 2. Filter snapshot data based on current View Context (Faculty/Program)
        const subset = snap.data.filter(item => {
             // 1. Filter by Faculty if selected
            if (filters.selectedFaculty) {
                if (item.faculty !== filters.selectedFaculty) return false;
            }

            // 2. Filter by Program if selected
            if (filters.selectedProgram) {
                if (item.program !== filters.selectedProgram) return false;
            }
            
            // Respect hideEmptyModules if possible, assuming older snapshots might have the field
            // if we saved it. If not saved, it defaults to undefined (falsy) which is okay.
            if (filters.hideEmptyModules && (item as any).isEmpty) return false;

            return true;
        });

        if (subset.length === 0) return;

        // 3. Calculate Metric
        const stats = calculateKPIs(subset);
        const total = stats.total;
        // Access dynamic key safely
        const count = subset.filter(d => d[metricKey] === true).length;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;

        trends.push({
            date: snap.date,
            displayDate: new Date(snap.date).toLocaleDateString('nl-NL', { day: '2-digit', month: 'short' }),
            value: pct,
            totalModules: total
        });
    });

    return trends;
};