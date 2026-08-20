import React, { useState } from 'react';

interface Player {
  id: string;
  name: string;
  rank: number;
  position: string;
  nflTeam: string;
  advp: number;
  byeWeek?: number;
  keeperRound?: number;
}

interface TeamRoster {
  owner: string;
  players: Player[];
}

interface DraftBoardProps {
  draftedPlayers: Player[];
  keepers: Player[];
  remainingPlayers: Player[];
  remainingCount: number;
  onRemoveDraftedPlayer: (playerId: string) => void;
  onReorderDraftedPlayers: (dragIndex: number, dropIndex: number) => void;
  teamRosters: TeamRoster[];
}

const DraftBoard: React.FC<DraftBoardProps> = ({
  draftedPlayers,
  keepers,
  remainingPlayers,
  remainingCount,
  onRemoveDraftedPlayer,
  onReorderDraftedPlayers,
  teamRosters,
}) => {
  const [comparisonOwner, setComparisonOwner] = useState('Sam');
  const positions = ['QB', 'RB', 'WR', 'TE', 'K', 'D/ST'];
  const myPlayers = teamRosters.find((team) => team.owner === 'Kacee')?.players ?? [...keepers, ...draftedPlayers];
  const comparisonPlayers = comparisonOwner === 'NONE'
    ? []
    : (teamRosters.find((team) => team.owner === comparisonOwner)?.players ?? []);

  const positionSummary = positions.map((position) => ({
    position,
    drafted: myPlayers.filter((player) => player.position === position).length,
    comparisonCount: comparisonPlayers.filter((player) => player.position === position).length,
    rosteredPlayers: myPlayers
      .filter((player) => player.position === position)
      .map((player) => ({ name: player.name, nflTeam: player.nflTeam, byeWeek: player.byeWeek })),
    comparisonRoster: comparisonPlayers
      .filter((player) => player.position === position)
      .map((player) => ({ name: player.name, nflTeam: player.nflTeam, byeWeek: player.byeWeek })),
  }));

  return (
    <div className="draft-board">
      <div className="draft-stats">
        <div className="stat">
          <span className="stat-label">Filled</span>
          <span className="stat-value">{draftedPlayers.length + keepers.length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Remaining</span>
          <span className="stat-value">{remainingCount}</span>
        </div>
      </div>

      <div className="position-outlook">
        <div className="section-heading">
          <h3>Position Outlook</h3>
          <div className="outlook-owner-pills" role="group" aria-label="Compare fantasy team">
            {[{ owner: 'NONE', players: [] }, ...teamRosters.filter((team) => team.owner !== 'Kacee')].map((team) => (
              <button
                type="button"
                key={team.owner}
                className={`outlook-owner-pill ${comparisonOwner === team.owner ? 'outlook-owner-pill-active' : ''}`}
                onClick={() => setComparisonOwner(team.owner)}
              >
                {team.owner.slice(0, 4).toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="position-table" role="table" aria-label="Position outlook">
          <div className="position-row position-header" role="row">
            <span role="columnheader">Position</span>
            <span role="columnheader">Kacee</span>
            {comparisonOwner !== 'NONE' && <span role="columnheader">{comparisonOwner}</span>}
          </div>
          {positionSummary.map((summary) => (
            <div className="position-row" role="row" key={summary.position}>
              <div className="position-cell" role="cell">
                <strong>{summary.position}</strong>
                {summary.rosteredPlayers.length > 0 && (
                  <div className="position-players">
                    {summary.rosteredPlayers.map((player) => (
                      <span className="position-player" key={player.name}>
                        <span>{player.name}</span>
                        <span className="team-pill">{player.nflTeam}</span>
                        <span className="team-pill">Bye {player.byeWeek ?? 'TBD'}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span role="cell">{summary.drafted}</span>
              {comparisonOwner !== 'NONE' && (
                <div className="position-comparison-cell" role="cell">
                  <strong>{summary.comparisonCount}</strong>
                  <div className="position-players">
                    {summary.comparisonRoster.map((player) => (
                      <span className="position-player" key={player.name}>
                        <span>{player.name}</span>
                        <span className="team-pill">{player.nflTeam}</span>
                        <span className="team-pill">Bye {player.byeWeek ?? 'TBD'}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default DraftBoard;
