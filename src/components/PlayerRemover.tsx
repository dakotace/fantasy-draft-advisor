import React, { useState } from 'react';

interface Player {
  id: string;
  name: string;
  rank: number;
  position: string;
  nflTeam: string;
  advp: number;
  score?: number;
  positionRank?: number;
  marketPositionRank?: string;
  byeWeek?: number;
  assignedTeam?: string;
  assignedKeeper?: boolean;
  assignedKeeperRound?: number;
  assignedDraftRound?: number;
  scoreBreakdown?: { label: string; value: number }[];
}

interface TeamAssignment {
  team: string;
  isKeeper: boolean;
  draftRound: number;
  keeperRound?: number;
}

interface PlayerRemoverProps {
  players: Player[];
  panelHeight?: number;
  onAssignTeam: (playerId: string, assignment: TeamAssignment) => void;
  onDraftPlayer: (player: Player) => void;
}

const PlayerRemover: React.FC<PlayerRemoverProps> = ({
  players,
  panelHeight,
  onAssignTeam,
  onDraftPlayer,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('ALL');
  const [sortMode, setSortMode] = useState<'market' | 'our'>('market');
  const [assignmentPlayerId, setAssignmentPlayerId] = useState<string | null>(null);
  const [assignmentTeam, setAssignmentTeam] = useState('');
  const [assignmentKeeper, setAssignmentKeeper] = useState(false);
  const [assignmentRound, setAssignmentRound] = useState('');
  const [scorePlayerId, setScorePlayerId] = useState<string | null>(null);
  const positions = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'D/ST'];
  const teams = ['Sam', 'Greg', 'Scott', 'Brian', 'Rob', 'Chris', 'BFG', 'Justin', 'Tyler', 'Spencer', 'Denis', 'Kacee'];

  const openAssignment = (playerId: string) => {
    const player = players.find((candidate) => candidate.id === playerId);
    setAssignmentPlayerId(playerId);
    setAssignmentTeam(player?.assignedTeam ?? '');
    setAssignmentKeeper(player?.assignedKeeper ?? false);
    setAssignmentRound(player?.assignedDraftRound
      ? String(player.assignedDraftRound)
      : (player?.assignedKeeperRound ? String(player.assignedKeeperRound) : ''));
  };

  const saveAssignment = () => {
    if (!assignmentPlayerId || !assignmentTeam) return;
    onAssignTeam(assignmentPlayerId, {
      team: assignmentTeam,
      isKeeper: assignmentKeeper,
      draftRound: assignmentRound ? Number(assignmentRound) : 1,
      keeperRound: assignmentKeeper && assignmentRound ? Math.min(8, Number(assignmentRound)) : undefined,
    });
    setAssignmentPlayerId(null);
  };

  const getNameParts = (name: string) => {
    const [firstName, ...lastNameParts] = name.split(' ');
    return {
      firstName,
      lastName: lastNameParts.join(' '),
    };
  };

  const filteredPlayers = players
    .filter(
      p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.position.includes(searchTerm.toUpperCase())
    )
    .filter(player => selectedPosition === 'ALL' || player.position === selectedPosition)
    .sort((a, b) => {
      if (sortMode === 'our') {
        return (b.score ?? 0) - (a.score ?? 0) || a.rank - b.rank;
      }

      return a.rank - b.rank || a.position.localeCompare(b.position);
    });

  return (
    <div className="player-remover" style={panelHeight ? { height: `${panelHeight}px` } : undefined}>
      <div className="pool-heading">
        <h2>Player Pool</h2>
        <div className="pool-sort-pills" role="group" aria-label="Sort player pool">
          <button
            type="button"
            className={`pool-sort-pill pool-sort-market ${sortMode === 'market' ? 'pool-sort-active' : ''}`}
            onClick={() => setSortMode('market')}
            aria-pressed={sortMode === 'market'}
          >
            Market
          </button>
          <button
            type="button"
            className={`pool-sort-pill pool-sort-our ${sortMode === 'our' ? 'pool-sort-active' : ''}`}
            onClick={() => setSortMode('our')}
            aria-pressed={sortMode === 'our'}
          >
            Our
          </button>
        </div>
      </div>
      <p className="panel-subtitle">Remove players drafted by other teams. Our score is shown for comparison.</p>
      <input
        type="text"
        placeholder="Search by Name"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="search-input"
      />
      <div className="position-pills" role="group" aria-label="Filter available players by position">
        {positions.map(position => (
          <button
            key={position}
            type="button"
            className={`position-pill ${selectedPosition === position ? 'position-pill-active' : ''}`}
            onClick={() => setSelectedPosition(position)}
            aria-pressed={selectedPosition === position}
          >
            {position}
          </button>
        ))}
      </div>
      <div className="players-grid">
        {filteredPlayers.map(player => (
          <div key={player.id} className="player-card">
            <div className="player-name-lines">
              <div className="player-name-line">
                <button
                  type="button"
                  className="player-name-button player-first-name"
                  onClick={() => setScorePlayerId(scorePlayerId === player.id ? null : player.id)}
                >
                  {getNameParts(player.name).firstName}
                </button>
                <span className="player-rank">
                  #{player.rank}{player.marketPositionRank ? ` · ${player.marketPositionRank}` : ''}
                </span>
              </div>
              <div className="player-name-line">
                <span className="player-last-name">{getNameParts(player.name).lastName}</span>
                <span className="player-position-rank">{player.position} #{player.positionRank ?? '-'}</span>
              </div>
            </div>
            <div className="player-score">Our score: {player.score ?? '-'}</div>
            <div className="player-details">
              <span>{player.position}</span>
              <span>{player.nflTeam}</span>
              <span>Bye {player.byeWeek ?? 'TBD'}</span>
            </div>
            {scorePlayerId === player.id && (
              <div className="score-bubble" role="status">
                <strong>Score breakdown</strong>
                <div className="score-bubble-summary">
                  Market #{player.rank} · {player.marketPositionRank ?? player.position}
                  {' · '}Our {player.position} #{player.positionRank ?? '-'}
                </div>
                {player.scoreBreakdown?.map((item) => (
                  <div className="score-line" key={item.label}>
                    <span>{item.label}</span>
                    <strong className={item.value < 0 ? 'score-negative' : 'score-positive'}>
                      {item.value >= 0 ? '+' : ''}{item.value}
                    </strong>
                  </div>
                ))}
                <div className="score-line score-total">
                  <span>Our total</span>
                  <strong>{player.score ?? '-'}</strong>
                </div>
              </div>
            )}
              <button
                className="btn-draft-small"
                onClick={() => onDraftPlayer(player)}
                type="button"
              >
                Draft
              </button>
              <button
                className="btn-team-small"
                onClick={() => openAssignment(player.id)}
              >
                Team
              </button>
              {player.assignedTeam && (
                <div className="assigned-team">
                  {player.assignedTeam}{player.assignedKeeper ? ` · Keeper R${player.assignedKeeperRound ?? '?'}` : ''}
                </div>
              )}
          </div>
        ))}
      </div>
      {assignmentPlayerId && (
        <div className="assignment-backdrop" role="presentation">
          <div className="assignment-dialog" role="dialog" aria-modal="true" aria-label="Assign player to team">
            <h3>Assign {players.find((player) => player.id === assignmentPlayerId)?.name}</h3>
            <label>
              Team
              <select value={assignmentTeam} onChange={(event) => setAssignmentTeam(event.target.value)}>
                <option value="">Select a team...</option>
                {teams.map((team) => <option key={team} value={team}>{team}</option>)}
              </select>
            </label>
            <label className="assignment-checkbox">
              <input type="checkbox" checked={assignmentKeeper} onChange={(event) => setAssignmentKeeper(event.target.checked)} />
              Keeper for this team
            </label>
            {assignmentKeeper && (
              <label>
                Draft round
                <input type="number" min="1" max={assignmentKeeper ? 8 : 17} value={assignmentRound} onChange={(event) => setAssignmentRound(event.target.value)} placeholder={assignmentKeeper ? '1-8' : '1-17'} />
              </label>
            )}
            <div className="assignment-actions">
              <button type="button" onClick={() => setAssignmentPlayerId(null)}>Cancel</button>
              <button type="button" className="btn-done" onClick={saveAssignment} disabled={!assignmentTeam || (assignmentKeeper && !assignmentRound)}>Save Team</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerRemover;
