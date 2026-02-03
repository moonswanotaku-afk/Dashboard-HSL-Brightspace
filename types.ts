export interface ModuleData {
  id: string;
  name: string;
  code: string;
  faculty: string;
  program: string; // Derived from code/name
  isActive: boolean;
  lastAccessDate: string;
  comments: string; // Field for 'Opmerkingen'
  
  // KPI Booleans
  hasWelcomeText: boolean;         // Welkomsttekst/introductie
  hasLearningGoals: boolean;       // Leerdoelen/leeruitkomsten
  hasTeacherInfo: boolean;         // Docentinfo
  hasAssessmentInfo: boolean;      // Toetsing/beoordelingscriteria
  hasStandardStructure: boolean;   // Structuur (weken/thema's)
  hasClearTitles: boolean;         // Duidelijke titels
  hasNativeContent: boolean;       // Eigen inhoud in Brightspace (geen PDF dump)
  hasAssignments: boolean;         // Inleveropdrachten
  hasInteractiveContent: boolean;  // Interactief (Quiz, Poll, etc)
  hasCollaboration: boolean;       // Samenwerking/Peerfeedback
  hasDiscussions: boolean;         // Discussion forum
  hasAnnouncements: boolean;       // Nieuwsberichten
  hasChecklists: boolean;          // Checklists
  hasReleaseConditions: boolean;   // Release conditions
  hasVideo: boolean;               // Video's
  hasConsistentNavigation: boolean;// Consistente navigatie
  isEmpty: boolean;                // Module is leeg
}

// Minimal data structure for storage to allow historical drill-down filtering
// We omit strings like name/comments/code to save LocalStorage space
export interface SimplifiedModuleData {
  faculty: string;
  program: string;
  [key: string]: boolean | string; // Allow dynamic access for KPI keys
}

export interface KPIStats {
  label: string;
  key: keyof ModuleData;
  count: number;
  total: number;
  percentage: number;
}

export interface Snapshot {
  id: string;
  date: string;
  fileName: string;
  totalModules: number;
  // Global percentages (kept for quick access)
  metrics: Record<string, number>;
  // NEW: Stored subset of data for dynamic historical filtering
  data?: SimplifiedModuleData[]; 
}

export type ViewMode = 'DASHBOARD' | 'DRILL';

export interface FilterState {
  searchQuery: string;
  // Changed: Replaced showInactive with hideEmptyModules
  hideEmptyModules: boolean;
  selectedFaculty: string | null;
  selectedProgram: string | null;
  hideGeneralInfo: boolean;
  hideNoLesson: boolean;
  
  // Manual Exclusions
  excludedFaculties: string[];
  excludedPrograms: string[];
  excludedModuleIds: string[];
}