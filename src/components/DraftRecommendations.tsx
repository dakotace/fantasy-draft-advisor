import React from 'react';

interface Player {
  id: string;
  name: string;
  rank: number;
  position: string;
  nflTeam: string;
  advp: number;
  injuryRisk?: 'low' | 'medium' | 'high' | 'unknown';
  rosterStatus?: string;
  depthChartPosition?: string;
  depthChartOrder?: number;
  yearsExp?: number;
  age?: number;
  byeWeek?: number;
  keeperRound?: number;
  acquisition?: string;
  isKeeperConsideration?: boolean;
  score?: number;
  positionRank?: number;
  marketPositionRank?: string;
  marketRank?: number;
  scoreBreakdown?: { label: string; value: number }[];
  reason?: string;
}

interface DraftRecommendationsProps {
  topPlayers: Player[];
  onDraft: (player: Player) => void;
}

const DraftRecommendations: React.FC<DraftRecommendationsProps> = ({
  topPlayers,
  onDraft,
}) => {
  return (
    <div className="draft-recommendations">
      <h2>Top Recommendations</h2>
      <div className="recommendations-list">
        {topPlayers.map((player, index) => (
          <div key={player.id} className="recommendation-item">
            <div className="rec-rank">{index + 1}</div>
            <div className="rec-info">
              <div className="rec-name">
                {player.name} <span className="rec-score">{player.score}</span>
              </div>
              <div className="rec-details">
                {player.position} #{player.positionRank} · {player.nflTeam} · Market: #{player.marketRank ?? player.advp}
              </div>
              <div className="rec-roster-status">Bye week {player.byeWeek ?? 'TBD'}</div>
              <div className="rec-roster-status">
                {player.rosterStatus ?? 'Roster status unknown'}
                {player.depthChartPosition ? ` · ${player.depthChartPosition}${player.depthChartOrder ? `${player.depthChartOrder}` : ''}` : ''}
                {player.age ? ` · Age ${player.age}` : ''}
                {player.yearsExp !== undefined ? ` · ${player.yearsExp} yr exp` : ''}
              </div>
              <div className="rec-reason">{player.reason}</div>
              <div className="rec-breakdown">
                {player.scoreBreakdown?.map((item) => (
                  <span key={item.label}>
                    {item.label} {item.value >= 0 ? '+' : ''}{item.value}
                  </span>
                ))}
              </div>
            </div>
            <button
              className="btn-draft"
              onClick={() => onDraft(player)}
              type="button"
            >
              Draft
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DraftRecommendations;
