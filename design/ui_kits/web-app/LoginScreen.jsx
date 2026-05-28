// LoginScreen — Netflix-style hero login
function LoginScreen({ onLogin }) {
  return (
    <div style={{
      minHeight:'100vh', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center',
      background:'#000',
      position:'relative', overflow:'hidden',
    }}>
      {/* Cinematic bg gradient */}
      <div style={{
        position:'absolute', inset:0,
        background:'radial-gradient(ellipse at 60% 40%, rgba(134,59,255,0.18) 0%, transparent 60%), radial-gradient(ellipse at 20% 80%, rgba(229,9,20,0.12) 0%, transparent 50%)',
        pointerEvents:'none',
      }}/>

      {/* Header bar */}
      <div style={{
        position:'absolute', top:0, left:0, right:0,
        padding:'20px 48px', display:'flex', alignItems:'center', gap:10,
      }}>
        <svg width="24" height="24" viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#863bff"/>
          <path d="M18.5 18C18.5 14.96 21.134 12.5 24.5 12.5C27.866 12.5 30.5 14.96 30.5 18C30.5 20.5 28.9 22.6 26.5 23.5C25.3 24 24.5 25.1 24.5 26.4V28"
                stroke="white" strokeWidth="2.8" strokeLinecap="round"/>
          <circle cx="24.5" cy="34" r="1.8" fill="white"/>
        </svg>
        <span style={{ fontSize:22, fontWeight:900, color:'#e50914', letterSpacing:'-0.5px' }}>
          <span style={{ color:'rgba(229,9,20,0.3)' }}>Forget</span>MeNotReels
        </span>
      </div>

      {/* Login card */}
      <div style={{
        background:'rgba(0,0,0,0.75)', borderRadius:4,
        padding:'52px 60px 60px', width:450, position:'relative', zIndex:1,
        backdropFilter:'blur(8px)',
        border:'1px solid rgba(255,255,255,0.08)',
      }}>
        <h1 style={{ fontSize:28, fontWeight:900, color:'#fff', marginBottom:8, letterSpacing:'-0.5px' }}>Sign In</h1>
        <p style={{ color:'#aaa', fontSize:14, marginBottom:32 }}>Save videos. Remember insights.</p>

        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <button onClick={() => onLogin('google')} style={{
            background:'#fff', color:'#141414', border:'none', borderRadius:3,
            padding:'14px 20px', fontSize:15, fontWeight:700, cursor:'pointer',
            fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:10,
            transition:'background 0.12s',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <button onClick={() => onLogin('github')} style={{
            background:'#24292f', color:'#fff', border:'none', borderRadius:3,
            padding:'14px 20px', fontSize:15, fontWeight:700, cursor:'pointer',
            fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:10,
          }}>
            <svg width="18" height="18" viewBox="0 0 19 19" fill="#fff">
              <path fillRule="evenodd" d="M9.356 1.85C5.05 1.85 1.57 5.356 1.57 9.694a7.84 7.84 0 0 0 5.324 7.44c.387.079.528-.168.528-.376 0-.182-.013-.805-.013-1.454-2.165.467-2.616-.935-2.616-.935-.349-.91-.864-1.143-.864-1.143-.71-.48.051-.48.051-.48.787.051 1.2.805 1.2.805.695 1.194 1.817.857 2.268.649.064-.507.27-.857.49-1.052-1.728-.182-3.545-.857-3.545-3.87 0-.857.31-1.558.8-2.104-.078-.195-.349-1 .077-2.078 0 0 .657-.208 2.14.805a7.5 7.5 0 0 1 1.946-.26c.657 0 1.328.092 1.946.26 1.483-1.013 2.14-.805 2.14-.805.426 1.078.155 1.883.078 2.078.502.546.799 1.247.799 2.104 0 3.013-1.818 3.675-3.558 3.87.284.247.528.714.528 1.454 0 1.052-.012 1.896-.012 2.156 0 .208.142.455.528.377a7.84 7.84 0 0 0 5.324-7.441c.013-4.338-3.48-7.844-7.773-7.844" clipRule="evenodd"/>
            </svg>
            Continue with GitHub
          </button>
        </div>

        <p style={{ color:'#666', fontSize:12, marginTop:28, textAlign:'center' }}>
          Your clips are private to you
        </p>
      </div>
    </div>
  );
}

Object.assign(window, { LoginScreen });
