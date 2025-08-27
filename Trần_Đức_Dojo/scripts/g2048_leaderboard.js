#!/usr/bin/env node

/**
 * 2048 Leaderboard
 * Fetches Player2048 models and prints a leaderboard of best_score (higher is better).
 */

async function fetchScores() {
  const graphqlEndpoint = 'http://0.0.0.0:8080/graphql';
  const query = `
  query Get2048 {
    entities(keys: ["*"], first: 50) {
      edges {
        node {
          keys
          models {
            ... on dojo_starter_Player2048 {
              player
              last_score
              best_score
              max_tile
            }
          }
        }
      }
    }
  }
  `;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ query })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (e) {
    console.error('Failed to fetch. Showing sample data. Error:', e.message);
    return null;
  }
}

function shorten(addr) {
  if (!addr) return 'unknown';
  return addr.length > 18 ? `${addr.slice(0, 10)}...${addr.slice(-8)}` : addr;
}

async function main() {
  const data = await fetchScores();
  let rows = [];
  if (data && data.data) {
    for (const edge of data.data.entities.edges) {
      for (const m of edge.node.models) {
        if (m && typeof m.best_score === 'number') rows.push(m);
      }
    }
  } else {
    rows = [
      { player: '0xabc...123', last_score: 1024, best_score: 2048, max_tile: 512 },
      { player: '0xdef...456', last_score: 896, best_score: 1536, max_tile: 256 },
      { player: '0xghi...789', last_score: 640, best_score: 1024, max_tile: 256 }
    ];
  }

  rows.sort((a, b) => b.best_score - a.best_score);
  console.log('\n2048 LEADERBOARD (higher is better)');
  console.log('Rank | Player                             | Last | Best | MaxTile');
  console.log('-----------------------------------------------------------------');
  rows.forEach((r, i) => {
    console.log(`${String(i + 1).padStart(4)} | ${shorten(r.player).padEnd(34)} | ${String(r.last_score).padStart(4)} | ${String(r.best_score).padStart(4)} | ${String(r.max_tile).padStart(7)}`);
  });
}

main();
