// ClipsScreen — Netflix-style main feed

const DEMO_CLIPS = [
  { id:'1', url:'https://youtu.be/abc1', platform:'youtube', title:'How to build deep focus in 30 days — the science-backed approach', thumbnail_url:null, lesson:'Block all distractions for the first 2 hours. Your morning focus window is your highest-leverage time.', next_action:'Try 90-min focus block at 7am.', ai_summary:null, tags:['focus','productivity'], created_at:'2026-04-28T09:00:00Z', updated_at:'2026-04-28T09:00:00Z' },
  { id:'2', url:'https://instagram.com/reel/xyz1', platform:'instagram', title:'Morning routine reel that changed my perspective on habit stacking', thumbnail_url:null, lesson:'Stack habits onto existing anchors — never start from scratch.', next_action:'Attach reading to coffee ritual.', ai_summary:null, tags:['morning','habits'], created_at:'2026-04-27T14:30:00Z', updated_at:'2026-04-27T14:30:00Z' },
  { id:'3', url:'https://youtu.be/abc2', platform:'youtube', title:'The fastest way to learn anything new — spaced repetition explained', thumbnail_url:null, lesson:'Review material at increasing intervals: 1 day, 3 days, 1 week, 1 month.', next_action:'Set up Anki deck.', ai_summary:null, tags:['learning','productivity'], created_at:'2026-04-25T11:00:00Z', updated_at:'2026-04-25T11:00:00Z' },
  { id:'4', url:'https://facebook.com/watch?v=1', platform:'facebook', title:'Side project monetisation strategies for indie developers', thumbnail_url:null, lesson:'Charge early. Free users rarely convert — they give feedback, not revenue.', next_action:'Add pricing page before launch.', ai_summary:null, tags:['business','indie'], created_at:'2026-04-22T08:00:00Z', updated_at:'2026-04-22T08:00:00Z' },
  { id:'5', url:'https://youtu.be/abc3', platform:'youtube', title:'How top engineers write code that never breaks', thumbnail_url:null, lesson:'Write tests first. Not for coverage — for confidence at 2am deploy.', next_action:'Write integration tests for clips API.', ai_summary:null, tags:['engineering'], created_at:'2026-04-20T16:00:00Z', updated_at:'2026-04-20T16:00:00Z' },
  { id:'6', url:'https://instagram.com/reel/xyz2', platform:'instagram', title:'Minimalist workspace setup for deep work sessions', thumbnail_url:null, lesson:'One screen. No phone on desk. Noise-cancelling on.', next_action:'Move phone charger out of office.', ai_summary:null, tags:['focus','workspace'], created_at:'2026-04-18T10:00:00Z', updated_at:'2026-04-18T10:00:00Z' },
  { id:'7', url:'https://youtu.be/abc4', platform:'youtube', title:'The psychology of procrastination and how to beat it permanently', thumbnail_url:null, lesson:'Procrastination is an emotional regulation problem, not a time management one.', next_action:'Identify my top emotional trigger for avoiding work.', ai_summary:null, tags:['productivity','habits'], created_at:'2026-04-15T09:00:00Z', updated_at:'2026-04-15T09:00:00Z' },
  { id:'8', url:'https://instagram.com/reel/xyz3', platform:'instagram', title:'Cold outreach template that gets 40% reply rate', thumbnail_url:null, lesson:'Lead with a specific compliment, then ask one question. No pitching.', next_action:'Rewrite my outreach template tonight.', ai_summary:null, tags:['business','indie'], created_at:'2026-04-12T11:00:00Z', updated_at:'2026-04-12T11:00:00Z' },
];

const ALL_TAGS = ['focus','productivity','morning','habits','learning','business','indie','engineering','workspace'];

function ClipsScreen({ onSelectClip, onLogout }) {
  const [clips, setClips] = React.useState(DEMO_CLIPS);
  const [q, setQ] = React.useState('');
  const [platform, setPlatform] = React.useState('');
  const [selectedTag, setSelectedTag] = React.useState('');
  const [showImport, setShowImport] = React.useState(false);

  const filtered = clips.filter(c => {
    if (platform && c.platform !== platform) return false;
    if (selectedTag && !c.tags.includes(selectedTag)) return false;
    if (q && !(c.title||'').toLowerCase().includes(q.toLowerCase()) && !(c.lesson||'').toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  function handleNewClips(saved) {
    setClips(prev => [...saved, ...prev]);
    setTimeout(() => setShowImport(false), 1600);
  }

  return (
    <div style={{ minHeight:'100vh', background: T.bg, color: T.fg, fontFamily:"system-ui,'Helvetica Neue',sans-serif" }}>
      <AppHeader onLogout={onLogout} onImport={() => setShowImport(v => !v)} showImport={showImport} />

      {/* Hero banner */}
      <div style={{
        marginTop:-60,
        background:'linear-gradient(to bottom, rgba(134,59,255,0.15) 0%, rgba(229,9,20,0.08) 50%, transparent 100%)',
        padding:'80px 48px 32px',
        borderBottom:`1px solid ${T.border}`,
      }}>
        <div style={{ fontSize:11, color: T.green, fontWeight:800, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 }}>Your library</div>
        <div style={{ fontSize:28, fontWeight:900, color:'#fff', letterSpacing:'-0.5px', marginBottom:4 }}>
          <span style={{ color:'rgba(229,9,20,0.4)' }}>Forget</span>MeNotReels
        </div>
        <div style={{ fontSize:14, color:'#777' }}>{clips.length} clips saved · never lose a useful video again</div>
      </div>

      {/* Bulk import panel */}
      {showImport && (
        <div style={{ padding:'16px 48px', background:'rgba(0,0,0,0.6)', borderBottom:`1px solid ${T.border}`, backdropFilter:'blur(8px)' }}>
          <div style={{ fontSize:11, color:'#666', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:10 }}>Bulk import</div>
          <BulkImportPanel onSave={handleNewClips} />
        </div>
      )}

      <FilterBar tags={ALL_TAGS} platform={platform} onPlatform={setPlatform} selectedTag={selectedTag} onTag={setSelectedTag} q={q} onQ={setQ} />

      {/* Grid */}
      <main style={{ padding:'24px 48px 48px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'80px 0', color:'#555' }}>
            <div style={{ fontSize:48, marginBottom:12 }}>?</div>
            <div style={{ fontSize:14 }}>No clips match your filters.</div>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(170px, 1fr))', gap:8 }}>
            {filtered.map(clip => (
              <ClipCard key={clip.id} clip={clip} onClick={onSelectClip} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

Object.assign(window, { ClipsScreen, DEMO_CLIPS });
