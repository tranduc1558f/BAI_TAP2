import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Phase = 'idle' | 'playing' | 'finished';

type Board = number[][]; // 0 for empty, otherwise tile value (2,4,8,...)

export function App() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [gridSize, setGridSize] = useState<number>(4);
  const [best, setBest] = useState<number>(Number(localStorage.getItem('g2048Best') || '0'));
  const [last, setLast] = useState<number>(Number(localStorage.getItem('g2048Last') || '0'));
  const [maxTile, setMaxTile] = useState<number>(Number(localStorage.getItem('g2048MaxTile') || '0'));
  const [history, setHistory] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('g2048History') || '[]'); } catch { return []; }
  });
  const [isConnected, setIsConnected] = useState(false);

  const [board, setBoard] = useState<Board>(() => Array.from({length: 4}, () => Array.from({length: 4}, () => 0)));
  const [score, setScore] = useState<number>(0);

  useEffect(() => {
    const t = setTimeout(() => setIsConnected(false), 100);
    return () => clearTimeout(t);
  }, []);

  const persist = (lastVal: number, bestVal: number, historyVals: number[], maxT: number) => {
    localStorage.setItem('g2048Last', String(lastVal));
    localStorage.setItem('g2048Best', String(bestVal));
    localStorage.setItem('g2048MaxTile', String(maxT));
    localStorage.setItem('g2048History', JSON.stringify(historyVals));
  };

  const startOnChain = async (g: number) => {
    // TODO: call IActions.start_game(grid_size=g)
  };
  const endOnChain = async (scoreVal: number, maxT: number) => {
    // TODO: call IActions.submit_score(score=scoreVal, max_tile=maxT)
  };
  const randEmpty = (b: Board): [number, number] | null => {
    const empties: Array<[number, number]> = [];
    for (let y = 0; y < b.length; y++) for (let x = 0; x < b.length; x++) if (b[y][x] === 0) empties.push([x, y]);
    if (empties.length === 0) return null;
    return empties[Math.floor(Math.random() * empties.length)];
  };

  const spawnTile = (b: Board): Board => {
    const spot = randEmpty(b);
    if (!spot) return b;
    const [x, y] = spot;
    const val = Math.random() < 0.9 ? 2 : 4;
    const copy = b.map(r => r.slice());
    copy[y][x] = val;
    return copy;
  };

  const emptyBoard = (n: number): Board => Array.from({length: n}, () => Array.from({length: n}, () => 0));

  const compressLine = (line: number[]): {line: number[]; add: number} => {
    const filtered = line.filter(v => v !== 0);
    const out: number[] = [];
    let add = 0;
    for (let i = 0; i < filtered.length; i++) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const merged = filtered[i] * 2;
        out.push(merged);
        add += merged;
        i++;
      } else {
        out.push(filtered[i]);
      }
    }
    while (out.length < line.length) out.push(0);
    return { line: out, add };
  };

  const rotate = (b: Board): Board => {
    const n = b.length;
    const r = emptyBoard(n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) r[x][n - 1 - y] = b[y][x];
    return r;
  };

  const moveLeft = (b: Board): {b: Board; gained: number} => {
    let gained = 0; const out = b.map(row => {
      const { line, add } = compressLine(row);
      gained += add; return line;
    });
    return { b: out, gained };
  };

  const moveDir = (b: Board, dir: 'left' | 'right' | 'up' | 'down'): {b: Board; gained: number} => {
    if (dir === 'left') return moveLeft(b);
    if (dir === 'right') {
      const rev = b.map(r => r.slice().reverse());
      const { b: moved, gained } = moveLeft(rev);
      return { b: moved.map(r => r.slice().reverse()), gained };
    }
    if (dir === 'up') {
      const rot = rotate(rotate(rotate(b))); // left of rotated right = up
      const { b: moved, gained } = moveLeft(rot);
      return { b: rotate(moved), gained };
    }
    // down
    const rot = rotate(b);
    const { b: moved, gained } = moveLeft(rot);
    return { b: rotate(rotate(rotate(moved))), gained };
  };

  const canMove = (b: Board): boolean => {
    // any empty
    if (b.some(row => row.some(v => v === 0))) return true;
    const n = b.length;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = b[y][x];
        if ((x + 1 < n && b[y][x + 1] === v) || (y + 1 < n && b[y + 1][x] === v)) return true;
      }
    }
    return false;
  };

  const start = useCallback(async () => {
    const g = Math.max(4, Math.min(6, gridSize));
    await startOnChain(g);
    const b0 = emptyBoard(g);
    const b1 = spawnTile(spawnTile(b0));
    setBoard(b1);
    setScore(0);
    setPhase('playing');
  }, [gridSize]);

  const onKey = useCallback((e: KeyboardEvent) => {
    if (phase !== 'playing') return;
    const key = e.key;
    const dir = key === 'ArrowLeft' ? 'left' : key === 'ArrowRight' ? 'right' : key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : null;
    if (!dir) return;
    setBoard((prev: Board) => {
      const { b: moved, gained } = moveDir(prev, dir);
      const changed = JSON.stringify(moved) !== JSON.stringify(prev);
      if (!changed) return prev;
      const withSpawn = spawnTile(moved);
      setScore((s: number) => s + gained);
      return withSpawn;
    });
  }, [phase]);

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  const finish = useCallback(async () => {
    const flatMax = Math.max(0, ...board.flat());
    await endOnChain(score, flatMax);
    setPhase('finished');
    const newLast = score;
    const newBest = Math.max(best, newLast);
    const newMax = Math.max(maxTile, flatMax);
    const newHistory = [...history, newLast].slice(-10);
    setLast(newLast);
    setBest(newBest);
    setMaxTile(newMax);
    setHistory(newHistory);
    persist(newLast, newBest, newHistory, newMax);
  }, [board, score, best, history, maxTile]);

  const reset = useCallback(() => {
    setPhase('idle');
  setBoard(emptyBoard(gridSize));
  setScore(0);
  }, []);

  const color = useMemo(() => {
    if (phase === 'playing') return '#16a34a';
    if (phase === 'finished') return '#0ea5e9';
    return '#334155';
  }, [phase]);

  const tileColor = (v: number) => {
    const map: Record<number, string> = {
      0: '#0b1220', 2: '#475569', 4: '#64748b', 8: '#f59e0b', 16: '#f97316', 32: '#ef4444', 64: '#dc2626', 128: '#22c55e', 256: '#16a34a', 512: '#10b981', 1024: '#0ea5e9', 2048: '#8b5cf6'
    };
    return map[v] || '#a78bfa';
  };

  return (
    <div className="container">
  <h1>2048 (Dojo)</h1>
  <p className="sub">Merge tiles to reach 2048. Your best score and max tile are saved on-chain (when connected).</p>

      {!isConnected && (
        <div className="status offline">
          <span>🔴 Offline Mode - Scores saved locally</span>
        </div>
      )}

      <div className="panel" style={{ background: color }}>
        {phase === 'idle' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="msg" style={{ marginBottom: '.5rem' }}>Choose grid size (4–6) and press Start. Use arrow keys to move.</div>
            <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}>
              <input type="number" min={4} max={6} value={gridSize} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGridSize(Number(e.target.value))} style={{ width: 90, padding: '.4rem', borderRadius: 6, border: '1px solid #475569', background: '#111827', color: '#e5e7eb' }} />
              <span>grid</span>
            </div>
          </div>
        )}
        {phase === 'playing' && (
          <div className="result" style={{ textAlign: 'center' }}>
            <div className="msg" style={{ marginBottom: '.5rem' }}>Score: <strong>{score}</strong></div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${gridSize}, 48px)`, gap: 6, justifyContent: 'center' }}>
              {board.flatMap((row, y) => row.map((cell, x) => (
                <div key={`${x}-${y}`} style={{ width: 48, height: 48, background: tileColor(cell), borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cell <= 4 ? '#111827' : '#0b1220', fontWeight: 700 }}>
                  {cell || ''}
                </div>
              )))}
            </div>
          </div>
        )}
        {phase === 'finished' && (
          <div className="result">
            <div>Last Score: <strong>{last}</strong> · Best Score: <strong>{best}</strong> · Max Tile: <strong>{maxTile}</strong></div>
          </div>
        )}
      </div>

      <div className="actions">
        <button onClick={start} disabled={phase === 'playing'}>Start</button>
        <button onClick={() => finish()} disabled={phase !== 'playing'}>End</button>
        <button onClick={reset}>Reset</button>
      </div>

      {history.length > 0 && (
        <div className="history">
          <h3>Recent Scores</h3>
          <div className="history-list">
            {history.slice().reverse().map((score: number, i: number) => (
              <span key={i} className="time-badge">{score}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
