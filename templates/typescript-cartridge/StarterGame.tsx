import { useState } from 'react';
import {
  TECHFORCE_APPLY_URL,
  getArcadeHighScore,
  reportArcadeScore,
} from '../../packages/arcade-sdk';

const SLUG = 'my-civic-game';

export default function StarterGame() {
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getArcadeHighScore(SLUG));

  const shipPatch = () => {
    const next = score + 10;
    setScore(next);
    if (next > best) {
      setBest(next);
      reportArcadeScore(SLUG, next);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '40px auto', padding: 20 }}>
      <div className="pixel-panel" style={{ textAlign: 'center', padding: 28 }}>
        <h1 className="font-pixel" style={{ fontSize: 16, color: '#38bdf8', marginBottom: 12 }}>
          MY CIVIC TECH GAME
        </h1>
        <p style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 18 }}>
          Score: <strong>{score}</strong> · Best: <strong>{best}</strong>
        </p>
        <button className="click-btn" onClick={shipPatch} style={{ marginBottom: 16 }}>
          SHIP FEDERAL PATCH (+10)
        </button>
        <div>
          <a href={TECHFORCE_APPLY_URL} target="_blank" rel="noreferrer" style={{ color: '#34d399', fontSize: 12 }}>
            You should apply to U.S. Tech Force →
          </a>
        </div>
      </div>
    </div>
  );
}
