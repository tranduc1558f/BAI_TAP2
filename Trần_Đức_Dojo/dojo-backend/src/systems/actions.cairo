use dojo_starter::models::*;

// Interface for the 2048 game
#[starknet::interface]
pub trait IActions<T> {
    fn start_game(ref self: T, grid_size: u32);
    fn submit_score(ref self: T, score: u32, max_tile: u32);
}

// dojo decorator
#[dojo::contract]
pub mod actions {
    use super::IActions;
    use starknet::{ContractAddress, get_caller_address};
    use dojo_starter::models::{Player2048, Game2048Session};

    use dojo::model::ModelStorage;
    use dojo::event::EventStorage;

    const MIN_GRID: u32 = 4_u32;
    const MAX_GRID: u32 = 6_u32;

    #[derive(Copy, Drop, Serde)]
    #[dojo::event]
    pub struct GameStarted {
        #[key]
        pub player: ContractAddress,
        pub grid_size: u32,
    }

    #[derive(Copy, Drop, Serde)]
    #[dojo::event]
    pub struct ScoreSubmitted {
        #[key]
        pub player: ContractAddress,
        pub score: u32,
        pub best_score: u32,
        pub max_tile: u32,
    }

    #[abi(embed_v0)]
    impl ActionsImpl of IActions<ContractState> {
        fn start_game(ref self: ContractState, mut grid_size: u32) {
            let mut world = self.world_default();
            let player = get_caller_address();

            if grid_size < MIN_GRID { grid_size = MIN_GRID; }
            if grid_size > MAX_GRID { grid_size = MAX_GRID; }

            let session = Game2048Session { player, grid_size, active: true };
            world.write_model(@session);

            let stats: Player2048 = world.read_model(player);
            if stats.player != player {
                let init = Player2048 { player, last_score: 0_u32, best_score: 0_u32, max_tile: 0_u32 };
                world.write_model(@init);
            }

            world.emit_event(@GameStarted { player, grid_size });
        }

        fn submit_score(ref self: ContractState, score: u32, max_tile: u32) {
            let mut world = self.world_default();
            let player = get_caller_address();

            let mut session: Game2048Session = world.read_model(player);
            if !session.active { return; }
            session.active = false;
            world.write_model(@session);

            let mut stats: Player2048 = world.read_model(player);
            if stats.player != player {
                stats = Player2048 { player, last_score: score, best_score: score, max_tile };
            } else {
                stats.last_score = score;
                if score > stats.best_score { stats.best_score = score; }
                if max_tile > stats.max_tile { stats.max_tile = max_tile; }
            }
            world.write_model(@stats);

            world.emit_event(@ScoreSubmitted { player, score, best_score: stats.best_score, max_tile: stats.max_tile });
        }
    }

    #[generate_trait]
    impl InternalImpl of InternalTrait {
        /// Use the default namespace "dojo_starter".
        fn world_default(self: @ContractState) -> dojo::world::WorldStorage {
            self.world(@"dojo_starter")
        }
    }
}
