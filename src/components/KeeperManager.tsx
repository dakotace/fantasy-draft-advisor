import React from 'react';

interface Player {
  id: string;
  name: string;
  rank: number;
  position: string;
  nflTeam: string;
  advp: number;
  keeperRound?: number;
  acquisition?: string;
  score?: number;
  positionRank?: number;
  byeWeek?: number;
}

interface KeeperManagerProps {
  keepers: Player[];
  onAddKeeper: (player: Player) => void;
  onRemoveKeeper: (playerId: string) => void;
  availablePlayers: Player[];
  maxKeepers: number;
  isOpen: boolean;
  onDone: () => void;
}

const KeeperManager: React.FC<KeeperManagerProps> = ({
  keepers,
  onAddKeeper,
  onRemoveKeeper,
  availablePlayers,
  maxKeepers,
  isOpen,
  onDone,
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="keeper-manager">
      <div className="keeper-heading">
        <div>
          <h2>Your Keepers</h2>
          <p className="keeper-subtitle">Choose up to {maxKeepers} from your end-of-season roster.</p>
        </div>
        <button className="btn-done" onClick={onDone}>Done</button>
      </div>
      <div className="keepers-list">
        {keepers.length === 0 ? (
          <p className="empty-state">No keepers selected yet</p>
        ) : (
          keepers.map(keeper => (
            <div key={keeper.id} className="keeper-item">
              <div className="keeper-info">
                <span className="keeper-name">{keeper.name}</span>
                <span className="keeper-position">{keeper.position} #{keeper.positionRank ?? '-'} · Bye {keeper.byeWeek ?? 'TBD'} · Round {keeper.keeperRound}</span>
              </div>
              <button
                className="btn-remove"
                onClick={() => onRemoveKeeper(keeper.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>

      <div className="add-keeper-section">
        <h3>Add Keeper</h3>
        <div className="helper-text">{keepers.length}/{maxKeepers} used</div>
        <select
          onChange={(e) => {
            const player = availablePlayers.find(p => p.id === e.target.value);
            if (player) onAddKeeper(player);
            e.target.value = '';
          }}
          defaultValue=""
          disabled={keepers.length >= maxKeepers}
        >
          <option value="">Select a player...</option>
          {availablePlayers
            .filter(p => !keepers.find(k => k.id === p.id))
            .map(player => (
              <option key={player.id} value={player.id}>
                {player.name} - {player.position} #{player.positionRank ?? '-'} ({player.nflTeam}) · Bye {player.byeWeek ?? 'TBD'} · Score {player.score ?? '-'} · Keeper Round {player.keeperRound}
              </option>
            ))}
        </select>
        <div className="keeper-candidate-note">
          Original draft rounds 1-8 keep their cost. Late picks and waiver pickups use Round 8 first, then Round 7.
        </div>
      </div>
    </div>
  );
};

export default KeeperManager;
