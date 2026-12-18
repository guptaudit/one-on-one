import { AppState, Person, Meeting, ActionItem, DailyTask, ThemeName } from '../types';

const STORAGE_KEY = 'one_on_one_ledger_state';
const THEME_STORAGE_KEY = 'one_on_one_ledger_theme';
const VALID_THEMES: ThemeName[] = ['neutral-violet', 'purple-mood', 'forest-emerald', 'midnight-slate'];

const todayIso = new Date().toISOString().slice(0, 10);
const yesterdayIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const DEFAULT_DAILY_TASKS: DailyTask[] = [
  {
    id: 'dt-1',
    title: 'Review weekly roadmap priorities and outline top 3 goals',
    date: todayIso,
    completed: false,
    priority: 'high',
    category: 'Deep Work',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'dt-2',
    title: 'Complete 30-minute cardio & stretch workout',
    date: todayIso,
    completed: true,
    priority: 'medium',
    category: 'Health & Habits',
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  },
  {
    id: 'dt-3',
    title: 'Review project architecture draft and write notes',
    date: todayIso,
    completed: false,
    priority: 'medium',
    category: 'Focus',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'dt-4',
    title: 'Organize desk workspace and clear personal inbox',
    date: yesterdayIso,
    completed: false,
    priority: 'low',
    category: 'Admin & Chores',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
];

const DEFAULT_PEOPLE: Person[] = [
  {
    id: 'p-1',
    name: 'Evelyn Sterling',
    role: 'VP of Product Engineering',
    relationship: 'manager',
    archived: false,
    sortOrder: 0,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    scratchpad: 'Ask Evelyn about the Q4 promotion timeline and see if she has any early feedback on the mentor guidelines draft.',
  },
  {
    id: 'p-2',
    name: 'Jordan Vance',
    role: 'Senior Infrastructure Engineer',
    relationship: 'reportee',
    archived: false,
    sortOrder: 1,
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    scratchpad: "- Follow up on the DB partitioning latency report.\n- Ask if he wants to register for the Advanced PostgreSQL course this month.",
  },
  {
    id: 'p-3',
    name: 'Aria Mercer',
    role: 'Lead Frontend Designer',
    relationship: 'reportee',
    archived: false,
    sortOrder: 2,
    createdAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString(),
    scratchpad: 'Review design system progress for form inputs. Align on whether Jordan can support with state endpoint binding.',
  },
  {
    id: 'p-4',
    name: 'Marcus Thorne',
    role: 'Principal Product Manager',
    relationship: 'other',
    archived: false,
    sortOrder: 3,
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    scratchpad: 'Review draft roadmap slide. Confirm if engineering buffer is aligned.',
  }
];

const DEFAULT_MEETINGS: Meeting[] = [
  {
    id: 'm-1',
    personId: 'p-1',
    meetingDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    notes: 'Discussed alignment on H2 technical roadmap and my professional growth goals.\n\nEvelyn mentioned she is extremely happy with the stability of our recent cloud infrastructure rollout. Suggested I start focusing more on cross-functional mentorship and high-level architectural designs to strengthen my promotion track for next cycle.\n\nAlso discussed budget constraints for team training courses and set H2 targets.',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ['Career', 'Planning', 'Budget'],
  },
  {
    id: 'm-2',
    personId: 'p-2',
    meetingDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    notes: 'Bi-weekly alignment. Jordan is making spectacular headway on the database migration plan.\n\nWe brainstormed a solution to the primary key indexing bottleneck on the ledger events table. Jordan proposed creating a partitioned secondary index to isolate historical records. This looks very promising.\n\nJordan requested support for a premium database certification program next quarter to level up on distributed systems.',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ['Engineering', 'Feedback', 'Training'],
  },
  {
    id: 'm-3',
    personId: 'p-3',
    meetingDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    notes: 'Aria presented her final design proposals for the core component layout rewrite.\n\nShe built a highly tactile dashboard demo using beautiful spring animations and rich micro-interactions. The tactile layout feels extremely fluid and responsive.\n\nWe aligned on optimizing the main list render times before committing the changes. Aria requested pairing with Jordan next week on standard API endpoints.',
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ['Design', 'Performance'],
  },
  {
    id: 'm-4',
    personId: 'p-4',
    meetingDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    notes: 'Monthly sync with Marcus to review Q3 feature definitions.\n\nWe discussed tech-debt trade-offs for the incoming dashboard modules. Aligned on allocating a dedicated 1-week sprint to performance refactoring before tackling the new product initiatives.\n\nMarcus will update the stakeholder roadmap timeline accordingly.',
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ['Planning', 'Tech Debt'],
  }
];

const DEFAULT_ACTION_ITEMS: ActionItem[] = [
  {
    id: 'a-1',
    meetingId: 'm-1',
    personId: 'p-1',
    description: 'Draft personal development plan focusing on technical leadership and junior engineer mentorship.',
    status: 'open',
    owner: 'me',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'a-2',
    meetingId: 'm-1',
    personId: 'p-1',
    description: 'Review and approve budget proposal for Jordan’s database partition courses.',
    status: 'open',
    owner: 'them',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'a-3',
    meetingId: 'm-2',
    personId: 'p-2',
    description: 'Provide Jordan with official corporate feedback guidelines and templates.',
    status: 'done',
    owner: 'me',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'a-4',
    meetingId: 'm-2',
    personId: 'p-2',
    description: 'Finalize partitioned table schema draft and perform latency load benchmarks.',
    status: 'open',
    owner: 'them',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'a-5',
    meetingId: 'm-3',
    personId: 'p-3',
    description: 'Integrate fluid spring layout feedback and measure FPS performance under load.',
    status: 'open',
    owner: 'them',
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'a-6',
    meetingId: 'm-4',
    personId: 'p-4',
    description: 'Deliver detailed architectural scope estimate for modular dashboard options.',
    status: 'open',
    owner: 'me',
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
  }
];

function normalizeTheme(raw: unknown): ThemeName {
  if (typeof raw === 'string' && VALID_THEMES.includes(raw as ThemeName)) {
    return raw as ThemeName;
  }
  return 'neutral-violet';
}

function getLocalCachedState(): AppState | null {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized) {
      const parsed = JSON.parse(serialized);
      if (parsed && Array.isArray(parsed.people) && Array.isArray(parsed.meetings) && Array.isArray(parsed.actionItems)) {
        return {
          people: parsed.people,
          meetings: parsed.meetings,
          actionItems: parsed.actionItems,
          dailyTasks: Array.isArray(parsed.dailyTasks) ? parsed.dailyTasks : DEFAULT_DAILY_TASKS,
        };
      }
    }
  } catch (err) {
    console.error('Failed to parse local storage state', err);
  }
  return null;
}

function getDefaultSeedState(): AppState {
  return {
    people: DEFAULT_PEOPLE,
    meetings: DEFAULT_MEETINGS,
    actionItems: DEFAULT_ACTION_ITEMS,
    dailyTasks: DEFAULT_DAILY_TASKS,
  };
}

function writeLocalCache(state: AppState, theme?: ThemeName): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (theme) {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch (err) {
    console.error('Failed to update local cache', err);
  }
}

let activeThemeCache: ThemeName = normalizeTheme(
  typeof window !== 'undefined' ? localStorage.getItem(THEME_STORAGE_KEY) : 'neutral-violet'
);
let pendingSaveTimer: number | null = null;
let pendingPayload: { state: AppState; theme: ThemeName } | null = null;

async function persistToServer(state: AppState, theme: ThemeName, keepalive = false): Promise<boolean> {
  try {
    const response = await fetch('/api/db', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        people: state.people,
        meetings: state.meetings,
        actionItems: state.actionItems,
        dailyTasks: state.dailyTasks,
        theme,
      }),
      keepalive,
    });
    return response.ok;
  } catch (err) {
    console.error('Failed to write database file via API:', err);
    return false;
  }
}

export function flushPendingSave(): void {
  if (pendingSaveTimer !== null) {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  if (pendingPayload) {
    const { state, theme } = pendingPayload;
    pendingPayload = null;
    void persistToServer(state, theme, true);
  }
}

export async function loadDatabase(): Promise<{ state: AppState; theme: ThemeName; storageMode: 'file' | 'browser' }> {
  const localTheme = normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY));
  activeThemeCache = localTheme;

  try {
    const response = await fetch('/api/db');
    if (response.ok) {
      const payload = await response.json();
      if (payload.exists && payload.data) {
        const state: AppState = {
          people: Array.isArray(payload.data.people) ? payload.data.people : [],
          meetings: Array.isArray(payload.data.meetings) ? payload.data.meetings : [],
          actionItems: Array.isArray(payload.data.actionItems) ? payload.data.actionItems : [],
          dailyTasks: Array.isArray(payload.data.dailyTasks) ? payload.data.dailyTasks : [],
        };
        const theme = payload.theme ? normalizeTheme(payload.theme) : localTheme;
        activeThemeCache = theme;
        writeLocalCache(state, theme);
        return { state, theme, storageMode: 'file' };
      }

      // Database file does not exist yet: migrate existing browser data or seed defaults
      const initialState = getLocalCachedState() || getDefaultSeedState();
      writeLocalCache(initialState, localTheme);
      await persistToServer(initialState, localTheme);
      return { state: initialState, theme: localTheme, storageMode: 'file' };
    }
  } catch (err) {
    console.warn('Database API unreachable, falling back to browser storage:', err);
  }

  const fallbackState = getInitialState();
  return { state: fallbackState, theme: localTheme, storageMode: 'browser' };
}

export function getInitialState(): AppState {
  const cached = getLocalCachedState();
  if (cached) return cached;

  const state = getDefaultSeedState();
  writeLocalCache(state);
  return state;
}

export function saveState(state: AppState, theme?: ThemeName): void {
  if (theme) {
    activeThemeCache = theme;
  }
  writeLocalCache(state, activeThemeCache);

  pendingPayload = { state, theme: activeThemeCache };
  if (pendingSaveTimer !== null) {
    window.clearTimeout(pendingSaveTimer);
  }
  pendingSaveTimer = window.setTimeout(() => {
    pendingSaveTimer = null;
    if (pendingPayload) {
      const toSave = pendingPayload;
      pendingPayload = null;
      void persistToServer(toSave.state, toSave.theme);
    }
  }, 200);
}

export async function saveStateImmediate(state: AppState, theme?: ThemeName): Promise<void> {
  if (theme) {
    activeThemeCache = theme;
  }
  if (pendingSaveTimer !== null) {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  pendingPayload = null;
  writeLocalCache(state, activeThemeCache);
  await persistToServer(state, activeThemeCache);
}

export function saveTheme(theme: ThemeName, currentState: AppState): void {
  activeThemeCache = theme;
  writeLocalCache(currentState, theme);
  void persistToServer(currentState, theme);
}

export function clearState(): AppState {
  const empty: AppState = {
    people: [],
    meetings: [],
    actionItems: [],
    dailyTasks: [],
  };
  void saveStateImmediate(empty, activeThemeCache);
  return empty;
}

export function exportBackup(state: AppState): void {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
    JSON.stringify(state, null, 2)
  )}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', jsonString);
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadAnchor.setAttribute('download', `1on1_ledger_backup_${dateStr}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  document.body.removeChild(downloadAnchor);
}

export function importBackupFile(file: File): Promise<AppState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const result = event.target?.result as string;
        const parsed = JSON.parse(result);
        if (parsed && Array.isArray(parsed.people) && Array.isArray(parsed.meetings) && Array.isArray(parsed.actionItems)) {
          resolve({
            people: parsed.people,
            meetings: parsed.meetings,
            actionItems: parsed.actionItems,
            dailyTasks: Array.isArray(parsed.dailyTasks) ? parsed.dailyTasks : [],
          });
        } else {
          reject(new Error('Invalid file format: missing core collections.'));
        }
      } catch {
        reject(new Error('Failed to parse JSON backup file.'));
      }
    };
    reader.onerror = () => reject(new Error('File reading error.'));
    reader.readAsText(file);
  });
}
