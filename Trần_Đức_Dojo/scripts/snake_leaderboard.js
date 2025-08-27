#!/usr/bin/env node

/**
 * Snake Leaderboard
 * Fetches PlayerSnake models and prints a leaderboard of best_length (higher is better).
 */

async function fetchSnake() {
  const graphqlEndpoint = 'http://0.0.0.0:8080/graphql';
  const query = `
  query GetSnake {
    entities(keys: ["*"], first: 50) {
      edges {
        node {
          keys
          models {
            ... on dojo_starter_PlayerSnake {
              player
              last_length
              best_length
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
  const data = await fetchSnake();
  let rows = [];
  if (data && data.data) {
    for (const edge of data.data.entities.edges) {
      for (const m of edge.node.models) {
        if (m && typeof m.best_length === 'number') rows.push(m);
      }
    }
  } else {
    rows = [
      { player: '0xabc...123', last_length: 9, best_length: 14 },
      { player: '0xdef...456', last_length: 6, best_length: 11 },
      { player: '0xghi...789', last_length: 12, best_length: 12 }
    ];
  }

  rows.sort((a, b) => b.best_length - a.best_length);
  console.log('\nSNAKE LEADERBOARD (higher is better)');
  console.log('Rank | Player                             | Last | Best');
  console.log('--------------------------------------------------------');
  rows.forEach((r, i) => {
    console.log(`${String(i + 1).padStart(4)} | ${shorten(r.player).padEnd(34)} | ${String(r.last_length).padStart(4)} | ${String(r.best_length).padStart(4)}`);
  });
}

main();
