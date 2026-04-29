import React, { useState, useEffect } from 'react';
import { Users, ClipboardList, Activity, Upload, Download, Plus, Trash2, AlertCircle, CheckCircle2, RotateCcw, ChevronRight, Save, Printer, Share2, PlusSquare, BarChart3, Archive } from 'lucide-react';

// ============ CONSTANTS ============
const POSITIONS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'LCF', 'RCF', 'RF'];
const INFIELD = ['P', 'C', '1B', '2B', '3B', 'SS'];
const OUTFIELD = ['LF', 'LCF', 'RCF', 'RF'];
const DEFAULT_INNINGS = 6;

const PITCH_LIMITS = { 8: 50, 9: 75, 10: 75, 11: 85, 12: 85 };
const REST_DAYS = [
  { min: 1, max: 20, days: 0 },
  { min: 21, max: 35, days: 1 },
  { min: 36, max: 50, days: 2 },
  { min: 51, max: 65, days: 3 },
  { min: 66, max: 999, days: 4 },
];

const getRestRequired = (pitches) => {
  if (pitches <= 0) return 0;
  return REST_DAYS.find(r => pitches >= r.min && pitches <= r.max)?.days ?? 4;
};

const getMaxPitches = (age) => PITCH_LIMITS[age] ?? 50;

const daysBetween = (d1, d2) => {
  const a = new Date(d1); a.setHours(0,0,0,0);
  const b = new Date(d2); b.setHours(0,0,0,0);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
};

const todayStr = () => new Date().toISOString().split('T')[0];

// ============ STORAGE HELPER (localStorage-based) ============
const STORAGE_PREFIX = 'rhll_aa_';
const storage = {
  async get(key) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const value = window.localStorage.getItem(STORAGE_PREFIX + key);
      if (value === null) return null;
      return { value };
    } catch (e) {
      return null;
    }
  },
  async set(key, value) {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('Storage unavailable');
    }
    window.localStorage.setItem(STORAGE_PREFIX + key, value);
    return { value };
  },
};

// ============ MAIN APP ============
export default function App() {
  const [tab, setTab] = useState('roster');
  const [roster, setRoster] = useState([]);
  const [pitchHistory, setPitchHistory] = useState([]);
  const [gameHistory, setGameHistory] = useState([]);
  const [currentGame, setCurrentGame] = useState(null);
  const [strategy, setStrategy] = useState('equity');
  const [innings, setInnings] = useState(DEFAULT_INNINGS);
  const [loaded, setLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await storage.get('roster');
        if (r) setRoster(JSON.parse(r.value));
        const h = await storage.get('pitchHistory');
        if (h) setPitchHistory(JSON.parse(h.value));
        const gh = await storage.get('gameHistory');
        if (gh) setGameHistory(JSON.parse(gh.value));
        const g = await storage.get('currentGame');
        if (g) setCurrentGame(JSON.parse(g.value));
        const s = await storage.get('settings');
        if (s) {
          const settings = JSON.parse(s.value);
          setStrategy(settings.strategy || 'equity');
          setInnings(settings.innings || DEFAULT_INNINGS);
        }
      } catch (e) { /* first load, no data */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    (async () => {
      try {
        await storage.set('roster', JSON.stringify(roster));
        await storage.set('pitchHistory', JSON.stringify(pitchHistory));
        await storage.set('gameHistory', JSON.stringify(gameHistory));
        await storage.set('currentGame', JSON.stringify(currentGame));
        await storage.set('settings', JSON.stringify({ strategy, innings }));
        setSaveStatus('Saved');
        setStorageError(false);
        setTimeout(() => setSaveStatus(''), 1500);
      } catch (e) {
        setStorageError(true);
        setSaveStatus('');
      }
    })();
  }, [roster, pitchHistory, gameHistory, currentGame, strategy, innings, loaded]);

  if (!loaded) {
    return <div className="flex items-center justify-center h-screen bg-slate-50 text-slate-600">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-gradient-to-r from-blue-700 to-blue-900 text-white px-4 py-3 sticky top-0 z-10 shadow">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">RHLL AA Lineup Manager</h1>
            <p className="text-xs text-blue-200">Ages 8-10 • {roster.length} players</p>
          </div>
          {saveStatus && <span className="text-xs text-blue-200 flex items-center gap-1"><Save size={12}/>{saveStatus}</span>}
        </div>
      </header>

      {storageError && (
        <div className="bg-amber-100 border-b border-amber-300 text-amber-900 px-4 py-2 text-xs">
          <AlertCircle size={12} className="inline mr-1"/>
          Storage unavailable — your data won't persist between sessions. The app will still work for this session.
        </div>
      )}

      <nav className="bg-white border-b sticky top-[60px] z-10 flex">
        {[
          { id: 'roster', label: 'Roster', icon: Users },
          { id: 'lineup', label: 'Lineup', icon: ClipboardList },
          { id: 'pitching', label: 'Pitching', icon: Activity },
          { id: 'season', label: 'Season', icon: BarChart3 },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 py-2.5 text-sm font-medium flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === id ? 'border-blue-600 text-blue-700 bg-blue-50' : 'border-transparent text-slate-600'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </nav>

      <main className="p-4 pb-24 max-w-3xl mx-auto">
        {tab === 'roster' && <RosterTab roster={roster} setRoster={setRoster} />}
        {tab === 'lineup' && (
          <LineupTab
            roster={roster}
            setRoster={setRoster}
            strategy={strategy}
            setStrategy={setStrategy}
            innings={innings}
            setInnings={setInnings}
            currentGame={currentGame}
            setCurrentGame={setCurrentGame}
            pitchHistory={pitchHistory}
            gameHistory={gameHistory}
            setGameHistory={setGameHistory}
          />
        )}
        {tab === 'pitching' && (
          <PitchingTab
            roster={roster}
            pitchHistory={pitchHistory}
            setPitchHistory={setPitchHistory}
          />
        )}
        {tab === 'season' && (
          <SeasonTab
            roster={roster}
            gameHistory={gameHistory}
            setGameHistory={setGameHistory}
          />
        )}
      </main>
    </div>
  );
}

// ============ ROSTER TAB ============
function RosterTab({ roster, setRoster }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showImport, setShowImport] = useState(false);

  const addPlayer = (player) => {
    setRoster([...roster, { ...player, id: Date.now().toString() + Math.random() }]);
    setShowAdd(false);
  };

  const updatePlayer = (id, updates) => {
    setRoster(roster.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deletePlayer = (id) => {
    if (confirm('Remove this player?')) setRoster(roster.filter(p => p.id !== id));
  };

  const togglePresent = (id) => {
    const p = roster.find(x => x.id === id);
    updatePlayer(id, { present: !p.present });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          onClick={() => setShowAdd(true)}
          className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium flex items-center justify-center gap-1.5 active:bg-blue-700"
        >
          <Plus size={18} /> Add Player
        </button>
        <button
          onClick={() => setShowImport(true)}
          className="px-4 py-2.5 bg-white border border-slate-300 rounded-lg font-medium flex items-center gap-1.5"
        >
          <Upload size={16} /> Import
        </button>
      </div>

      {roster.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Users size={40} className="mx-auto mb-3 opacity-40" />
          <p>No players yet. Add your roster to get started.</p>
        </div>
      )}

      {roster.length > 0 && (
        <div className="bg-white rounded-lg p-3 text-sm border border-slate-200">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-slate-700">Game-day attendance</span>
            <span className="text-xs text-slate-500">{roster.filter(p => p.present !== false).length} of {roster.length} present</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setRoster(roster.map(p => ({ ...p, present: true })))}
              className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded"
            >Mark all present</button>
            <button
              onClick={() => setRoster(roster.map(p => ({ ...p, present: false })))}
              className="text-xs px-2 py-1 bg-slate-100 text-slate-700 rounded"
            >Clear all</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {roster.map(p => (
          <div key={p.id} className={`bg-white rounded-lg border p-3 ${p.present === false ? 'opacity-60 border-slate-200' : 'border-slate-300'}`}>
            <div className="flex items-center gap-2">
              <button
                onClick={() => togglePresent(p.id)}
                className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  p.present !== false ? 'bg-green-500 border-green-500' : 'border-slate-300'
                }`}
              >
                {p.present !== false && <CheckCircle2 size={16} className="text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold truncate">{p.name}</span>
                  <span className="text-xs text-slate-500">#{p.jersey}</span>
                  <span className="text-xs text-slate-500">age {p.age}</span>
                </div>
                <div className="text-xs text-slate-600 mt-0.5 truncate">
                  {p.canPitch && <span className="text-blue-700 mr-2">⚾ Pitcher</span>}
                  {p.preferred?.length > 0 && <span>Prefers: {p.preferred.join(', ')}</span>}
                </div>
              </div>
              <button onClick={() => setEditing(p)} className="text-blue-600 text-sm font-medium">Edit</button>
            </div>
          </div>
        ))}
      </div>

      {showAdd && <PlayerForm onSave={addPlayer} onCancel={() => setShowAdd(false)} />}
      {editing && (
        <PlayerForm
          player={editing}
          onSave={(updates) => { updatePlayer(editing.id, updates); setEditing(null); }}
          onCancel={() => setEditing(null)}
          onDelete={() => { deletePlayer(editing.id); setEditing(null); }}
        />
      )}
      {showImport && <ImportDialog roster={roster} setRoster={setRoster} onClose={() => setShowImport(false)} />}
    </div>
  );
}

function PlayerForm({ player, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(player?.name || '');
  const [jersey, setJersey] = useState(player?.jersey || '');
  const [age, setAge] = useState(player?.age || 9);
  const [canPitch, setCanPitch] = useState(player?.canPitch ?? false);
  const [canCatch, setCanCatch] = useState(player?.canCatch ?? false);
  const [preferred, setPreferred] = useState(player?.preferred || []);
  const [skills, setSkills] = useState(player?.skills || {});
  const [present] = useState(player?.present ?? true);

  const togglePref = (pos) => {
    setPreferred(preferred.includes(pos) ? preferred.filter(p => p !== pos) : [...preferred, pos]);
  };

  const setSkill = (pos, val) => setSkills({ ...skills, [pos]: val });

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), jersey, age: Number(age), canPitch, canCatch, preferred, skills, present });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-2">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
          <h2 className="font-semibold">{player ? 'Edit Player' : 'Add Player'}</h2>
          <button onClick={onCancel} className="text-slate-500 text-sm">Cancel</button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg" placeholder="Player name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Jersey #</label>
              <input value={jersey} onChange={e => setJersey(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Age</label>
              <select value={age} onChange={e => setAge(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value={8}>8</option>
                <option value={9}>9</option>
                <option value={10}>10</option>
              </select>
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={canPitch} onChange={e => setCanPitch(e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Can pitch</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={canCatch} onChange={e => setCanCatch(e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Can catch</span>
            </label>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">Preferred positions</label>
            <div className="flex flex-wrap gap-1.5">
              {POSITIONS.map(pos => (
                <button
                  key={pos}
                  onClick={() => togglePref(pos)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium ${
                    preferred.includes(pos) ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >{pos}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">Skill rating per position (1=weak, 5=strong)</label>
            <div className="space-y-1.5">
              {POSITIONS.map(pos => (
                <div key={pos} className="flex items-center gap-2">
                  <span className="text-xs font-medium w-8">{pos}</span>
                  {[1,2,3,4,5].map(n => (
                    <button
                      key={n}
                      onClick={() => setSkill(pos, n)}
                      className={`flex-1 py-1 text-xs rounded ${
                        (skills[pos] || 3) >= n ? 'bg-amber-400' : 'bg-slate-200'
                      }`}
                    >{n}</button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {player && onDelete && (
            <button onClick={onDelete} className="w-full py-2 text-red-600 text-sm flex items-center justify-center gap-1.5 border border-red-200 rounded-lg">
              <Trash2 size={14}/> Remove from roster
            </button>
          )}
        </div>
        <div className="sticky bottom-0 bg-white border-t p-3">
          <button onClick={handleSave} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium">Save</button>
        </div>
      </div>
    </div>
  );
}

function ImportDialog({ roster, setRoster, onClose }) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');

  const parseCSV = () => {
    setError('');
    try {
      const lines = text.trim().split('\n').filter(l => l.trim());
      if (lines.length < 2) { setError('Need a header row and at least one data row.'); return; }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      const findCol = (...names) => {
        for (const n of names) {
          const idx = headers.findIndex(h => h === n || h.includes(n));
          if (idx >= 0) return idx;
        }
        return -1;
      };
      const nameCol = findCol('name', 'player', 'first');
      const jerseyCol = findCol('number', 'jersey', '#', 'uniform');
      const avgCol = findCol('avg', 'ba');
      const fldCol = findCol('fpct', 'fielding');
      if (nameCol < 0) { setError('Could not find a "Name" column in the CSV.'); return; }

      const players = lines.slice(1).map(line => {
        const cells = line.split(',').map(c => c.trim().replace(/"/g, ''));
        const name = cells[nameCol];
        if (!name) return null;
        const jersey = jerseyCol >= 0 ? cells[jerseyCol] : '';
        const avg = avgCol >= 0 ? parseFloat(cells[avgCol]) : null;
        const fld = fldCol >= 0 ? parseFloat(cells[fldCol]) : null;
        let baseSkill = 3;
        if (avg !== null && !isNaN(avg)) {
          if (avg >= 0.5) baseSkill = 5;
          else if (avg >= 0.4) baseSkill = 4;
          else if (avg >= 0.25) baseSkill = 3;
          else if (avg >= 0.15) baseSkill = 2;
          else baseSkill = 1;
        }
        const skills = {};
        POSITIONS.forEach(p => skills[p] = baseSkill);
        return {
          id: Date.now().toString() + Math.random(),
          name, jersey, age: 9, canPitch: false, canCatch: false,
          preferred: [], skills, present: true,
          stats: { avg, fld },
        };
      }).filter(Boolean);
      setPreview(players);
    } catch (e) { setError('Could not parse CSV. Check the format.'); }
  };

  const doImport = () => {
    if (!preview) return;
    setRoster([...roster, ...preview]);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-2">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
          <h2 className="font-semibold">Import from GameChanger</h2>
          <button onClick={onClose} className="text-slate-500 text-sm">Close</button>
        </div>
        <div className="p-4 space-y-3">
          <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-900">
            <p className="font-semibold mb-1">How to export from GameChanger:</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Open your team in GameChanger</li>
              <li>Tap Stats → Season → Export CSV</li>
              <li>Open the CSV, copy all contents</li>
              <li>Paste below</li>
            </ol>
            <p className="mt-2 text-blue-800">The app reads Name, Jersey, AVG, and FPCT columns. You can fine-tune skill ratings per position after import.</p>
          </div>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={'Name,Number,AVG,OBP,FPCT\nSmith Jacob,12,0.412,0.500,0.950\n...'}
            className="w-full h-32 px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs"
          />
          <button onClick={parseCSV} className="w-full bg-slate-700 text-white py-2 rounded-lg text-sm">Preview Import</button>
          {error && <div className="text-red-600 text-sm flex items-start gap-1.5"><AlertCircle size={14} className="mt-0.5"/>{error}</div>}
          {preview && (
            <div>
              <div className="text-sm font-medium mb-1">Found {preview.length} players:</div>
              <div className="bg-slate-50 rounded p-2 max-h-40 overflow-y-auto text-xs space-y-1">
                {preview.map((p, i) => (
                  <div key={i} className="flex justify-between">
                    <span>#{p.jersey} {p.name}</span>
                    {p.stats?.avg !== null && p.stats?.avg !== undefined && <span className="text-slate-500">.{Math.round(p.stats.avg * 1000).toString().padStart(3,'0')}</span>}
                  </div>
                ))}
              </div>
              <button onClick={doImport} className="w-full mt-3 bg-blue-600 text-white py-2.5 rounded-lg font-medium">Add {preview.length} Players</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ LINEUP TAB ============
function LineupTab({ roster, setRoster, strategy, setStrategy, innings, setInnings, currentGame, setCurrentGame, pitchHistory, gameHistory, setGameHistory }) {
  const present = roster.filter(p => p.present !== false);

  const generate = () => {
    if (present.length < 8) {
      alert('Need at least 8 present players to field a team.');
      return;
    }
    const game = generateLineup(present, innings, strategy, pitchHistory, gameHistory);
    setCurrentGame({ ...game, date: todayStr(), strategy, innings, saved: false });
  };

  const extendOneInning = () => {
    if (!currentGame) return;
    const extended = extendLineup(currentGame, present, strategy, pitchHistory);
    setCurrentGame(extended);
  };

  const saveToHistory = () => {
    if (!currentGame) return;
    const snapshot = {
      id: Date.now().toString(),
      date: currentGame.date,
      innings: currentGame.innings,
      strategy: currentGame.strategy,
      battingOrder: [...currentGame.battingOrder],
      positionsByInning: currentGame.positionsByInning.map(inn => ({...inn})),
      playerNames: roster.reduce((acc, p) => { acc[p.id] = p.name; return acc; }, {}),
    };
    setGameHistory([...gameHistory, snapshot]);
    setCurrentGame({ ...currentGame, saved: true, savedId: snapshot.id });
  };

  const unsave = () => {
    if (!currentGame?.savedId) return;
    setGameHistory(gameHistory.filter(g => g.id !== currentGame.savedId));
    setCurrentGame({ ...currentGame, saved: false, savedId: null });
  };

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <h3 className="font-semibold mb-2 text-sm">Lineup Settings</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">Strategy</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'equity', label: 'Equity', desc: 'Equal IF/OF time' },
                { id: 'hybrid', label: 'Hybrid', desc: 'Skill early, equity late' },
                { id: 'competitive', label: 'Competitive', desc: 'Best skill match' },
              ].map(s => (
                <button
                  key={s.id}
                  onClick={() => setStrategy(s.id)}
                  className={`p-2 rounded-lg text-left text-xs border-2 ${
                    strategy === s.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="font-semibold">{s.label}</div>
                  <div className="text-slate-500 text-[10px] leading-tight mt-0.5">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-slate-600">Innings</label>
            <input type="number" value={innings} min={3} max={9} onChange={e => setInnings(Number(e.target.value))} className="w-16 px-2 py-1 border border-slate-300 rounded text-center" />
            <span className="text-xs text-slate-500">{present.length} players present</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Last inning is open scoring per RHLL rule. If the game stays tied, use the <span className="font-medium">+1 Inning</span> button below the lineup to add extra innings on the fly.
          </p>
        </div>
        <button onClick={generate} className="w-full mt-3 bg-blue-600 text-white py-2.5 rounded-lg font-medium flex items-center justify-center gap-1.5">
          <RotateCcw size={16}/> {gameHistory.length > 0 ? 'Generate Lineup (using season balance)' : 'Generate Lineup'}
        </button>
        {gameHistory.length > 0 && (
          <p className="text-[11px] text-slate-500 mt-2 leading-tight">
            {gameHistory.length} game{gameHistory.length !== 1 ? 's' : ''} in season history. Generator is balancing positions across recent games (last 3 weighted heavier).
          </p>
        )}
      </div>

      {currentGame && (
        <LineupDisplay
          game={currentGame}
          roster={roster}
          pitchHistory={pitchHistory}
          gameHistory={gameHistory}
          onExtend={extendOneInning}
          onSave={saveToHistory}
          onUnsave={unsave}
          strategy={strategy}
        />
      )}
      {!currentGame && (
        <div className="text-center py-12 text-slate-500 text-sm">
          Set your strategy and tap Generate Lineup.
        </div>
      )}
    </div>
  );
}

function LineupDisplay({ game, roster, pitchHistory, gameHistory, onExtend, onSave, onUnsave, strategy }) {
  const playerById = (id) => roster.find(p => p.id === id);
  const [view, setView] = useState('positions');
  const [showPrint, setShowPrint] = useState(false);
  const [shareStatus, setShareStatus] = useState('');

  const summary = roster.filter(p => p.present !== false).map(p => {
    let inf = 0, of = 0, bench = 0, pitchInn = 0, catchInn = 0;
    game.positionsByInning.forEach(inn => {
      const assign = inn[p.id];
      if (!assign || assign === 'BENCH') bench++;
      else if (assign === 'P') { pitchInn++; inf++; }
      else if (assign === 'C') { catchInn++; inf++; }
      else if (INFIELD.includes(assign)) inf++;
      else if (OUTFIELD.includes(assign)) of++;
    });
    return { id: p.id, name: p.name, inf, of, bench, pitchInn, catchInn };
  });

  const shareAsImage = async () => {
    setShareStatus('Capturing...');
    try {
      if (!window.html2canvas) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      const target = document.getElementById('lineup-share-target');
      if (!target) { setShareStatus(''); return; }
      const canvas = await window.html2canvas(target, { backgroundColor: '#ffffff', scale: 2 });
      canvas.toBlob(async (blob) => {
        const file = new File([blob], `lineup-${game.date}.png`, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: 'Lineup', text: `Lineup for ${game.date}` });
            setShareStatus('Shared!');
          } catch (e) {
            downloadBlob(blob, `lineup-${game.date}.png`);
            setShareStatus('Downloaded');
          }
        } else {
          downloadBlob(blob, `lineup-${game.date}.png`);
          setShareStatus('Downloaded');
        }
        setTimeout(() => setShareStatus(''), 2000);
      }, 'image/png');
    } catch (e) {
      setShareStatus('Share failed');
      setTimeout(() => setShareStatus(''), 2000);
    }
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="border-b flex">
        {[
          { id: 'positions', label: 'Field' },
          { id: 'batting', label: 'Batting' },
          { id: 'summary', label: 'Fairness' },
        ].map(v => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className={`flex-1 py-2 text-sm font-medium ${view === v.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}
          >{v.label}</button>
        ))}
      </div>

      {view === 'positions' && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-100">
              <tr>
                <th className="text-left p-2 sticky left-0 bg-slate-100">Player</th>
                {Array.from({length: game.innings}, (_, i) => (
                  <th key={i} className="p-2 text-center font-semibold w-12">{i+1}{i === game.innings - 1 && i >= 5 ? '+' : ''}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.battingOrder.map(id => {
                const p = playerById(id);
                if (!p) return null;
                return (
                  <tr key={id} className="border-t border-slate-100">
                    <td className="p-2 sticky left-0 bg-white font-medium whitespace-nowrap">{p.name}</td>
                    {game.positionsByInning.map((inn, i) => {
                      const pos = inn[id] || 'BENCH';
                      const isInf = INFIELD.includes(pos);
                      const isOf = OUTFIELD.includes(pos);
                      return (
                        <td key={i} className={`p-1.5 text-center font-semibold ${
                          pos === 'BENCH' ? 'text-slate-400 bg-slate-50' :
                          isInf ? 'text-orange-700 bg-orange-50' :
                          isOf ? 'text-green-700 bg-green-50' : ''
                        }`}>{pos === 'BENCH' ? '—' : pos}</td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {view === 'batting' && (
        <div className="p-3 space-y-1">
          {game.battingOrder.map((id, i) => {
            const p = playerById(id);
            if (!p) return null;
            return (
              <div key={id} className="flex items-center gap-3 py-1.5 border-b border-slate-100 last:border-0">
                <span className="w-6 text-center font-bold text-blue-700">{i+1}</span>
                <span className="font-medium flex-1">{p.name}</span>
                <span className="text-xs text-slate-500">#{p.jersey}</span>
              </div>
            );
          })}
        </div>
      )}

      {view === 'summary' && (
        <div className="p-3">
          <div className="text-xs text-slate-600 mb-2">Defensive innings per player. Goal: ≥3 defensive innings (RHLL rule).</div>
          <table className="w-full text-xs">
            <thead className="bg-slate-100">
              <tr>
                <th className="text-left p-2">Player</th>
                <th className="p-1.5 text-center">IF</th>
                <th className="p-1.5 text-center">OF</th>
                <th className="p-1.5 text-center">P</th>
                <th className="p-1.5 text-center">C</th>
                <th className="p-1.5 text-center">Bench</th>
              </tr>
            </thead>
            <tbody>
              {summary.map(s => {
                const def = s.inf + s.of;
                const flag = def < 3;
                return (
                  <tr key={s.id} className={`border-t border-slate-100 ${flag ? 'bg-red-50' : ''}`}>
                    <td className="p-2 font-medium">{s.name} {flag && <AlertCircle size={11} className="inline text-red-600"/>}</td>
                    <td className="p-1.5 text-center">{s.inf}</td>
                    <td className="p-1.5 text-center">{s.of}</td>
                    <td className="p-1.5 text-center">{s.pitchInn || '—'}</td>
                    <td className="p-1.5 text-center">{s.catchInn || '—'}</td>
                    <td className="p-1.5 text-center text-slate-500">{s.bench}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {/* Save banner */}
    <div className={`mt-3 rounded-lg border p-3 ${game.saved ? 'bg-green-50 border-green-300' : 'bg-blue-50 border-blue-300'}`}>
      {game.saved ? (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <CheckCircle2 size={18} className="text-green-600 flex-shrink-0"/>
            <div className="text-sm">
              <div className="font-semibold text-green-900">Saved to season history</div>
              <div className="text-xs text-green-700">This game now counts toward season balance.</div>
            </div>
          </div>
          <button onClick={onUnsave} className="text-xs px-3 py-1.5 bg-white border border-green-300 text-green-700 rounded-md font-medium flex-shrink-0">
            Undo
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Archive size={18} className="text-blue-600 flex-shrink-0"/>
            <div className="text-sm">
              <div className="font-semibold text-blue-900">Draft lineup</div>
              <div className="text-xs text-blue-700">After the game, save it so future games balance positions.</div>
            </div>
          </div>
          <button onClick={onSave} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-md font-medium flex-shrink-0">
            Save Game
          </button>
        </div>
      )}
    </div>

    {/* Action bar */}
    <div className="bg-white rounded-lg border border-slate-200 p-2 mt-3 grid grid-cols-3 gap-2">
      <button
        onClick={() => setShowPrint(true)}
        className="flex flex-col items-center justify-center gap-1 py-2 rounded bg-slate-50 active:bg-slate-100 text-slate-700"
      >
        <Printer size={18} />
        <span className="text-xs font-medium">Print</span>
      </button>
      <button
        onClick={shareAsImage}
        className="flex flex-col items-center justify-center gap-1 py-2 rounded bg-slate-50 active:bg-slate-100 text-slate-700"
      >
        <Share2 size={18} />
        <span className="text-xs font-medium">{shareStatus || 'Share Image'}</span>
      </button>
      <button
        onClick={onExtend}
        className="flex flex-col items-center justify-center gap-1 py-2 rounded bg-amber-50 active:bg-amber-100 text-amber-800"
      >
        <PlusSquare size={18} />
        <span className="text-xs font-medium">+1 Inning</span>
      </button>
    </div>

    <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '800px', backgroundColor: 'white' }}>
      <ShareableLineup id="lineup-share-target" game={game} roster={roster} summary={summary} pitchHistory={pitchHistory} strategy={strategy} />
    </div>

    {showPrint && <PrintView game={game} roster={roster} summary={summary} pitchHistory={pitchHistory} strategy={strategy} onClose={() => setShowPrint(false)} />}
    </>
  );
}

function ShareableLineup({ id, game, roster, summary, pitchHistory, strategy }) {
  const playerById = (pid) => roster.find(p => p.id === pid);
  const pitchers = roster.filter(p => p.canPitch && p.present !== false).map(p => {
    const avail = getPitchAvailability(p, pitchHistory);
    return { ...p, avail };
  });

  return (
    <div id={id} style={{ padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#0f172a', backgroundColor: 'white' }}>
      <div style={{ borderBottom: '3px solid #1d4ed8', paddingBottom: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: 0 }}>Game Lineup</h1>
            <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
              RHLL AA Baseball • {game.date} • {game.innings} innings • Strategy: {strategy}
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'right' }}>
            {game.battingOrder.length} players
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: '0 0 200px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '8px', letterSpacing: '0.05em' }}>Batting Order</h2>
          <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
            <tbody>
              {game.battingOrder.map((pid, i) => {
                const p = playerById(pid);
                if (!p) return null;
                return (
                  <tr key={pid} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 'bold', color: '#1d4ed8', width: '24px' }}>{i+1}</td>
                    <td style={{ padding: '4px 6px' }}>{p.name}</td>
                    <td style={{ padding: '4px 6px', fontSize: '10px', color: '#64748b', textAlign: 'right' }}>#{p.jersey}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '8px', letterSpacing: '0.05em' }}>Field Positions by Inning</h2>
          <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9' }}>
                <th style={{ padding: '6px', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>Player</th>
                {Array.from({length: game.innings}, (_, i) => (
                  <th key={i} style={{ padding: '6px', textAlign: 'center', borderBottom: '2px solid #cbd5e1', width: '38px' }}>
                    {i+1}{i === game.innings - 1 && i >= 5 ? '+' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.battingOrder.map(pid => {
                const p = playerById(pid);
                if (!p) return null;
                return (
                  <tr key={pid} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 500 }}>{p.name}</td>
                    {game.positionsByInning.map((inn, i) => {
                      const pos = inn[pid] || 'BENCH';
                      const isInf = INFIELD.includes(pos);
                      const isOf = OUTFIELD.includes(pos);
                      const bg = pos === 'BENCH' ? '#f8fafc' : isInf ? '#fff7ed' : isOf ? '#f0fdf4' : 'white';
                      const fg = pos === 'BENCH' ? '#94a3b8' : isInf ? '#9a3412' : isOf ? '#166534' : '#0f172a';
                      return (
                        <td key={i} style={{ padding: '4px', textAlign: 'center', backgroundColor: bg, color: fg, fontWeight: 600 }}>
                          {pos === 'BENCH' ? '—' : pos}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {pitchers.length > 0 && (
        <div style={{ marginTop: '16px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '10px' }}>
          <h2 style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '6px', letterSpacing: '0.05em' }}>Pitcher Availability Today</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '11px' }}>
            {pitchers.map(p => (
              <div key={p.id} style={{ display: 'flex', gap: '6px', alignItems: 'baseline' }}>
                <span style={{ fontWeight: 600 }}>{p.name}:</span>
                {p.avail.availableToday ? (
                  <span style={{ color: '#166534' }}>{p.avail.remaining} pitches available</span>
                ) : (
                  <span style={{ color: '#991b1b' }}>
                    {p.avail.catcherBlock ? 'caught 4+ inn' : !p.avail.restMet ? `rests until ${p.avail.blockedUntil}` : 'at daily max'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: '14px', fontSize: '9px', color: '#94a3b8', borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
        Last inning unlimited runs (RHLL rule). Tied games extend until broken. Min 3 def innings per player.
      </div>
    </div>
  );
}

function PrintView({ game, roster, summary, pitchHistory, strategy, onClose }) {
  const handlePrint = () => {
    const target = document.getElementById('print-content');
    if (!target) return;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) {
      alert('Print window blocked. Please allow popups for this site.');
      return;
    }
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Lineup - ${game.date}</title>
          <style>
            @page { size: letter portrait; margin: 0.5in; }
            body { margin: 0; font-family: system-ui, -apple-system, sans-serif; }
          </style>
        </head>
        <body>${target.innerHTML}</body>
      </html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 300);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-2">
      <div className="bg-white w-full max-w-4xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
          <h2 className="font-semibold">Print Preview</h2>
          <div className="flex gap-2">
            <button onClick={handlePrint} className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5">
              <Printer size={14}/> Print / Save PDF
            </button>
            <button onClick={onClose} className="text-slate-500 text-sm px-2">Close</button>
          </div>
        </div>
        <div className="p-3 bg-slate-100">
          <div id="print-content" style={{ backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <ShareableLineup id="print-inner" game={game} roster={roster} summary={summary} pitchHistory={pitchHistory} strategy={strategy} />
          </div>
        </div>
        <div className="p-3 text-xs text-slate-500 border-t">
          Tip: In the print dialog, choose "Save as PDF" as the destination to save a digital copy you can text or email to coaches.
        </div>
      </div>
    </div>
  );
}

// ============ LINEUP GENERATOR ============
function generateLineup(players, innings, strategy, pitchHistory, gameHistory = []) {
  const seasonStats = computePlayerSeasonStats(players, gameHistory);

  const sorted = [...players].sort((a, b) => avgSkill(b) - avgSkill(a));
  let battingOrder;
  if (strategy === 'competitive') {
    battingOrder = sorted.map(p => p.id);
  } else {
    const half = Math.ceil(sorted.length / 2);
    const top = sorted.slice(0, half);
    const bot = sorted.slice(half);
    battingOrder = [];
    for (let i = 0; i < half; i++) {
      if (top[i]) battingOrder.push(top[i].id);
      if (bot[i]) battingOrder.push(bot[i].id);
    }
  }

  const positionsByInning = [];
  const stats = {};
  players.forEach(p => stats[p.id] = { inf: 0, of: 0, bench: 0, lastBench: -2, pitched: false, caught: 0 });

  const eligiblePitchers = players.filter(p => p.canPitch && getPitchAvailability(p, pitchHistory).availableToday);
  const pitcherRotation = [...eligiblePitchers].sort((a, b) => {
    const aRecent = seasonStats[a.id]?.pitchedRecent || 0;
    const bRecent = seasonStats[b.id]?.pitchedRecent || 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    return (b.skills?.P || 3) - (a.skills?.P || 3);
  });

  for (let inning = 0; inning < innings; inning++) {
    const assignment = {};
    const usedPositions = new Set();
    const inningStrategy = strategy === 'hybrid'
      ? (inning < Math.ceil(innings / 2) ? 'competitive' : 'equity')
      : strategy;

    const pitcher = pitcherRotation[inning % Math.max(pitcherRotation.length, 1)];
    if (pitcher) {
      assignment[pitcher.id] = 'P';
      usedPositions.add('P');
      stats[pitcher.id].inf++;
      stats[pitcher.id].pitched = true;
    }

    const catcherCandidates = players.filter(p =>
      !assignment[p.id] && p.canCatch && stats[p.id].caught < 4
    ).sort((a, b) => {
      const aRecent = seasonStats[a.id]?.caughtRecent || 0;
      const bRecent = seasonStats[b.id]?.caughtRecent || 0;
      if (aRecent !== bRecent) return aRecent - bRecent;
      return (b.skills?.C || 3) - (a.skills?.C || 3);
    });
    const catcher = catcherCandidates[0] || players.find(p => !assignment[p.id]);
    if (catcher) {
      assignment[catcher.id] = 'C';
      usedPositions.add('C');
      stats[catcher.id].inf++;
      stats[catcher.id].caught++;
    }

    const fieldSlots = 10;
    const benchSlots = players.length - fieldSlots;
    const remainingPlayers = players.filter(p => !assignment[p.id]);
    const sitCandidates = [...remainingPlayers].sort((a, b) => {
      const aLast = stats[a.id].lastBench === inning - 1 ? 1 : 0;
      const bLast = stats[b.id].lastBench === inning - 1 ? 1 : 0;
      if (aLast !== bLast) return aLast - bLast;
      if (stats[a.id].bench !== stats[b.id].bench) return stats[a.id].bench - stats[b.id].bench;
      const aSeasonBench = seasonStats[a.id]?.benchRecent || 0;
      const bSeasonBench = seasonStats[b.id]?.benchRecent || 0;
      return aSeasonBench - bSeasonBench;
    });
    const benched = sitCandidates.slice(0, benchSlots);
    benched.forEach(p => {
      assignment[p.id] = 'BENCH';
      stats[p.id].bench++;
      stats[p.id].lastBench = inning;
    });

    const toFill = POSITIONS.filter(pos => !usedPositions.has(pos));
    const toAssign = players.filter(p => !assignment[p.id]);

    if (inningStrategy === 'competitive') {
      const positionPriority = ['1B', 'SS', '3B', '2B', 'LCF', 'RCF', 'LF', 'RF'];
      for (const pos of positionPriority) {
        if (!toFill.includes(pos)) continue;
        let best = null, bestScore = -1;
        for (const p of toAssign) {
          if (assignment[p.id]) continue;
          const skill = p.skills?.[pos] || 3;
          const prefBonus = (p.preferred || []).includes(pos) ? 0.5 : 0;
          const deficit = positionDeficit(p.id, pos, seasonStats);
          const score = skill + prefBonus + deficit * 0.4;
          if (score > bestScore) { bestScore = score; best = p; }
        }
        if (best) {
          assignment[best.id] = pos;
          if (INFIELD.includes(pos)) stats[best.id].inf++;
          else stats[best.id].of++;
        }
      }
    } else {
      const infPositions = toFill.filter(p => INFIELD.includes(p));
      const ofPositions = toFill.filter(p => OUTFIELD.includes(p));

      for (const pos of infPositions) {
        let best = null, bestScore = -Infinity;
        for (const p of toAssign) {
          if (assignment[p.id]) continue;
          const inGameInfNeed = -stats[p.id].inf;
          const seasonNeedAtPos = positionDeficit(p.id, pos, seasonStats);
          const seasonInfNeed = (seasonStats[p.id]?.ofRecent || 0) - (seasonStats[p.id]?.infRecent || 0);
          const skill = (p.skills?.[pos] || 3) * 0.3;
          const prefBonus = (p.preferred || []).includes(pos) ? 0.5 : 0;
          const score = inGameInfNeed * 2 + seasonNeedAtPos * 1.5 + seasonInfNeed * 0.5 + skill + prefBonus;
          if (score > bestScore) { bestScore = score; best = p; }
        }
        if (best) {
          assignment[best.id] = pos;
          stats[best.id].inf++;
        }
      }

      for (const pos of ofPositions) {
        let best = null, bestScore = -Infinity;
        for (const p of toAssign) {
          if (assignment[p.id]) continue;
          const seasonNeedAtPos = positionDeficit(p.id, pos, seasonStats);
          const skill = (p.skills?.[pos] || 3) * 0.3;
          const prefBonus = (p.preferred || []).includes(pos) ? 0.5 : 0;
          const score = seasonNeedAtPos * 1.5 + skill + prefBonus;
          if (score > bestScore) { bestScore = score; best = p; }
        }
        if (best) {
          assignment[best.id] = pos;
          stats[best.id].of++;
        }
      }
    }

    players.forEach(p => {
      if (!assignment[p.id]) {
        assignment[p.id] = 'BENCH';
        stats[p.id].bench++;
      }
    });

    positionsByInning.push(assignment);
  }

  return { battingOrder, positionsByInning, innings };
}

function computePlayerSeasonStats(players, gameHistory) {
  const RECENT_WEIGHT = 2.0;
  const OLDER_WEIGHT = 1.0;
  const RECENT_GAMES = 3;

  const sorted = [...gameHistory].sort((a, b) => b.date.localeCompare(a.date));

  const result = {};
  players.forEach(p => {
    result[p.id] = {
      gamesPlayed: 0,
      infRecent: 0, ofRecent: 0, benchRecent: 0,
      pitchedRecent: 0, caughtRecent: 0,
      byPosition: {},
    };
    POSITIONS.forEach(pos => result[p.id].byPosition[pos] = 0);
    result[p.id].byPosition.BENCH = 0;
  });

  sorted.forEach((game, gameIdx) => {
    const weight = gameIdx < RECENT_GAMES ? RECENT_WEIGHT : OLDER_WEIGHT;
    players.forEach(p => {
      let played = false;
      game.positionsByInning.forEach(inn => {
        const pos = inn[p.id];
        if (pos === undefined) return;
        played = true;
        result[p.id].byPosition[pos] = (result[p.id].byPosition[pos] || 0) + weight;
        if (pos === 'BENCH') result[p.id].benchRecent += weight;
        else if (pos === 'P') { result[p.id].pitchedRecent += weight; result[p.id].infRecent += weight; }
        else if (pos === 'C') { result[p.id].caughtRecent += weight; result[p.id].infRecent += weight; }
        else if (INFIELD.includes(pos)) result[p.id].infRecent += weight;
        else if (OUTFIELD.includes(pos)) result[p.id].ofRecent += weight;
      });
      if (played) result[p.id].gamesPlayed++;
    });
  });

  return result;
}

function positionDeficit(playerId, position, seasonStats) {
  const allValues = Object.values(seasonStats).map(s => s.byPosition[position] || 0);
  if (allValues.length === 0) return 0;
  const avg = allValues.reduce((a, b) => a + b, 0) / allValues.length;
  const playerVal = seasonStats[playerId]?.byPosition[position] || 0;
  return avg - playerVal;
}

function computeSeasonBalance(roster, gameHistory) {
  const result = {};
  roster.forEach(p => {
    result[p.id] = {
      name: p.name,
      jersey: p.jersey,
      gamesPlayed: 0,
      byPosition: {},
      inf: 0, of: 0, bench: 0, pitched: 0, caught: 0,
    };
    POSITIONS.forEach(pos => result[p.id].byPosition[pos] = 0);
    result[p.id].byPosition.BENCH = 0;
  });

  gameHistory.forEach(game => {
    roster.forEach(p => {
      let played = false;
      game.positionsByInning.forEach(inn => {
        const pos = inn[p.id];
        if (pos === undefined) return;
        played = true;
        result[p.id].byPosition[pos] = (result[p.id].byPosition[pos] || 0) + 1;
        if (pos === 'BENCH') result[p.id].bench++;
        else if (pos === 'P') { result[p.id].pitched++; result[p.id].inf++; }
        else if (pos === 'C') { result[p.id].caught++; result[p.id].inf++; }
        else if (INFIELD.includes(pos)) result[p.id].inf++;
        else if (OUTFIELD.includes(pos)) result[p.id].of++;
      });
      if (played) result[p.id].gamesPlayed++;
    });
  });

  return result;
}

function avgSkill(p) {
  const vals = Object.values(p.skills || {});
  if (vals.length === 0) return 3;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function extendLineup(game, players, strategy, pitchHistory) {
  const newInningIdx = game.innings;

  const stats = {};
  players.forEach(p => stats[p.id] = { inf: 0, of: 0, bench: 0, lastBench: -2, caught: 0, pitchedInnings: [] });

  game.positionsByInning.forEach((inn, idx) => {
    players.forEach(p => {
      const assign = inn[p.id];
      if (!assign || assign === 'BENCH') {
        stats[p.id].bench++;
        stats[p.id].lastBench = idx;
      } else if (assign === 'P') {
        stats[p.id].inf++;
        stats[p.id].pitchedInnings.push(idx);
      } else if (assign === 'C') {
        stats[p.id].inf++;
        stats[p.id].caught++;
      } else if (INFIELD.includes(assign)) {
        stats[p.id].inf++;
      } else if (OUTFIELD.includes(assign)) {
        stats[p.id].of++;
      }
    });
  });

  const inningStrategy = strategy === 'hybrid' ? 'equity' : strategy;

  const assignment = {};
  const usedPositions = new Set();

  const lastInningPitcher = players.find(p =>
    game.positionsByInning[game.innings - 1]?.[p.id] === 'P'
  );

  const pitchersWhoWereRemoved = new Set();
  players.forEach(p => {
    const pitched = stats[p.id].pitchedInnings;
    if (pitched.length === 0) return;
    const lastPitchedInning = Math.max(...pitched);
    for (let i = lastPitchedInning + 1; i < game.innings; i++) {
      const pos = game.positionsByInning[i]?.[p.id];
      if (pos && pos !== 'P' && pos !== 'BENCH') {
        pitchersWhoWereRemoved.add(p.id);
        break;
      }
    }
  });

  let nextPitcher = null;
  if (lastInningPitcher && !pitchersWhoWereRemoved.has(lastInningPitcher.id)) {
    const avail = getPitchAvailability(lastInningPitcher, pitchHistory);
    if (avail.availableToday) nextPitcher = lastInningPitcher;
  }
  if (!nextPitcher) {
    const eligible = players.filter(p =>
      p.canPitch &&
      !pitchersWhoWereRemoved.has(p.id) &&
      getPitchAvailability(p, pitchHistory).availableToday
    ).sort((a, b) => (b.skills?.P || 3) - (a.skills?.P || 3));
    nextPitcher = eligible[0];
  }
  if (nextPitcher) {
    assignment[nextPitcher.id] = 'P';
    usedPositions.add('P');
    stats[nextPitcher.id].inf++;
  }

  const catcherCandidates = players.filter(p =>
    !assignment[p.id] && p.canCatch && stats[p.id].caught < 4
  ).sort((a, b) => (b.skills?.C || 3) - (a.skills?.C || 3));
  const catcher = catcherCandidates[0] || players.find(p => !assignment[p.id]);
  if (catcher) {
    assignment[catcher.id] = 'C';
    usedPositions.add('C');
    stats[catcher.id].inf++;
    stats[catcher.id].caught++;
  }

  const fieldSlots = 10;
  const benchSlots = players.length - fieldSlots;
  const remainingPlayers = players.filter(p => !assignment[p.id]);
  const sitCandidates = [...remainingPlayers].sort((a, b) => {
    const aLast = stats[a.id].lastBench === newInningIdx - 1 ? 1 : 0;
    const bLast = stats[b.id].lastBench === newInningIdx - 1 ? 1 : 0;
    if (aLast !== bLast) return aLast - bLast;
    return stats[a.id].bench - stats[b.id].bench;
  });
  const benched = sitCandidates.slice(0, benchSlots);
  benched.forEach(p => {
    assignment[p.id] = 'BENCH';
    stats[p.id].bench++;
  });

  const toFill = POSITIONS.filter(pos => !usedPositions.has(pos));
  const toAssign = players.filter(p => !assignment[p.id]);

  if (inningStrategy === 'competitive') {
    const positionPriority = ['1B', 'SS', '3B', '2B', 'LCF', 'RCF', 'LF', 'RF'];
    for (const pos of positionPriority) {
      if (!toFill.includes(pos)) continue;
      let best = null, bestScore = -1;
      for (const p of toAssign) {
        if (assignment[p.id]) continue;
        const skill = p.skills?.[pos] || 3;
        const prefBonus = (p.preferred || []).includes(pos) ? 0.5 : 0;
        const score = skill + prefBonus;
        if (score > bestScore) { bestScore = score; best = p; }
      }
      if (best) {
        assignment[best.id] = pos;
        if (INFIELD.includes(pos)) stats[best.id].inf++;
        else stats[best.id].of++;
      }
    }
  } else {
    const needsInf = [...toAssign].sort((a, b) => stats[a.id].inf - stats[b.id].inf);
    const infPositions = toFill.filter(p => INFIELD.includes(p));
    const ofPositions = toFill.filter(p => OUTFIELD.includes(p));
    infPositions.forEach((pos) => {
      const cand = needsInf.find(p => !assignment[p.id]);
      if (cand) {
        assignment[cand.id] = pos;
        stats[cand.id].inf++;
      }
    });
    const remaining = toAssign.filter(p => !assignment[p.id]);
    ofPositions.forEach((pos, i) => {
      if (remaining[i]) {
        assignment[remaining[i].id] = pos;
        stats[remaining[i].id].of++;
      }
    });
  }

  players.forEach(p => {
    if (!assignment[p.id]) {
      assignment[p.id] = 'BENCH';
      stats[p.id].bench++;
    }
  });

  return {
    ...game,
    positionsByInning: [...game.positionsByInning, assignment],
    innings: game.innings + 1,
  };
}

// ============ PITCHING ============
function getPitchAvailability(player, history) {
  const today = todayStr();
  const playerHist = history.filter(h => h.playerId === player.id).sort((a, b) => b.date.localeCompare(a.date));

  const todayPitches = playerHist.filter(h => h.date === today).reduce((s, h) => s + h.pitches, 0);
  const todayCatching = playerHist.filter(h => h.date === today).reduce((s, h) => s + (h.inningsCaught || 0), 0);
  const max = getMaxPitches(player.age);
  const remaining = max - todayPitches;

  const priorOutings = playerHist.filter(h => h.date !== today && h.pitches > 0);
  let blockedUntil = null;
  let restRequired = 0;
  if (priorOutings.length > 0) {
    const last = priorOutings[0];
    restRequired = getRestRequired(last.pitches);
    const lastDate = new Date(last.date);
    lastDate.setDate(lastDate.getDate() + restRequired);
    blockedUntil = lastDate.toISOString().split('T')[0];
  }

  const restMet = !blockedUntil || daysBetween(blockedUntil, today) >= 0;
  const catcherBlock = todayCatching >= 4;

  const availableToday = player.canPitch && restMet && remaining > 0 && !catcherBlock;

  return { availableToday, remaining, max, todayPitches, todayCatching, blockedUntil, restRequired, catcherBlock, restMet };
}

function PitchingTab({ roster, pitchHistory, setPitchHistory }) {
  const [showLog, setShowLog] = useState(false);
  const pitchers = roster.filter(p => p.canPitch);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-semibold text-sm">Pitcher Availability • Today</h3>
          <button onClick={() => setShowLog(true)} className="text-blue-600 text-sm font-medium flex items-center gap-1">
            <Plus size={14}/> Log pitches
          </button>
        </div>
        {pitchers.length === 0 && (
          <p className="text-sm text-slate-500 py-4 text-center">Mark players as "Can pitch" in the roster to track availability.</p>
        )}
        <div className="space-y-2">
          {pitchers.map(p => {
            const avail = getPitchAvailability(p, pitchHistory);
            return (
              <div key={p.id} className={`rounded-lg border p-2.5 ${avail.availableToday ? 'border-green-300 bg-green-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold flex items-center gap-2">
                      {p.name}
                      <span className="text-xs text-slate-500">age {p.age}</span>
                      {avail.availableToday ? (
                        <CheckCircle2 size={14} className="text-green-600"/>
                      ) : (
                        <AlertCircle size={14} className="text-red-600"/>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {avail.availableToday && <span>Can throw {avail.remaining} more today (max {avail.max})</span>}
                      {!avail.availableToday && avail.catcherBlock && <span className="text-red-700">Caught 4+ innings today — cannot pitch</span>}
                      {!avail.availableToday && !avail.restMet && <span className="text-red-700">Resting until {avail.blockedUntil} ({avail.restRequired}-day rest)</span>}
                      {!avail.availableToday && avail.remaining <= 0 && avail.todayPitches > 0 && <span className="text-red-700">Hit daily max ({avail.todayPitches}/{avail.max})</span>}
                    </div>
                  </div>
                  {avail.todayPitches > 0 && (
                    <div className="text-right">
                      <div className="text-xl font-bold text-blue-700">{avail.todayPitches}</div>
                      <div className="text-[10px] text-slate-500 uppercase">today</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PitchHistoryView history={pitchHistory} roster={roster} setPitchHistory={setPitchHistory} />

      {showLog && <PitchLogDialog roster={roster} pitchHistory={pitchHistory} setPitchHistory={setPitchHistory} onClose={() => setShowLog(false)} />}
    </div>
  );
}

function PitchHistoryView({ history, roster, setPitchHistory }) {
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const playerById = (id) => roster.find(p => p.id === id);

  if (sorted.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-4 text-center text-sm text-slate-500">
        No pitching history yet.
      </div>
    );
  }

  const removeEntry = (idx) => {
    if (confirm('Delete this entry?')) {
      const idxInOrig = history.findIndex(h => h === sorted[idx]);
      setPitchHistory(history.filter((_, i) => i !== idxInOrig));
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200">
      <h3 className="font-semibold text-sm p-3 border-b">Recent Outings</h3>
      <div className="divide-y divide-slate-100">
        {sorted.slice(0, 15).map((h, i) => {
          const p = playerById(h.playerId);
          const rest = getRestRequired(h.pitches);
          return (
            <div key={i} className="p-3 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-medium text-sm">{p?.name || 'Unknown'}</div>
                <div className="text-xs text-slate-500">{h.date} • {rest} day{rest !== 1 ? 's' : ''} rest required</div>
              </div>
              <div className="text-right">
                {h.pitches > 0 && <div className="font-bold text-blue-700">{h.pitches} <span className="text-xs font-normal text-slate-500">pitches</span></div>}
                {h.inningsCaught > 0 && <div className="text-xs text-slate-600">{h.inningsCaught} inn caught</div>}
              </div>
              <button onClick={() => removeEntry(i)} className="text-slate-400">
                <Trash2 size={14}/>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PitchLogDialog({ roster, pitchHistory, setPitchHistory, onClose }) {
  const [playerId, setPlayerId] = useState('');
  const [date, setDate] = useState(todayStr());
  const [pitches, setPitches] = useState('');
  const [inningsCaught, setInningsCaught] = useState('');

  const save = () => {
    if (!playerId) { alert('Choose a player.'); return; }
    const entry = {
      playerId,
      date,
      pitches: Number(pitches) || 0,
      inningsCaught: Number(inningsCaught) || 0,
    };
    if (entry.pitches === 0 && entry.inningsCaught === 0) {
      alert('Enter pitches thrown or innings caught.');
      return;
    }
    setPitchHistory([...pitchHistory, entry]);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-2">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl">
        <div className="border-b px-4 py-3 flex justify-between items-center">
          <h2 className="font-semibold">Log Pitches / Innings Caught</h2>
          <button onClick={onClose} className="text-slate-500 text-sm">Cancel</button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Player</label>
            <select value={playerId} onChange={e => setPlayerId(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="">— Choose —</option>
              {roster.map(p => (
                <option key={p.id} value={p.id}>{p.name} #{p.jersey}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Pitches thrown</label>
              <input type="number" value={pitches} onChange={e => setPitches(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg" placeholder="0" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Innings caught</label>
              <input type="number" value={inningsCaught} onChange={e => setInningsCaught(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg" placeholder="0" />
            </div>
          </div>
          <div className="text-xs text-slate-500 bg-slate-50 rounded p-2">
            <div>RHLL/Little League rest rules:</div>
            <div>1-20 → 0 days • 21-35 → 1 day • 36-50 → 2 days • 51-65 → 3 days • 66+ → 4 days</div>
            <div className="mt-1">Caught 4+ innings → cannot pitch same day. Age 8 max: 50 pitches. Age 9-10 max: 75.</div>
          </div>
          <button onClick={save} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium">Save</button>
        </div>
      </div>
    </div>
  );
}

// ============ SEASON TAB ============
function SeasonTab({ roster, gameHistory, setGameHistory }) {
  const [view, setView] = useState('balance');

  if (gameHistory.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500">
        <BarChart3 size={40} className="mx-auto mb-3 opacity-40" />
        <p className="text-sm">No games saved yet.</p>
        <p className="text-xs mt-2 max-w-xs mx-auto text-slate-400">
          After each game, tap "Save Game" on the Lineup tab. Saved games are used to balance positions across the season.
        </p>
      </div>
    );
  }

  const balance = computeSeasonBalance(roster, gameHistory);
  const positionAverages = {};
  POSITIONS.forEach(pos => {
    const vals = roster.map(p => balance[p.id]?.byPosition[pos] || 0);
    const total = vals.reduce((a, b) => a + b, 0);
    positionAverages[pos] = roster.length > 0 ? total / roster.length : 0;
  });

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="border-b flex">
          <button
            onClick={() => setView('balance')}
            className={`flex-1 py-2 text-sm font-medium ${view === 'balance' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}
          >Position Balance</button>
          <button
            onClick={() => setView('games')}
            className={`flex-1 py-2 text-sm font-medium ${view === 'games' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}
          >Saved Games ({gameHistory.length})</button>
        </div>

        {view === 'balance' && (
          <div className="overflow-x-auto">
            <div className="p-3 text-xs text-slate-600">
              Innings each player has spent at each position across {gameHistory.length} saved game{gameHistory.length !== 1 ? 's' : ''}.
              <span className="text-amber-700"> Yellow</span> = below team average.
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="text-left p-2 sticky left-0 bg-slate-100">Player</th>
                  <th className="p-1.5 text-center">G</th>
                  {POSITIONS.map(pos => (
                    <th key={pos} className="p-1.5 text-center w-10">{pos}</th>
                  ))}
                  <th className="p-1.5 text-center bg-slate-200">B</th>
                </tr>
              </thead>
              <tbody>
                {roster.map(p => {
                  const b = balance[p.id];
                  if (!b) return null;
                  return (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="p-2 sticky left-0 bg-white font-medium whitespace-nowrap">{p.name}</td>
                      <td className="p-1.5 text-center text-slate-500">{b.gamesPlayed}</td>
                      {POSITIONS.map(pos => {
                        const val = b.byPosition[pos] || 0;
                        const avg = positionAverages[pos];
                        const below = avg > 0 && val < avg * 0.5;
                        return (
                          <td
                            key={pos}
                            className={`p-1.5 text-center ${below ? 'bg-amber-100 text-amber-900 font-semibold' : val === 0 ? 'text-slate-400' : ''}`}
                          >{val || '—'}</td>
                        );
                      })}
                      <td className="p-1.5 text-center bg-slate-50 text-slate-600">{b.bench}</td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-slate-300 bg-slate-50 text-slate-600">
                  <td className="p-2 font-semibold sticky left-0 bg-slate-50">Team avg</td>
                  <td className="p-1.5 text-center">—</td>
                  {POSITIONS.map(pos => (
                    <td key={pos} className="p-1.5 text-center text-[10px]">{positionAverages[pos].toFixed(1)}</td>
                  ))}
                  <td className="p-1.5"></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {view === 'games' && (
          <div className="divide-y divide-slate-100">
            {[...gameHistory].sort((a, b) => b.date.localeCompare(a.date)).map(game => (
              <SavedGameRow key={game.id} game={game} roster={roster} onDelete={() => {
                if (confirm(`Delete saved game from ${game.date}?`)) {
                  setGameHistory(gameHistory.filter(g => g.id !== game.id));
                }
              }}/>
            ))}
          </div>
        )}
      </div>

      {view === 'balance' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900">
          <div className="font-semibold mb-1">How season balance works</div>
          <ul className="list-disc list-inside space-y-0.5 text-blue-800">
            <li>Last 3 games count 2× toward balance — recent imbalances correct fastest.</li>
            <li>Equity strategy gives heavy weight to season balance. Competitive uses it as a tiebreaker.</li>
            <li>Yellow cells highlight players below half the team average for that position.</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function SavedGameRow({ game, roster, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const playerById = (id) => roster.find(p => p.id === id);
  const numPlayers = game.battingOrder.length;

  return (
    <div className="p-3">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setExpanded(!expanded)} className="flex-1 text-left">
          <div className="font-medium text-sm">{game.date}</div>
          <div className="text-xs text-slate-500">
            {game.innings} innings • {numPlayers} players • {game.strategy} strategy
          </div>
        </button>
        <button onClick={onDelete} className="text-slate-400 p-2">
          <Trash2 size={14}/>
        </button>
      </div>
      {expanded && (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-1.5">Player</th>
                {Array.from({length: game.innings}, (_, i) => (
                  <th key={i} className="p-1 text-center w-9">{i+1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.battingOrder.map(pid => {
                const p = playerById(pid);
                const name = p?.name || game.playerNames?.[pid] || '???';
                return (
                  <tr key={pid} className="border-t border-slate-100">
                    <td className="p-1.5 font-medium whitespace-nowrap">{name}</td>
                    {game.positionsByInning.map((inn, i) => {
                      const pos = inn[pid] || 'BENCH';
                      const isInf = INFIELD.includes(pos);
                      const isOf = OUTFIELD.includes(pos);
                      return (
                        <td key={i} className={`p-1 text-center font-medium ${
                          pos === 'BENCH' ? 'text-slate-400 bg-slate-50' :
                          isInf ? 'text-orange-700 bg-orange-50' :
                          isOf ? 'text-green-700 bg-green-50' : ''
                        }`}>{pos === 'BENCH' ? '—' : pos}</td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
