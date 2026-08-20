import React from 'react';

export interface KeeperWatch {
  name: string;
  position: string;
  round: number;
  confirmed?: boolean;
  keeperValueRank?: number;
  keeperGrade?: 'Good keep' | 'Bad keep';
}

interface TeamWatch {
  name: string;
  slot: number;
  keepers: KeeperWatch[];
}

export const DEFAULT_TEAM_WATCH: TeamWatch[] = [
  { name: 'Sam', slot: 1, keepers: [{ name: 'Jahmyr Gibbs', position: 'RB', round: 1 }, { name: 'Ladd McConkey', position: 'WR', round: 3 }] },
  { name: 'Greg', slot: 2, keepers: [{ name: 'Ashton Jeanty', position: 'RB', round: 2 }, { name: 'TreVeyon Henderson', position: 'RB', round: 3 }] },
  { name: 'Scott', slot: 3, keepers: [{ name: 'Saquon Barkley', position: 'RB', round: 2 }, { name: 'Kenneth Walker III', position: 'RB', round: 3 }] },
  { name: 'Brian', slot: 4, keepers: [{ name: 'Bijan Robinson', position: 'RB', round: 1 }, { name: 'CeeDee Lamb', position: 'WR', round: 2 }] },
  { name: 'Rob', slot: 5, keepers: [{ name: 'Josh Jacobs', position: 'RB', round: 1 }, { name: 'Puka Nacua', position: 'WR', round: 2 }] },
  { name: 'Chris', slot: 6, keepers: [{ name: 'Josh Allen', position: 'QB', round: 1 }, { name: 'Brian Thomas Jr.', position: 'WR', round: 2 }] },
  { name: 'BFG', slot: 7, keepers: [{ name: 'Kyren Williams', position: 'RB', round: 1 }, { name: 'De\'Von Achane', position: 'RB', round: 2 }] },
  { name: 'Justin', slot: 8, keepers: [{ name: 'Joe Burrow', position: 'QB', round: 1 }, { name: 'Christian McCaffrey', position: 'RB', round: 2 }] },
  { name: 'Tyler', slot: 9, keepers: [{ name: 'Justin Jefferson', position: 'WR', round: 1 }, { name: 'Derrick Henry', position: 'RB', round: 2 }] },
  { name: 'Spencer', slot: 10, keepers: [{ name: 'Amon-Ra St. Brown', position: 'WR', round: 1 }, { name: 'Nico Collins', position: 'WR', round: 2 }] },
  { name: 'Denis', slot: 11, keepers: [{ name: 'Ja\'Marr Chase', position: 'WR', round: 1 }, { name: 'Jonathan Taylor', position: 'RB', round: 2 }] },
  { name: 'Kacee', slot: 12, keepers: [{ name: 'Bucky Irving', position: 'RB', round: 2 }, { name: 'Chase Brown', position: 'RB', round: 3 }] },
];

export const CONFIRMED_KEEPERS: Record<string, KeeperWatch[]> = {
  Greg: [
    { name: 'Drake Maye', position: 'QB', round: 7, confirmed: true, keeperValueRank: 7, keeperGrade: 'Good keep' },
    { name: 'Emeka Egbuka', position: 'WR', round: 8, confirmed: true, keeperValueRank: 5, keeperGrade: 'Good keep' },
  ],
  Sam: [
    { name: 'Jahmyr Gibbs', position: 'RB', round: 1, confirmed: true, keeperValueRank: 2, keeperGrade: 'Bad keep' },
    { name: 'George Pickens', position: 'WR', round: 6, confirmed: true, keeperValueRank: 7, keeperGrade: 'Good keep' },
  ],
  Scott: [
    { name: 'Brock Bowers', position: 'TE', round: 3, confirmed: true, keeperValueRank: 1, keeperGrade: 'Good keep' },
    { name: 'Saquon Barkley', position: 'RB', round: 2, confirmed: true, keeperValueRank: 3, keeperGrade: 'Bad keep' },
  ],
  Spencer: [
    { name: 'Amon-Ra St. Brown', position: 'WR', round: 1, confirmed: true, keeperValueRank: 4, keeperGrade: 'Bad keep' },
    { name: 'Tyler Warren', position: 'TE', round: 8, confirmed: true, keeperValueRank: 6, keeperGrade: 'Good keep' },
  ],
};

interface AssignedPlayer {
  name: string;
  position: string;
  team: string;
  isKeeper: boolean;
  overallRank?: number;
  byeWeek?: number;
  keeperRound?: number;
  draftRound?: number;
  isConfirmed?: boolean;
  isManualAssignment?: boolean;
  keeperValueRank?: number;
  keeperGrade?: 'Good keep' | 'Bad keep';
}

interface MockDraftBoardProps {
  assignedPlayers: AssignedPlayer[];
  selectedKeepers: KeeperWatch[];
  keeperRatings: Record<string, { rank: number; label: string; value: number }>;
  playerByeWeeks: Record<string, number>;
  removedPlayerNames: string[];
  onRemovePlayer: (playerName: string) => void;
  onConfirmKeeper: (playerName: string) => void;
  confirmedKeeperNames: string[];
  selectedRound?: number;
  onSelectRound: (round: number) => void;
  onAutoDraftToTurn: () => void;
  onLockDraft: () => void;
  onToggleLockedDraft: () => void;
  lockedAt?: string;
  isReferenceView: boolean;
}

export const DRAFT_SLOTS: Record<string, number> = {
  Sam: 1,
  Greg: 2,
  Scott: 3,
  Brian: 4,
  Rob: 5,
  Chris: 6,
  BFG: 7,
  Kacee: 8,
  Justin: 9,
  Tyler: 10,
  Spencer: 11,
  Denis: 12,
};

const MockDraftBoard: React.FC<MockDraftBoardProps> = ({ assignedPlayers, selectedKeepers, keeperRatings, playerByeWeeks, removedPlayerNames, onRemovePlayer, onConfirmKeeper, confirmedKeeperNames, selectedRound, onSelectRound, onAutoDraftToTurn, onLockDraft, onToggleLockedDraft, lockedAt, isReferenceView }) => {
  const getKeeperRound = (round: number) => Math.min(round, 8);
  const getTeamKeepers = (team: TeamWatch) => team.name === 'Kacee' && selectedKeepers.length > 0
    ? selectedKeepers
    : CONFIRMED_KEEPERS[team.name] ?? team.keepers;
  const activeKeeperNames = new Set<string>();
  const activeKeepers: KeeperWatch[] = [];

  DEFAULT_TEAM_WATCH.forEach((team) => {
    const teamKeepers = getTeamKeepers(team);
    teamKeepers.forEach((keeper) => {
      const normalizedName = keeper.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const keeperRound = getKeeperRound(keeper.round);
      const replaced = assignedPlayers.some(
        (player) => player.team === team.name
          && player.isKeeper
          && (player.draftRound ?? player.keeperRound) === keeperRound
      );
      if (!removedPlayerNames.includes(keeper.name) && !replaced && !activeKeeperNames.has(normalizedName)) {
        activeKeeperNames.add(normalizedName);
        activeKeepers.push(keeper);
      }
    });
  });

  assignedPlayers.filter((player) => player.isKeeper).forEach((player) => {
    const normalizedName = player.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!removedPlayerNames.includes(player.name) && !activeKeeperNames.has(normalizedName)) {
      activeKeeperNames.add(normalizedName);
      activeKeepers.push({
        name: player.name,
        position: player.position,
        round: player.keeperRound ?? player.draftRound ?? 8,
        confirmed: true,
      });
    }
  });

  const getPlayerForRound = (team: TeamWatch, round: number) => {
    const teamKeepers = getTeamKeepers(team);
    const assigned = assignedPlayers.find(
      (player) => player.team === team.name && (player.draftRound ?? player.keeperRound) === round
    );
    if (assigned) {
      if (!assigned.isKeeper) return assigned;
      const assignedRating = keeperRatings[assigned.name.toLowerCase().replace(/[^a-z0-9]/g, '')];
      return { ...assigned, keeperValueRank: assignedRating?.rank, keeperGrade: assignedRating?.label, isConfirmed: true };
    }

    const defaultKeeper = teamKeepers.find((keeper) =>
      getKeeperRound(keeper.round) === round && !removedPlayerNames.includes(keeper.name)
    );
    const rating = defaultKeeper
      ? keeperRatings[defaultKeeper.name.toLowerCase().replace(/[^a-z0-9]/g, '')]
      : undefined;

    return defaultKeeper
      ? { name: defaultKeeper.name, position: defaultKeeper.position, team: team.name, isKeeper: true, isManualAssignment: false, overallRank: undefined, byeWeek: playerByeWeeks[defaultKeeper.name.toLowerCase().replace(/[^a-z0-9]/g, '')], keeperRound: getKeeperRound(defaultKeeper.round), isConfirmed: defaultKeeper.confirmed || confirmedKeeperNames.includes(defaultKeeper.name), keeperValueRank: rating?.rank ?? defaultKeeper.keeperValueRank, keeperGrade: rating?.label ?? defaultKeeper.keeperGrade }
      : undefined;
  };

  return (
  <section className="mock-draft-board">
    <div className="mock-draft-heading">
      <div>
        <h2>Draft Board</h2>
        <p>{isReferenceView ? `Original draft locked ${new Date(lockedAt ?? '').toLocaleString()}` : '17-round keeper-aware board. Open slots fill as team assignments are entered.'}</p>
      </div>
      <div className="mock-draft-actions">
        {!isReferenceView && <button type="button" className="mock-auto-draft" onClick={onAutoDraftToTurn}>Auto Draft to My Turn</button>}
        {!isReferenceView && <button type="button" className="mock-lock-draft" onClick={onLockDraft}>Draft Day Lock</button>}
        {lockedAt && <button type="button" className="mock-reference-draft" onClick={onToggleLockedDraft}>{isReferenceView ? 'Return to Live Draft' : 'Reference Original'}</button>}
        <span className="mock-draft-badge">12 teams</span>
      </div>
    </div>
    <div className="mock-team-grid">
      {[...DEFAULT_TEAM_WATCH].sort((a, b) => DRAFT_SLOTS[a.name] - DRAFT_SLOTS[b.name]).map((team) => (
        <article className="mock-team-card" key={team.name}>
          <div className="mock-team-header">
            <strong>Team {DRAFT_SLOTS[team.name]}</strong>
            <span>{team.name}</span>
          </div>
          <div className="mock-keeper-list">
            {Array.from({ length: 17 }, (_, index) => index + 1).map((round) => {
              const player = getPlayerForRound(team, round);
              const teamSlot = DRAFT_SLOTS[team.name];
              const pickNumber = (round - 1) * 12 + (round % 2 === 1 ? teamSlot : 13 - teamSlot);
              return (
              <div className={`mock-keeper-row ${player ? (player.isManualAssignment ? 'mock-assigned-row' : (player.isKeeper ? (player.isConfirmed ? 'mock-confirmed-row' : 'mock-anticipated-row') : 'mock-assigned-row')) : 'mock-open-row'}`} key={round}>
                <span className="mock-round">R{round} · P{pickNumber}</span>
                <span className="mock-player">{player?.name ?? 'Open'}</span>
                <span className="mock-position">{player?.position ?? '-'}</span>
                {player?.byeWeek && <span className="keeper-rating">Bye {player.byeWeek}</span>}
                {player?.isKeeper && player.keeperValueRank && (
                  <span className="keeper-rating">#{player.keeperValueRank} · {player.keeperGrade}</span>
                )}
                {player && !player.isKeeper && player.overallRank && (
                  <span className="keeper-rating">#{player.overallRank} overall</span>
                )}
                {!player && team.name === 'Kacee' && !isReferenceView && (
                  <button
                    type="button"
                    className={`mock-select-round ${selectedRound === round ? 'mock-select-round-active' : ''}`}
                    onClick={() => onSelectRound(round)}
                  >
                    {selectedRound === round ? 'Selected' : 'Select'}
                  </button>
                )}
                {player && !isReferenceView && (
                  <div className="mock-player-actions">
                    {player.isKeeper && !player.isManualAssignment && !player.isConfirmed && (
                      <button type="button" className="mock-confirm-player" onClick={() => onConfirmKeeper(player.name)} aria-label={`Confirm ${player.name} keeper`}>
                        ✓
                      </button>
                    )}
                    <button type="button" className="mock-remove-player" onClick={() => onRemovePlayer(player.name)}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  </section>
  );
};

export default MockDraftBoard;