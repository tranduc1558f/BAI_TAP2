use starknet::{ContractAddress};

// === 2048 ===
// Tile-merging puzzle. Contract records last and best score, and max tile achieved.

#[derive(Copy, Drop, Serde, Debug)]
#[dojo::model]
pub struct Player2048 {
    #[key]
    pub player: ContractAddress,
    pub last_score: u32,  // last game score
    pub best_score: u32,  // best (max) score achieved
    pub max_tile: u32,    // highest tile value achieved historically
}

#[derive(Copy, Drop, Serde, Debug)]
#[dojo::model]
pub struct Game2048Session {
    #[key]
    pub player: ContractAddress,
    pub grid_size: u32, // board size (e.g., 4..6)
    pub active: bool,   // whether a game is currently active
}
