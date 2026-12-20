import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Code2,
  Cpu,
  ExternalLink,
  Gamepad2,
  GitPullRequest,
  Play,
  Terminal,
} from 'lucide-react';
import { CARTRIDGE_REGISTRY } from './registry';
import { TECHFORCE_APPLY_URL } from '../packages/arcade-sdk';
import PaperworkGame from './games/paperwork/PaperworkGame';
import DeficitZeroGame from './games/deficit-zero/DeficitZeroGame';

type RoutePath = '/' | '/paperwork' | '/deficit-zero' | '/submit';

function normalizeRoute(pathname: string): RoutePath {
  if (pathname.startsWith('/paperwork')) return '/paperwork';
  if (pathname.startsWith('/deficit-zero')) return '/deficit-zero';
  if (pathname.startsWith('/submit')) return '/submit';
  return '/';
}

export function App() {
  const [route, setRoute] = useState<RoutePath>(() => normalizeRoute(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(normalizeRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: RoutePath) => {
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    setRoute(next);
    window.scrollTo(0, 0);
  };

  if (route === '/paperwork' || route === '/deficit-zero') {
    const activeTitle = route === '/paperwork' ? 'UNIVERSAL PAPERWORK' : 'DEFICIT ZERO';
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <nav
          style={{
            background: '#040712',
            borderBottom: '2px solid #1e2d54',
            padding: '7px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            zIndex: 60,
          }}
        >
          <button
            className="mini-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: '#38bdf8' }}
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={13} /> TECH FORCE ARCADE
          </button>

          <span className="font-pixel" style={{ fontSize: 9, color: '#facc15' }}>
            CARTRIDGE: {activeTitle}
          </span>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="mini-btn" onClick={() => navigate('/submit')}>
              + SUBMIT GAME
            </button>
            <a
              href={TECHFORCE_APPLY_URL}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: '#34d399',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              APPLY <ExternalLink size={12} />
            </a>
          </div>
        </nav>

        <div style={{ flex: 1 }}>
          {route === '/paperwork' ? <PaperworkGame /> : <DeficitZeroGame />}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '18px 20px 44px', maxWidth: 1180, margin: '0 auto' }}>
      {/* ARCADE HEADER */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
          paddingBottom: 16,
          borderBottom: '2px solid #1e2d54',
          marginBottom: 22,
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
          onClick={() => navigate('/')}
        >
          <div
            style={{
              width: 42,
              height: 42,
              background: 'linear-gradient(180deg, #2563eb, #1e3a8a)',
              border: '2px solid #60a5fa',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Gamepad2 size={22} color="#facc15" />
          </div>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#facc15', letterSpacing: '0.12em' }}>
              OPEN-SOURCE CIVIC TECH ECOSYSTEM
            </div>
            <h1 className="font-pixel" style={{ fontSize: 16, color: '#f8fafc', marginTop: 2 }}>
              TECH FORCE <span style={{ color: '#38bdf8' }}>ARCADE</span>
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="mini-btn"
            style={{ borderColor: route === '/' ? '#38bdf8' : '#334c82', padding: '7px 11px' }}
            onClick={() => navigate('/')}
          >
            CARTRIDGES ({CARTRIDGE_REGISTRY.length})
          </button>
          <button
            className="mini-btn"
            style={{
              borderColor: route === '/submit' ? '#facc15' : '#334c82',
              color: route === '/submit' ? '#facc15' : '#f8fafc',
              padding: '7px 11px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
            onClick={() => navigate('/submit')}
          >
            <GitPullRequest size={13} /> BUILD &amp; SUBMIT A GAME
          </button>
          <a
            href={TECHFORCE_APPLY_URL}
            target="_blank"
            rel="noreferrer"
            className="mini-btn"
            style={{
              borderColor: '#34d399',
              color: '#34d399',
              textDecoration: 'none',
              padding: '7px 11px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            TECHFORCE.GOV <ExternalLink size={12} />
          </a>
        </div>
      </header>

      {route === '/' ? (
        <>
          {/* HERO BANNER */}
          <section
            className="pixel-panel"
            style={{
              marginBottom: 22,
              padding: '22px 24px',
              borderColor: '#38bdf8',
              background: 'linear-gradient(135deg, rgba(16, 27, 58, 0.96), rgba(9, 14, 30, 0.96))',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 20,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ maxWidth: 680 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#34d399', marginBottom: 8 }}>
                PLAY 16-BIT CIVIC TECH GAMES · OR SHIP YOUR OWN CARTRIDGE VIA PR
              </div>
              <h2 className="font-pixel" style={{ fontSize: 17, color: '#f8fafc', marginBottom: 10 }}>
                MODERNIZE THE GOVERNMENT. THEN THE GALAXY.
              </h2>
              <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
                An open-source 16-bit arcade built for engineers who want to tackle real-scale
                federal infrastructure challenges. Play flagship games below, or fork a{' '}
                <strong style={{ color: '#38bdf8' }}>TypeScript</strong> or{' '}
                <strong style={{ color: '#fb923c' }}>Rust / WebAssembly</strong> cartridge template
                and open a PR to publish your game here.
              </p>
            </div>

            <button
              className="click-btn"
              style={{ width: 'auto', padding: '14px 22px', fontSize: 11 }}
              onClick={() => navigate('/paperwork')}
            >
              ▶ PLAY UNIVERSAL PAPERWORK
            </button>
          </section>

          {/* 16-BIT CARTRIDGE WALL */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
              gap: 18,
            }}
          >
            {CARTRIDGE_REGISTRY.map((g, idx) => (
              <article
                key={g.slug}
                className="pixel-panel"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  borderColor: g.accentColor,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ position: 'relative', height: 180, overflow: 'hidden', background: '#040712' }}>
                  <img
                    src={g.bannerImage}
                    alt={g.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      imageRendering: 'pixelated',
                    }}
                  />
                  <div className="crt-scanlines" style={{ position: 'absolute', inset: 0 }} />
                  <span
                    className="font-pixel"
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      fontSize: 8,
                      background: 'rgba(5, 8, 20, 0.88)',
                      border: `2px solid ${g.accentColor}`,
                      color: '#facc15',
                      padding: '4px 7px',
                    }}
                  >
                    CARTRIDGE #0{idx + 1}
                  </span>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <h3 className="font-pixel" style={{ fontSize: 13, color: '#f8fafc', marginBottom: 8 }}>
                    {g.title}
                  </h3>
                  <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5, marginBottom: 12, flex: 1 }}>
                    {g.tagline}
                  </p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                    {g.tags.map((t) => (
                      <span
                        key={t}
                        style={{
                          fontSize: 9.5,
                          fontWeight: 800,
                          color: g.accentColor,
                          background: '#060a17',
                          border: '1px solid #2a3a66',
                          padding: '3px 6px',
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <button
                    className="click-btn"
                    style={{
                      padding: '12px 14px',
                      fontSize: 11,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                    onClick={() => navigate(`/${g.slug}` as RoutePath)}
                  >
                    <Play size={14} /> PLAY CARTRIDGE
                  </button>
                </div>
              </article>
            ))}

            {/* OPEN COMMUNITY SLOT: INSERT YOUR CARTRIDGE (PR) */}
            <article
              className="pixel-panel"
              style={{
                borderStyle: 'dashed',
                borderColor: '#facc15',
                background: 'rgba(250, 204, 21, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: 20,
              }}
            >
              <div>
                <div
                  className="font-pixel"
                  style={{ fontSize: 8.5, color: '#facc15', marginBottom: 12 }}
                >
                  CARTRIDGE #03 // OPEN SLOT
                </div>
                <h3 className="font-pixel" style={{ fontSize: 13, color: '#fef08a', marginBottom: 10 }}>
                  INSERT YOUR CARTRIDGE
                </h3>
                <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 14 }}>
                  Want your game live on Tech Force Arcade? Fork the repo, pick the{' '}
                  <strong>TypeScript</strong> or <strong>Rust/WASM (Macroquad)</strong> starter
                  template, add your <code>cartridge.json</code>, and open a Pull Request.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16, fontSize: 11 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#38bdf8' }}>
                    <Code2 size={14} /> <code>templates/typescript-cartridge/</code>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#fb923c' }}>
                    <Cpu size={14} /> <code>templates/rust-wasm-cartridge/</code> (Macroquad)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#34d399' }}>
                    <Terminal size={14} /> <code>packages/arcade-sdk/</code> (Scores + CTA)
                  </div>
                </div>
              </div>

              <button
                className="buy-btn"
                style={{
                  borderColor: '#facc15',
                  color: '#fef08a',
                  textAlign: 'center',
                  fontWeight: 800,
                  padding: '12px 14px',
                }}
                onClick={() => navigate('/submit')}
              >
                VIEW 5-MINUTE CARTRIDGE SPEC →
              </button>
            </article>
          </div>
        </>
      ) : (
        /* CONTRIBUTOR / ECOSYSTEM SPEC PAGE (/submit) */
        <section className="pixel-panel" style={{ borderColor: '#facc15', padding: 24 }}>
          <div className="pixel-title" style={{ color: '#facc15' }}>
            <span>TECH FORCE ARCADE // CONTRIBUTOR CARTRIDGE SPEC</span>
            <span>TS + RUST/WASM</span>
          </div>

          <h2 className="font-pixel" style={{ fontSize: 15, color: '#f8fafc', marginBottom: 12 }}>
            SHIP A CARTRIDGE IN 5 MINUTES
          </h2>
          <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 18 }}>
            Every game in Tech Force Arcade is an isolated cartridge registered in{' '}
            <code>src/registry.ts</code>. You get automatic routing, the retro arcade cabinet bar,
            local high-score storage via <code>@techforce/arcade-sdk</code>, and the{' '}
            <code>techforce.gov</code> recruiting CTA out of the box.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginBottom: 18 }}>
            <div className="stat-box" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>
                OPTION A: TYPESCRIPT / CANVAS / REACT
              </div>
              <pre style={{ fontSize: 11, color: '#e2e8f0', overflowX: 'auto', lineHeight: 1.5 }}>
{`cp -r templates/typescript-cartridge \\
  src/games/my-game
# Register in src/registry.ts
npm run dev`}
              </pre>
            </div>

            <div className="stat-box" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#fb923c', marginBottom: 6 }}>
                OPTION B: RUST → WEBASSEMBLY (MACROQUAD)
              </div>
              <pre style={{ fontSize: 11, color: '#e2e8f0', overflowX: 'auto', lineHeight: 1.5 }}>
{`cd templates/rust-wasm-cartridge
rustup target add wasm32-unknown-unknown
cargo build --target wasm32-unknown-unknown --release
# Drop .wasm in public/games/my-game/`}
              </pre>
            </div>
          </div>

          <button className="mini-btn" onClick={() => navigate('/')}>
            ← BACK TO CARTRIDGES
          </button>
        </section>
      )}
    </div>
  );
}

export default App;
