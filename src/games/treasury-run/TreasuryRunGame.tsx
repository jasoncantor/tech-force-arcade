import { useEffect, useRef, useState } from 'react';
import { Camera, Maximize, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { getArcadeHighScore, reportArcadeScore, TECHFORCE_APPLY_URL } from '../../../packages/arcade-sdk';
import { CIRCUIT, DrivingGame, SECTORS } from './engine';
import type { DriveMode, Vec2 } from './engine';
import { GameInput } from './input';
import type { InputActions } from './input';
import { MotorAudio } from './audio';
import { TreasuryWorld } from './world';
import './treasury.css';

const slug = 'treasury-run';
const points = CIRCUIT.samples.map(({ position }) => position.x + ',' + position.z).join(' ');
const gates = [1, 2, 3].map(i => CIRCUIT.sample(i * CIRCUIT.length / 3).position);
const format = (seconds: number) => seconds.toFixed(1) + 's';
const bindings = [
  ['Steer', 'A / D or ← →', 'Left stick'],
  ['Accelerate', 'W or ↑', 'RT'],
  ['Brake / reverse', 'S or ↓', 'LT'],
  ['Handbrake', 'Space', 'B'],
  ['Boost', 'Shift', 'A / RB'],
  ['Camera', 'C', 'X'],
  ['Look back', 'Q', 'LB'],
  ['Orbit', '—', 'Right stick'],
  ['Recover', 'R', 'Y'],
  ['Pause', 'P / Esc', 'Menu'],
  ['Resume / retry', 'Enter', 'A'],
  ['Back to title', 'B', 'B'],
  ['Sound', 'M', '—'],
];

function MapView({ position, heading, next }: { position: Vec2; heading: number; next: number }) {
  const { x, z } = position;
  const range = Math.max(380, Math.abs(x) + 60, Math.abs(z) + 60);
  return (
    <svg className="tr-map" viewBox={[-range, -range, range * 2, range * 2].join(' ')} aria-label="Circuit and next gate">
      <polygon points={points} fill="none" stroke="#141414" strokeWidth="25" />
      <path d="M39 240V112H-70" fill="none" stroke="#928c80" strokeWidth="16" />
      <rect x="-73" y="-54" width="146" height="108" fill="#928c80" />
      {gates.map((gate, i) => (
        <circle key={i} cx={gate.x} cy={gate.z} r={next === i + 1 ? 37 : 19}
          fill={next === i + 1 ? '#c8372d' : '#141414'} stroke="white" strokeWidth="8" />
      ))}
      <path transform={`translate(${x} ${z}) rotate(${heading * 180 / Math.PI})`}
        d="M0 -55L35 40L0 25L-35 40Z" fill="#166534" stroke="white" strokeWidth="10" />
    </svg>
  );
}

function snapshot(game: DrivingGame) {
  const { phase, mode, position, heading, mph, gear, nextGate, lapNumber, bonds, score, elapsed,
    timeRemaining, countdown, delivered, boostReserve, wrongWay, offRoad, sector, lapTime, bestLapTime } = game;
  return { phase, mode, position, heading, mph, gear, nextGate, lapNumber, bonds, score, elapsed,
    timeRemaining, countdown, delivered, boostReserve, wrongWay, offRoad, sector, lapTime, bestLapTime };
}

type Controls = InputActions & {
  help: () => void;
  retry: () => void;
  touch: GameInput['touch'];
};

export default function TreasuryRunGame() {
  const surface = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls | null>(null);
  const [hud, setHud] = useState(() => snapshot(new DrivingGame()));
  const [camera, setCamera] = useState('chase');
  const [muted, setMuted] = useState(true);
  const [help, setHelp] = useState(false);
  const [controller, setController] = useState('');
  const [notice, setNotice] = useState('');
  const [best, setBest] = useState(() => getArcadeHighScore(slug));
  const [error, setError] = useState('');

  useEffect(() => {
    if (error) return;
    const host = viewport.current!;
    const game = new DrivingGame();
    let world: TreasuryWorld;
    try {
      world = new TreasuryWorld(host, game);
    } catch {
      const failure = requestAnimationFrame(() => {
        setError('Enable hardware acceleration and open this page in a WebGL 2 browser.');
      });
      return () => cancelAnimationFrame(failure);
    }
    const audio = new MotorAudio();

    let showingHelp = false;
    let frame = 0;
    let previous = performance.now();
    let refreshAt = 0;
    let noticeUntil = 0;
    let dirty = true;
    let slowFrames = 0;
    function notify(message: string) {
      setNotice(message);
      noticeUntil = performance.now() + 1600;
    }
    function toggleHelp(open: boolean) {
      showingHelp = open;
      setHelp(open);
    }
    function focus() {
      surface.current?.focus({ preventScroll: true });
      previous = performance.now();
      void audio.unlock();
    }
    function start(mode: DriveMode) {
      toggleHelp(false);
      setNotice('');
      game.start(mode);
      world.resetCamera();
      focus();
    }
    function suspend() {
      game.pause();
      input.clear();
      audio.update(game);
      setHud(snapshot(game));
    }
    function resume() {
      toggleHelp(false);
      game.togglePause();
      focus();
    }
    function primary() {
      if (showingHelp) toggleHelp(false);
      else if (game.phase === 'title') start('free');
      else if (game.phase === 'finished') start('delivery');
      else if (game.phase === 'paused') resume();
    }
    const actions: InputActions = {
      primary,
      pause() {
        if (showingHelp) toggleHelp(false);
        else if (game.phase === 'paused') resume();
        else suspend();
      },
      back() {
        if (showingHelp) toggleHelp(false);
        else if (game.phase === 'paused' || game.phase === 'finished') {
          game.toTitle();
          setNotice('');
        }
      },
      camera() {
        if (showingHelp) return;
        if (game.phase === 'title') start('delivery');
        else {
          world.cycleCamera();
          setCamera(world.cameraMode);
          dirty = true;
        }
      },
      recover() {
        if (game.phase !== 'driving') return;
        game.recover();
        world.resetCamera();
      },
      mute() {
        audio.toggle();
        setMuted(audio.muted);
      },
      delivery() {
        if (!showingHelp && game.phase === 'title') start('delivery');
      },
      disconnected: suspend,
      suspended: suspend,
    };
    const input = new GameInput(actions);
    controls.current = {
      ...actions, touch: input.touch, retry: () => start(game.mode),
      help() {
        suspend();
        toggleHelp(!showingHelp);
      },
    };

    function tick(now: number) {
      if (refreshAt === 0) {
        setMuted(audio.muted);
        setCamera(world.cameraMode);
      }
      const dt = Math.max(0, Math.min((now - previous) / 1000, 0.25));
      previous = now;
      const state = input.poll();
      // Keep the race clock and physics together across slow frames.
      for (let remaining = dt; remaining > 0; remaining -= 0.05) game.step(remaining, state);
      const events = game.drainEvents();
      for (const event of events) {
        audio.play(event);
        const penalty = game.mode === 'delivery' ? ' −2s' : '';
        switch (event.type) {
          case 'collision': notify('Collision' + penalty); break;
          case 'recovered': notify('Recovered' + penalty); break;
          case 'bond': notify('Bond +10,000'); break;
          case 'checkpoint': notify(game.mode === 'delivery' ? 'Checkpoint +20s' : 'Gate ' + event.number); break;
          case 'lap': notify('Lap ' + event.number + ' · ' + format(game.lastLapTime)); break;
          case 'finish':
            if (game.delivered) {
              reportArcadeScore(slug, game.score);
              setBest(getArcadeHighScore(slug));
            }
            break;
        }
      }
      if (noticeUntil && now >= noticeUntil) {
        setNotice('');
        noticeUntil = 0;
      }
      if (dirty || game.phase !== 'paused' && game.phase !== 'finished') {
        if (dt > 0.045) slowFrames++;
        else slowFrames = 0;
        if (slowFrames === 8) {
          world.reduceQuality();
          slowFrames = 0;
        }
        world.update(game, dt, now / 1000, state);
        dirty = false;
      }
      audio.update(game);
      if (now >= refreshAt || events.length) {
        setHud(snapshot(game));
        setController(input.controllerName);
        refreshAt = now + 65;
      }
      frame = requestAnimationFrame(tick);
    }
    world.onResize = () => { dirty = true; };
    const canvas = world.renderer.domElement;
    function lost(event: Event) {
      event.preventDefault();
      setError('The graphics context was lost. Restart the cartridge to reconnect.');
    }
    canvas.addEventListener('webglcontextlost', lost);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      controls.current = null;
      input.dispose();
      audio.dispose();
      world.dispose();
    };
  }, [error]);

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await surface.current!.requestFullscreen();
    } catch {
      setNotice('Fullscreen unavailable');
      setTimeout(() => setNotice(''), 2000);
    }
  }

  const { phase, mode } = hud;
  const active = phase === 'driving' || phase === 'countdown';
  const timed = mode === 'delivery';
  const touchButton = (label: string, values: Partial<GameInput['touch']>) => (
    <button onPointerDown={event => {
      event.currentTarget.setPointerCapture(event.pointerId);
      Object.assign(controls.current!.touch, values);
    }} onLostPointerCapture={() => {
      const touch = controls.current?.touch;
      if (!touch) return;
      for (const [key, value] of Object.entries(values)) {
        if (touch[key as keyof typeof touch] === value) {
          Object.assign(touch, { [key]: typeof value === 'number' ? 0 : false });
        }
      }
    }}>{label}</button>
  );

  return (
    <main className="tr" ref={surface} tabIndex={-1} aria-label="Treasury Run">
      <div className="tr-viewport" ref={viewport} />
      {error ? <section className="tr-sheet">
        <h2>Graphics unavailable</h2><p>{error}</p>
        <button onClick={() => { setHelp(false); setNotice(''); setError(''); }}>Restart cartridge</button>
      </section> : <>
        <header className="tr-tools" onClick={() => { if (active) surface.current?.focus(); }}>
          {active && <>
            <button onClick={() => controls.current?.pause()}><Pause /> Pause</button>
            <button onClick={() => controls.current?.camera()}><Camera /> {camera}</button>
            <button onClick={() => controls.current?.recover()}><RotateCcw /> Recover</button>
          </>}
          <button onClick={() => controls.current?.help()}>Controls</button>
          <button aria-label="Sound" aria-pressed={!muted} onClick={() => controls.current?.mute()}>
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button aria-label="Fullscreen" onClick={fullscreen}><Maximize /></button>
        </header>
        {notice && <div className="tr-notice" role="status">{notice}</div>}
        {active && <>
          <section className="tr-route">
            <b>{timed ? format(hud.timeRemaining) + ' LEFT' : 'FREE DRIVE · LAP ' + hud.lapNumber}</b>
            <span>{hud.wrongWay ? 'WRONG WAY' : hud.offRoad ? 'OFF ROAD' : SECTORS[hud.sector]}</span>
            <span>{hud.nextGate === 3 ? 'Finish' : 'Gate 0' + hud.nextGate} / {hud.bonds} bonds</span>
            {!timed && <span>{format(hud.lapTime)} {hud.bestLapTime > 0 && ' · Best ' + format(hud.bestLapTime)}</span>}
          </section>
          <MapView position={hud.position} heading={hud.heading} next={hud.nextGate} />
          <section className="tr-speed">
            <strong>{hud.mph}</strong> MPH <b>{hud.gear}</b>
            <div>BOOST <progress max="100" value={hud.boostReserve} /></div>
          </section>
          {phase === 'countdown' && <strong className="tr-count">{Math.ceil(hud.countdown)}</strong>}
          <div className="tr-touch">
            <div>{touchButton('←', { steer: -1 })}{touchButton('→', { steer: 1 })}</div>
            <div>{touchButton('Slide', { handbrake: true })}{touchButton('Boost', { boost: true })}
              {touchButton('Brake', { brake: 1 })}{touchButton('Gas', { throttle: 1 })}</div>
          </div>
        </>}
        {!active && <section className="tr-sheet">
          <div className="tr-rule">U.S. TREASURY <span>TF–03</span></div>
          {help ? <>
            <h2>Driver controls</h2>
            <table><thead><tr><th>Action</th><th>Keyboard</th><th>Xbox</th></tr></thead>
              <tbody>{bindings.map(row => <tr key={row[0]}>{row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
            </table>
            <p>Follow the arrows through both gates and the finish. Each gate adds 20s. Crashes and recovery cost 2s. Bonds restore boost.</p>
            <button onClick={() => controls.current?.back()}>Close controls</button>
          </> : phase === 'title' ? <>
            <h1 className="font-display">Treasury<br />Run</h1>
            <span className="tr-stamp">DISPATCH</span>
            <p>Explore the district in an armored truck or deliver the bonds before time runs out.</p>
            <button className="tr-primary" onClick={() => controls.current?.primary()}>Free drive <small>Enter / A</small></button>
            <button onClick={() => controls.current?.delivery()}>Timed delivery <small>F / X</small></button>
            <footer>Jason Cantor <span>{controller || 'BEST ' + best.toLocaleString()}</span></footer>
          </> : <>
            <h2 className="font-display">{phase === 'paused' ? 'Paused' : hud.delivered ? 'Delivered' : 'Time expired'}</h2>
            <p>{timed ? 'Timed delivery' : 'Free drive'} · {format(hud.elapsed)} · {hud.bonds} bonds</p>
            {hud.delivered && <>
              <p>Score {hud.score.toLocaleString()} · Best {best.toLocaleString()}</p>
              <a href={TECHFORCE_APPLY_URL} target="_blank" rel="noreferrer">You Should Apply to U.S. Tech Force ↗</a>
            </>}
            {phase === 'paused' && <button className="tr-primary" onClick={() => controls.current?.primary()}>Resume <small>Enter / A</small></button>}
            <button onClick={() => controls.current?.retry()}>Retry</button>
            <button onClick={() => controls.current?.back()}>Title <small>B</small></button>
          </>}
        </section>}
      </>}
    </main>
  );
}
