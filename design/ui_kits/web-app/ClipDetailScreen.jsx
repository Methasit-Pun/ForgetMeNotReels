// ClipDetailScreen — Netflix-style detail/edit view

function ClipDetailScreen({ clip: initialClip, onBack }) {
  const [lesson, setLesson]       = React.useState(initialClip.lesson || '');
  const [nextAction, setNextAction] = React.useState(initialClip.next_action || '');
  const [tags, setTags]           = React.useState([...(initialClip.tags || [])]);
  const [newTag, setNewTag]       = React.useState('');
  const [saving, setSaving]       = React.useState(false);
  const [saved, setSaved]         = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const gradients = {
    youtube:   'linear-gradient(160deg,#1a0202 0%,#4a0606 50%,#800000 100%)',
    instagram: 'linear-gradient(160deg,#1a0516 0%,#4a0d30 50%,#8b1a52 100%)',
    facebook:  'linear-gradient(160deg,#020818 0%,#062040 50%,#0e3d80 100%)',
    other:     'linear-gradient(160deg,#111 0%,#222 100%)',
  };

  function addTag(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const t = newTag.trim().toLowerCase();
      if (t && !tags.includes(t)) setTags(prev => [...prev, t]);
      setNewTag('');
    }
  }

  async function handleSave() {
    setSaving(true);
    await new Promise(r => setTimeout(r, 700));
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div style={{ minHeight:'100vh', background:'#000', color: T.fg, fontFamily:"system-ui,'Helvetica Neue',sans-serif" }}>
      {/* Full-bleed cinematic bg */}
      <div style={{
        position:'fixed', inset:0, zIndex:0,
        background: gradients[initialClip.platform] || gradients.other,
        opacity:0.4,
      }}/>
      <div style={{ position:'fixed', inset:0, zIndex:0, background:'linear-gradient(to right, rgba(0,0,0,0.95) 40%, rgba(0,0,0,0.4) 100%)' }}/>

      {/* Header */}
      <header style={{ position:'relative', zIndex:10, padding:'18px 48px', display:'flex', alignItems:'center', gap:16 }}>
        <button onClick={onBack} style={{
          background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', cursor:'pointer',
          fontSize:13, fontFamily:'inherit', padding:'7px 16px', borderRadius:3, fontWeight:600,
        }}>← Back</button>
        <span style={{ fontSize:18, fontWeight:900, color:'#e50914', letterSpacing:'-0.4px' }}>
          <span style={{ color:'rgba(229,9,20,0.3)' }}>Forget</span>MeNotReels
        </span>
      </header>

      {/* Content */}
      <div style={{ position:'relative', zIndex:1, maxWidth:960, margin:'0 auto', padding:'16px 48px 60px', display:'grid', gridTemplateColumns:'1fr 1.5fr', gap:40 }}>

        {/* Left: poster + meta */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Poster */}
          <div style={{
            aspectRatio:'2/3', borderRadius:4, overflow:'hidden',
            background: gradients[initialClip.platform] || gradients.other,
            display:'flex', alignItems:'center', justifyContent:'center', position:'relative',
          }}>
            <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 50%)' }}/>
            <div style={{ position:'relative', zIndex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:12 }}>
              <div style={{ width:56, height:56, borderRadius:'50%', background:'rgba(255,255,255,0.15)', display:'flex', alignItems:'center', justifyContent:'center', backdropFilter:'blur(4px)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="rgba(255,255,255,0.8)"><path d="M8 5v14l11-7z"/></svg>
              </div>
              <PlatformBadge platform={initialClip.platform} />
            </div>
          </div>

          {/* Meta */}
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
              <PlatformBadge platform={initialClip.platform} />
              <span style={{ fontSize:12, color:'#666' }}>
                {new Date(initialClip.created_at).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}
              </span>
            </div>
            <a href={initialClip.url} target="_blank" rel="noopener noreferrer" style={{
              color: T.green, fontSize:13, textDecoration:'none', fontWeight:600,
            }}>▶ Watch original ↗</a>
          </div>
        </div>

        {/* Right: edit notes */}
        <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
          <h1 style={{ fontSize:22, fontWeight:900, color:'#fff', margin:'0 0 6px', lineHeight:1.25, letterSpacing:'-0.4px' }}>
            {initialClip.title || initialClip.url}
          </h1>

          {/* AI summary coming soon badge */}
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, marginBottom:24 }}>
            <span style={{ padding:'2px 8px', borderRadius:2, background:'rgba(245,197,24,0.15)', color:'#f5c518', fontSize:10, fontWeight:800, textTransform:'uppercase', letterSpacing:'0.08em', border:'1px solid rgba(245,197,24,0.3)' }}>AI Summary — Coming Soon</span>
          </div>

          {/* Lesson learned */}
          <label style={{ display:'block', fontSize:10, color:'#555', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6, fontWeight:700 }}>Lesson learned</label>
          <textarea value={lesson} onChange={e => setLesson(e.target.value)} rows={4}
            placeholder="What did you learn from this?"
            style={{
              width:'100%', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)',
              color: T.fg, borderRadius:3, padding:'10px 12px', fontSize:14,
              resize:'vertical', fontFamily:'inherit', outline:'none', marginBottom:16, boxSizing:'border-box',
              backdropFilter:'blur(4px)',
            }}
          />

          {/* Next step action */}
          <label style={{ display:'block', fontSize:10, color:'#555', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6, fontWeight:700 }}>Next step action</label>
          <textarea value={nextAction} onChange={e => setNextAction(e.target.value)} rows={3}
            placeholder="What will you do with this?"
            style={{
              width:'100%', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)',
              color: T.fg, borderRadius:3, padding:'10px 12px', fontSize:14,
              resize:'vertical', fontFamily:'inherit', outline:'none', marginBottom:16, boxSizing:'border-box',
            }}
          />

          {/* Tags */}
          <label style={{ display:'block', fontSize:10, color:'#555', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8, fontWeight:700 }}>Tags</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6, alignItems:'center', marginBottom:20 }}>
            {tags.map(t => <TagBadge key={t} name={t} removable onRemove={name => setTags(prev => prev.filter(x => x !== name))} />)}
            <input value={newTag} onChange={e => setNewTag(e.target.value)} onKeyDown={addTag}
              placeholder="Add tag…"
              style={{
                background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)',
                color: T.fg, borderRadius:2, padding:'4px 12px', fontSize:12, fontFamily:'inherit',
                width:110, outline:'none',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
            <button onClick={handleSave} disabled={saving} style={{
              background: saved ? T.green : T.accent, color:'#fff', border:'none', borderRadius:3,
              padding:'11px 28px', cursor:'pointer', fontSize:14, fontWeight:700,
              fontFamily:'inherit', opacity:saving ? 0.6 : 1,
              display:'inline-flex', alignItems:'center', gap:8, transition:'background 0.2s',
            }}>
              {saving ? 'Saving…' : saved ? '✓ Saved' : '▶ Save notes'}
            </button>
            {!confirmDelete
              ? <button onClick={() => setConfirmDelete(true)} style={{
                  background:'rgba(255,255,255,0.12)', border:'none', color: T.fgMuted,
                  borderRadius:3, padding:'11px 22px', cursor:'pointer', fontSize:14, fontFamily:'inherit',
                }}>Delete clip</button>
              : <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                  <span style={{ fontSize:12, color:'#666' }}>Delete forever?</span>
                  <button onClick={onBack} style={{ background: T.accent, color:'#fff', border:'none', borderRadius:3, padding:'7px 14px', cursor:'pointer', fontSize:13, fontFamily:'inherit', fontWeight:700 }}>Delete</button>
                  <button onClick={() => setConfirmDelete(false)} style={{ background:'rgba(255,255,255,0.1)', border:'none', color: T.fgMuted, borderRadius:3, padding:'7px 14px', cursor:'pointer', fontSize:13, fontFamily:'inherit' }}>Cancel</button>
                </div>
            }
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ClipDetailScreen });
