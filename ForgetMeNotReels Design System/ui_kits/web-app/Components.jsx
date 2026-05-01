// ForgetMeNotReels — Netflix-style shared components

const T = {
  bg:        '#141414',
  bgDeep:    '#000000',
  surface:   '#181818',
  surface2:  '#222222',
  surface3:  '#2f2f2f',
  fg:        '#e5e5e5',
  fgMuted:   '#aaaaaa',
  fgFaint:   '#666666',
  border:    '#2a2a2a',
  accent:    '#e50914',   // Netflix red
  accentHov: '#c4070f',
  purple:    '#863bff',
  purpleAcc: '#aa3bff',
  green:     '#46d369',
  platforms: { youtube:'#e50914', instagram:'#c13584', facebook:'#1877f2', other:'#333' },
};

// ── PlatformBadge ───────────────────────────────────────────
function PlatformBadge({ platform }) {
  const labels = { youtube:'YouTube', instagram:'Instagram', facebook:'Facebook', other:'Other' };
  return (
    <span style={{
      padding:'2px 8px', borderRadius:3, fontSize:10, fontWeight:800,
      textTransform:'uppercase', letterSpacing:'0.06em',
      background: T.platforms[platform] || T.platforms.other,
      color:'#fff',
    }}>{labels[platform] || 'Other'}</span>
  );
}

// ── TagBadge ────────────────────────────────────────────────
function TagBadge({ name, removable, onRemove }) {
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:4,
      padding:'3px 10px', borderRadius:2,
      background:'rgba(255,255,255,0.1)', color: T.fg, fontSize:12, fontWeight:500,
    }}>
      {name}
      {removable && (
        <button onClick={() => onRemove && onRemove(name)} style={{
          background:'none', border:'none', color:'rgba(255,255,255,0.4)',
          cursor:'pointer', padding:0, lineHeight:1, fontSize:14,
        }}>×</button>
      )}
    </span>
  );
}

// ── AppHeader ────────────────────────────────────────────────
function AppHeader({ onLogout, onImport, showImport }) {
  return (
    <header style={{
      display:'flex', justifyContent:'space-between', alignItems:'center',
      padding:'16px 48px',
      background:'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
      position:'sticky', top:0, zIndex:20,
    }}>
      {/* Logo wordmark */}
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <svg width="26" height="26" viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#863bff"/>
          <path d="M18.5 18C18.5 14.96 21.134 12.5 24.5 12.5C27.866 12.5 30.5 14.96 30.5 18C30.5 20.5 28.9 22.6 26.5 23.5C25.3 24 24.5 25.1 24.5 26.4V28"
                stroke="white" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
          <circle cx="24.5" cy="34" r="1.8" fill="white"/>
        </svg>
        <span style={{ fontSize:20, fontWeight:900, color: T.accent, letterSpacing:'-0.5px' }}>
          <span style={{ color:'rgba(229,9,20,0.35)' }}>Forget</span>MeNotReels
        </span>
      </div>
      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
        <button onClick={onImport} style={{
          background: showImport ? T.accent : 'rgba(255,255,255,0.15)',
          border:'none', color:'#fff', borderRadius:3, padding:'8px 18px',
          cursor:'pointer', fontSize:13, fontWeight:700, fontFamily:'inherit',
          transition:'background 0.15s',
        }}>▶ Add clips</button>
        <button onClick={onLogout} style={{
          background:'none', border:'1px solid rgba(255,255,255,0.2)', color: T.fgMuted,
          borderRadius:3, padding:'7px 16px', cursor:'pointer', fontSize:13, fontFamily:'inherit',
        }}>Sign out</button>
      </div>
    </header>
  );
}

// ── FilterBar ────────────────────────────────────────────────
function FilterBar({ tags, platform, onPlatform, selectedTag, onTag, q, onQ }) {
  return (
    <div style={{
      display:'flex', flexWrap:'wrap', gap:8, alignItems:'center',
      padding:'10px 48px 14px', background:'rgba(20,20,20,0.95)',
      borderBottom:`1px solid ${T.border}`,
    }}>
      <input type="search" value={q} onChange={e => onQ(e.target.value)}
        placeholder="Search clips…"
        style={{
          background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)',
          color: T.fg, borderRadius:3, padding:'7px 12px', fontSize:13,
          fontFamily:'inherit', flex:'1', minWidth:180, outline:'none',
        }}
      />
      <select value={platform} onChange={e => onPlatform(e.target.value)} style={{
        background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)',
        color: T.fg, borderRadius:3, padding:'7px 12px', fontSize:13,
        fontFamily:'inherit', cursor:'pointer',
      }}>
        <option value="">All platforms</option>
        <option value="youtube">YouTube</option>
        <option value="instagram">Instagram</option>
        <option value="facebook">Facebook</option>
        <option value="other">Other</option>
      </select>
      <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
        {tags.map(tag => (
          <button key={tag} onClick={() => onTag(selectedTag === tag ? '' : tag)} style={{
            background: selectedTag === tag ? T.accent : 'rgba(255,255,255,0.1)',
            border:'none',
            color: selectedTag === tag ? '#fff' : T.fg,
            borderRadius:2, padding:'5px 13px', fontSize:12, fontWeight: selectedTag === tag ? 700 : 500,
            cursor:'pointer', fontFamily:'inherit', transition:'background 0.12s',
          }}>{tag}</button>
        ))}
      </div>
    </div>
  );
}

// ── Clip Card — Netflix poster style ────────────────────────
function ClipCard({ clip, onClick }) {
  const [hovered, setHovered] = React.useState(false);

  // Platform gradient backgrounds
  const gradients = {
    youtube:   'linear-gradient(160deg,#1a0202 0%,#4a0606 60%,#800000 100%)',
    instagram: 'linear-gradient(160deg,#1a0516 0%,#4a0d30 60%,#8b1a52 100%)',
    facebook:  'linear-gradient(160deg,#020818 0%,#062040 60%,#0e3d80 100%)',
    other:     'linear-gradient(160deg,#111 0%,#1e1e1e 100%)',
  };

  return (
    <div
      onClick={() => onClick(clip)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position:'relative', borderRadius:4, overflow:'hidden', cursor:'pointer',
        transition:'transform 0.2s ease, box-shadow 0.2s ease',
        transform: hovered ? 'scale(1.05)' : 'scale(1)',
        boxShadow: hovered ? '0 12px 40px rgba(0,0,0,0.8)' : 'none',
        zIndex: hovered ? 2 : 1,
      }}
    >
      {/* Poster area — 2:3 ratio */}
      <div style={{
        aspectRatio:'2/3', background: gradients[clip.platform] || gradients.other,
        position:'relative', display:'flex', alignItems:'flex-end',
      }}>
        {/* Bottom gradient overlay */}
        <div style={{
          position:'absolute', inset:0,
          background:'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)',
        }}/>

        {/* Play button on hover */}
        {hovered && (
          <div style={{
            position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center',
          }}>
            <div style={{
              width:44, height:44, borderRadius:'50%',
              background:'rgba(255,255,255,0.9)', display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#141414"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
        )}

        {/* Info at bottom */}
        <div style={{ position:'relative', zIndex:2, padding:'10px 10px 10px', width:'100%', display:'flex', flexDirection:'column', gap:5 }}>
          <PlatformBadge platform={clip.platform} />
          <div style={{
            fontSize:12, fontWeight:700, color:'#fff', lineHeight:1.3,
            display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden',
          }}>{clip.title || clip.url}</div>
          {clip.lesson && (
            <div style={{
              fontSize:10, color:'rgba(255,255,255,0.6)', lineHeight:1.4,
              display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden',
            }}>{clip.lesson}</div>
          )}
          <div style={{ display:'flex', flexWrap:'wrap', gap:3 }}>
            {clip.tags.map(t => (
              <span key={t} style={{
                padding:'1px 7px', borderRadius:2, fontSize:10,
                background:'rgba(255,255,255,0.12)', color:'rgba(255,255,255,0.7)',
              }}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── BulkImportPanel ──────────────────────────────────────────
function BulkImportPanel({ onSave }) {
  const [raw, setRaw] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const urls = raw.split('\n').map(u => u.trim()).filter(Boolean);
    if (!urls.length) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 900));
    const saved = urls.map((url, i) => ({
      id:'new-' + i + '-' + Date.now(), url,
      platform: url.includes('youtu') ? 'youtube' : url.includes('instagram') ? 'instagram' : url.includes('facebook') ? 'facebook' : 'other',
      title: url.includes('youtu') ? 'YouTube video — auto-detected title' : 'Saved clip',
      thumbnail_url:null, lesson:'', next_action:'', ai_summary:null, tags:[],
      created_at:new Date().toISOString(), updated_at:new Date().toISOString(),
    }));
    setResult({ saved, failed:[] });
    setLoading(false);
    if (onSave) onSave(saved);
    setRaw('');
  }

  return (
    <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:10 }}>
      <textarea
        value={raw} onChange={e => setRaw(e.target.value)} rows={4}
        placeholder={"Paste video links here, one per line\n(YouTube, Instagram, Facebook)…"}
        style={{
          background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)',
          color: T.fg, borderRadius:3, padding:'10px 12px', fontSize:13, resize:'vertical',
          fontFamily:'inherit', outline:'none',
        }}
      />
      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
        <button type="submit" disabled={loading || !raw.trim()} style={{
          background: T.accent, color:'#fff', border:'none', borderRadius:3,
          padding:'9px 22px', fontSize:13, fontWeight:700, cursor:'pointer',
          fontFamily:'inherit', opacity:(loading || !raw.trim()) ? 0.5 : 1,
          display:'inline-flex', alignItems:'center', gap:8,
        }}>
          {loading ? 'Saving…' : '▶ Save Clips'}
        </button>
        {result && (
          <span style={{ fontSize:13 }}>
            <span style={{ color: T.green, marginRight:10, fontWeight:700 }}>✓ {result.saved.length} saved</span>
            {result.failed.length > 0 && <span style={{ color: T.accent }}>{result.failed.length} failed</span>}
          </span>
        )}
      </div>
    </form>
  );
}

Object.assign(window, { PlatformBadge, TagBadge, AppHeader, FilterBar, ClipCard, BulkImportPanel, T });
