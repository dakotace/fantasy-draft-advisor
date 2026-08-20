import React, { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import DraftBoard from './components/DraftBoard';
import DraftRecommendations from './components/DraftRecommendations';
import KeeperManager from './components/KeeperManager';
import PlayerRemover from './components/PlayerRemover';
import MockDraftBoard, { CONFIRMED_KEEPERS, DEFAULT_TEAM_WATCH, DRAFT_SLOTS } from './components/MockDraftBoard';

interface Player {
  id: string;
  name: string;
  rank: number;
  position: string;
  nflTeam: string;
  advp: number;
  projectedPoints?: number;
  injuryRisk?: 'low' | 'medium' | 'high' | 'unknown';
  injuryNote?: string;
  rosterStatus?: string;
  depthChartPosition?: string;
  depthChartOrder?: number;
  yearsExp?: number;
  age?: number;
  byeWeek?: number;
  keeperRound?: number;
  acquisition?: string;
  score?: number;
  positionRank?: number;
  marketRank?: number;
  marketPositionRank?: string;
  isKeeperConsideration?: boolean;
  assignedTeam?: string;
  assignedKeeper?: boolean;
  assignedKeeperRound?: number;
  scoreBreakdown?: { label: string; value: number }[];
  reason?: string;
}

interface SleeperPlayer {
  player_id: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  position?: string;
  team?: string | null;
  active?: boolean;
  search_rank?: number | null;
  injury_status?: string | null;
  status?: string | null;
  depth_chart_position?: string | null;
  depth_chart_order?: number | null;
  years_exp?: number | null;
  age?: number | null;
}

interface MarketRankingRecord {
  player_name: string;
  player_team_id?: string;
  player_position_id?: string;
  rank_ecr?: number;
  pos_rank?: string;
}

const LEAGUE_SUMMARY = {
  draftSlot: 8,
  keepers: 2,
  starters: 11,
  flexSpots: 3,
  format: 'PPR / TE premium',
  rosterSpots: 17,
  requiredPositions: ['K', 'D/ST'],
  maxQuarterbacks: 2,
  maxTightEnds: 2,
  maxKickers: 1,
  maxDefenses: 1,
  notes: 'Personal draft helper—this does not track every team in the league.',
};

const NFL_BYE_WEEKS: Record<string, number> = {
  ARI: 8, ATL: 5, BAL: 7, BUF: 7, CAR: 14, CHI: 5, CIN: 10, CLE: 9,
  DAL: 10, DEN: 12, DET: 8, GB: 5, HOU: 6, IND: 11, JAX: 8, KC: 10,
  LAC: 12, LAR: 8, LV: 8, MIA: 12, MIN: 6, NE: 14, NO: 11, NYG: 11,
  NYJ: 9, PHI: 9, PIT: 5, SEA: 8, SF: 11, TB: 9, TEN: 10, WAS: 12,
};

const DRAFT_STATE_KEY = 'fantasy-draft-advisor-state';
const DRAFT_BACKUP_KEY_PREFIX = 'fantasy-draft-advisor-backup-';
const DRAFT_DAY = new Date(2026, 7, 30, 12, 0, 0);

interface SavedDraftState {
  keepers: Player[];
  draftedPlayers: Player[];
  removedPlayerIds: string[];
  keeperPickerOpen: boolean;
  teamAssignments?: Record<string, { team: string; isKeeper: boolean; draftRound: number; keeperRound?: number }>;
  removedMockPlayerNames?: string[];
  confirmedMockKeeperNames?: string[];
  selectedMockRound?: number;
  currentMockPick?: number;
  lockedDraft?: LockedDraft;
}

interface LockedDraft {
  lockedAt: string;
  keepers: Player[];
  draftedPlayers: Player[];
  teamAssignments: Record<string, { team: string; isKeeper: boolean; draftRound: number; keeperRound?: number }>;
  removedMockPlayerNames: string[];
  confirmedMockKeeperNames: string[];
  selectedMockRound?: number;
  currentMockPick: number;
}

const loadSavedDraftState = (): SavedDraftState | null => {
  try {
    const saved = window.localStorage.getItem(DRAFT_STATE_KEY);
    return saved ? JSON.parse(saved) as SavedDraftState : null;
  } catch {
    return null;
  }
};

const savedDraftState = loadSavedDraftState();

const getCountdownParts = (now: number) => {
  const remainingMilliseconds = Math.max(0, DRAFT_DAY.getTime() - now);
  const totalSeconds = Math.floor(remainingMilliseconds / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isComplete: remainingMilliseconds === 0 };
};

const playersData: Player[] = [
  { id: 'mahomes', name: 'Patrick Mahomes', rank: 1, position: 'QB', nflTeam: 'KC', advp: 1.2, projectedPoints: 365, injuryRisk: 'low' },
  { id: 'mcaffrey', name: 'Christian McCaffrey', rank: 2, position: 'RB', nflTeam: 'SF', advp: 2.1, projectedPoints: 347, injuryRisk: 'high', injuryNote: 'Workload and recent availability risk' },
  { id: 'jonathan-taylor', name: 'Jonathan Taylor', rank: 3, position: 'RB', nflTeam: 'IND', advp: 2.8, projectedPoints: 332, injuryRisk: 'medium' },
  { id: 'ja-mixon', name: 'Joe Mixon', rank: 4, position: 'RB', nflTeam: 'HOU', advp: 4.6, projectedPoints: 304 },
  { id: 'barkley', name: 'Saquon Barkley', rank: 5, position: 'RB', nflTeam: 'PHI', advp: 5.2, projectedPoints: 299, injuryRisk: 'medium' },
  { id: 'jefferson', name: 'Justin Jefferson', rank: 6, position: 'WR', nflTeam: 'MIN', advp: 3.1, projectedPoints: 319 },
  { id: 'nacua', name: 'Puka Nacua', rank: 7, position: 'WR', nflTeam: 'LAR', advp: 5.7, projectedPoints: 311 },
  { id: 'brown', name: 'A.J. Brown', rank: 8, position: 'WR', nflTeam: 'PHI', advp: 6.5, projectedPoints: 296 },
  { id: 'st-brown', name: 'Amon-Ra St. Brown', rank: 9, position: 'WR', nflTeam: 'DET', advp: 7.2, projectedPoints: 291 },
  { id: 'kelce', name: 'Travis Kelce', rank: 10, position: 'TE', nflTeam: 'KC', advp: 4.4, projectedPoints: 286, injuryRisk: 'medium' },
  { id: 'diggs', name: 'Stefon Diggs', rank: 11, position: 'WR', nflTeam: 'BUF', advp: 8.9, projectedPoints: 280 },
  { id: 'evans', name: 'Mike Evans', rank: 12, position: 'WR', nflTeam: 'TB', advp: 10.4, projectedPoints: 272 },
  { id: 'hockenson', name: 'T.J. Hockenson', rank: 13, position: 'TE', nflTeam: 'MIN', advp: 9.6, projectedPoints: 257, injuryRisk: 'high', injuryNote: 'Recent injury recovery risk' },
  { id: 'montgomery', name: 'David Montgomery', rank: 14, position: 'RB', nflTeam: 'DET', advp: 11.3, projectedPoints: 250 },
  { id: 'lamar', name: 'Lamar Jackson', rank: 15, position: 'QB', nflTeam: 'BAL', advp: 12.1, projectedPoints: 333 },
  { id: 'burrow', name: 'Joe Burrow', rank: 16, position: 'QB', nflTeam: 'CIN', advp: 13.2, projectedPoints: 322 },
  { id: 'gibbs', name: 'Jahmyr Gibbs', rank: 17, position: 'RB', nflTeam: 'DET', advp: 14.1, projectedPoints: 244 },
  { id: 'deebo', name: 'Deebo Samuel', rank: 18, position: 'WR', nflTeam: 'SF', advp: 15.3, projectedPoints: 240 },
  { id: 'mclaurin', name: 'Terry McLaurin', rank: 19, position: 'WR', nflTeam: 'WAS', advp: 16.2, projectedPoints: 236 },
  { id: 'dowdle', name: 'Rico Dowdle', rank: 20, position: 'RB', nflTeam: 'DAL', advp: 18.6, projectedPoints: 233 },
  { id: 'najee', name: 'Najee Harris', rank: 21, position: 'RB', nflTeam: 'PIT', advp: 19.9, projectedPoints: 226 },
  { id: 'andrews', name: 'Mark Andrews', rank: 22, position: 'TE', nflTeam: 'BAL', advp: 17.1, projectedPoints: 230 },
  { id: 'breece', name: 'Breece Hall', rank: 23, position: 'RB', nflTeam: 'NYJ', advp: 20.7, projectedPoints: 224 },
  { id: 'dj-moore', name: 'D.J. Moore', rank: 24, position: 'WR', nflTeam: 'CHI', advp: 21.8, projectedPoints: 221 },
  { id: 'javonte', name: 'Javonte Williams', rank: 25, position: 'RB', nflTeam: 'DEN', advp: 23.1, projectedPoints: 216 },
  { id: 'tyreek', name: 'Tyreek Hill', rank: 26, position: 'WR', nflTeam: 'MIA', advp: 8.1, projectedPoints: 300 },
  { id: 'dak', name: 'Dak Prescott', rank: 27, position: 'QB', nflTeam: 'DAL', advp: 16.4, projectedPoints: 288 },
  { id: 'goff', name: 'Jared Goff', rank: 28, position: 'QB', nflTeam: 'DET', advp: 18.6, projectedPoints: 280 },
  { id: 'ridley', name: 'Calvin Ridley', rank: 29, position: 'WR', nflTeam: 'TEN', advp: 22.8, projectedPoints: 213 },
  { id: 'kincaid', name: 'Dalton Kincaid', rank: 30, position: 'TE', nflTeam: 'BUF', advp: 20.4, projectedPoints: 224 },
  { id: 'allen', name: 'Josh Allen', rank: 31, position: 'QB', nflTeam: 'BUF', advp: 12.8, projectedPoints: 314 },
  { id: 'swift', name: "D'Andre Swift", rank: 32, position: 'RB', nflTeam: 'CHI', advp: 24.6, projectedPoints: 210 },
  { id: 'lamb', name: 'CeeDee Lamb', rank: 33, position: 'WR', nflTeam: 'DAL', advp: 9.4, projectedPoints: 298 },
  { id: 'murray', name: 'Kyler Murray', rank: 34, position: 'QB', nflTeam: 'ARI', advp: 18.9, projectedPoints: 278 },
  { id: 'sanders-rb', name: 'Miles Sanders', rank: 35, position: 'RB', nflTeam: 'CAR', advp: 27.1, projectedPoints: 198 },
  { id: 'godwin', name: 'Chris Godwin', rank: 36, position: 'WR', nflTeam: 'TB', advp: 25.2, projectedPoints: 208 },
  { id: 'thielen', name: 'Adam Thielen', rank: 37, position: 'WR', nflTeam: 'CAR', advp: 26.8, projectedPoints: 199 },
];

const keeperCandidates: Player[] = [
  { id: 'shough', name: 'Tyler Shough', rank: 999, position: 'QB', nflTeam: 'NO', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
  { id: 'chase-brown', name: 'Chase Brown', rank: 999, position: 'RB', nflTeam: 'CIN', advp: 999, keeperRound: 3, acquisition: 'Drafted Round 3' },
  { id: 'bucky-irving', name: 'Bucky Irving', rank: 999, position: 'RB', nflTeam: 'TB', advp: 999, keeperRound: 2, acquisition: 'Drafted Round 2' },
  { id: 'romeo-doubs', name: 'Romeo Doubs', rank: 999, position: 'WR', nflTeam: 'GB', advp: 999, keeperRound: 7, acquisition: 'Drafted Round 17' },
  { id: 'ja-juan-jennings', name: 'JaJuan Jennings', rank: 999, position: 'WR', nflTeam: 'SF', advp: 999, keeperRound: 6, acquisition: 'Drafted Round 6' },
  { id: 'isaiah-likely', name: 'Isaiah Likely', rank: 999, position: 'TE', nflTeam: 'BAL', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
  { id: 'rico-dowdle', name: 'Rico Dowdle', rank: 999, position: 'RB', nflTeam: 'CAR', advp: 999, keeperRound: 7, acquisition: 'Drafted Round 16' },
  { id: 'travis-etienne', name: 'Travis Etienne Jr.', rank: 999, position: 'RB', nflTeam: 'JAX', advp: 999, keeperRound: 8, acquisition: 'Drafted Round 8' },
  { id: 'tony-pollard', name: 'Tony Pollard', rank: 999, position: 'RB', nflTeam: 'TEN', advp: 999, keeperRound: 7, acquisition: 'Drafted Round 7' },
  { id: 'packers-dst', name: 'Packers D/ST', rank: 999, position: 'D/ST', nflTeam: 'GB', advp: 999, keeperRound: 7, acquisition: 'Drafted Round 14' },
  { id: 'brandon-aubrey', name: 'Brandon Aubrey', rank: 999, position: 'K', nflTeam: 'DAL', advp: 999, keeperRound: 7, acquisition: 'Drafted Round 15' },
  { id: 'davante-adams', name: 'Davante Adams', rank: 999, position: 'WR', nflTeam: 'LAR', advp: 999, keeperRound: 4, acquisition: 'Drafted Round 4' },
  { id: 'jake-elliott', name: 'Jake Elliott', rank: 999, position: 'K', nflTeam: 'PHI', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
  { id: 'kenyan-gainwell', name: 'Kenneth Gainwell', rank: 999, position: 'RB', nflTeam: 'PIT', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
  { id: 'xavier-leggette', name: 'Xavier Legette', rank: 999, position: 'WR', nflTeam: 'CAR', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
  { id: 'mahomes', name: 'Patrick Mahomes', rank: 999, position: 'QB', nflTeam: 'KC', advp: 999, keeperRound: 1, acquisition: 'Drafted Round 1' },
  { id: 'dk-metcalf', name: 'DK Metcalf', rank: 999, position: 'WR', nflTeam: 'PIT', advp: 999, keeperRound: 5, acquisition: 'Drafted Round 5' },
  { id: 'zach-ertz', name: 'Zach Ertz', rank: 999, position: 'TE', nflTeam: 'WAS', advp: 999, keeperRound: 7, acquisition: 'Waiver pickup' },
];

const SUPPORTED_POSITIONS = new Set(['QB', 'RB', 'WR', 'TE', 'K', 'DEF']);

const normalizePlayerName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

const normalizeComparablePlayerName = (name: string) => normalizePlayerName(name)
  .replace(/(?:jr|sr|ii|iii|iv)$/i, '');

const findMatchingPlayer = (players: Player[], player: Pick<Player, 'name' | 'position' | 'nflTeam'>) => {
  const normalizedName = normalizePlayerName(player.name);
  const comparableName = normalizeComparablePlayerName(player.name);

  return players.find((candidate) => normalizePlayerName(candidate.name) === normalizedName)
    ?? players.find((candidate) => normalizeComparablePlayerName(candidate.name) === comparableName
      && candidate.position === player.position
      && candidate.nflTeam === player.nflTeam)
    ?? players.find((candidate) => normalizeComparablePlayerName(candidate.name) === comparableName
      && candidate.position === player.position);
};

const parseMarketRankings = (html: string) => {
  const match = html.match(/"players":(\[[\s\S]*?\]),"(?:count|total_experts|last_updated)/);
  if (!match) return new Map<string, MarketRankingRecord>();

  const records = JSON.parse(match[1]) as MarketRankingRecord[];
  return new Map(records.map((record) => [normalizePlayerName(record.player_name), record]));
};

const getSeedPlayer = (player: SleeperPlayer) => {
  const fullName = player.full_name ?? [player.first_name, player.last_name].filter(Boolean).join(' ');
  const normalizedName = normalizePlayerName(fullName);

  return playersData.find(
    (seed) => normalizePlayerName(seed.name) === normalizedName && seed.nflTeam === player.team
  );
};

const getInjuryRiskFromStatus = (status?: string | null): Player['injuryRisk'] => {
  if (!status) return 'unknown';
  if (['Out', 'IR', 'PUP', 'Doubtful'].includes(status)) return 'high';
  if (['Questionable', 'Doubtful'].includes(status)) return 'medium';
  return 'unknown';
};

const getByeWeek = (nflTeam: string) => NFL_BYE_WEEKS[nflTeam];

const addByeWeeks = (players: Player[]) => players.map((player) => ({
  ...player,
  byeWeek: player.byeWeek ?? getByeWeek(player.nflTeam),
}));

const buildFullPlayerPool = (records: Record<string, SleeperPlayer>, marketRankings = new Map<string, MarketRankingRecord>()): Player[] => {
  return Object.values(records)
    .filter((player) => player.active && player.team && player.position && SUPPORTED_POSITIONS.has(player.position))
    .map((player, index) => {
      const seed = getSeedPlayer(player);
      const fullName = player.full_name ?? [player.first_name, player.last_name].filter(Boolean).join(' ');
      const position = player.position === 'DEF' ? 'D/ST' : (player.position as string);
      const market = marketRankings.get(normalizePlayerName(fullName));

      return {
        id: player.player_id,
        name: fullName,
        rank: market?.rank_ecr ?? player.search_rank ?? seed?.rank ?? index + 1,
        position,
        nflTeam: player.team as string,
        byeWeek: getByeWeek(player.team as string),
        advp: player.search_rank ?? seed?.advp ?? 999,
        marketRank: market?.rank_ecr,
        marketPositionRank: market?.pos_rank,
        projectedPoints: seed?.projectedPoints,
        injuryRisk: seed?.injuryRisk ?? getInjuryRiskFromStatus(player.injury_status),
        injuryNote: seed?.injuryNote ?? (player.injury_status ? `Current status: ${player.injury_status}` : undefined),
        rosterStatus: player.status ?? (player.active ? 'Active' : 'Inactive'),
        depthChartPosition: player.depth_chart_position ?? undefined,
        depthChartOrder: player.depth_chart_order ?? undefined,
        yearsExp: player.years_exp ?? undefined,
        age: player.age ?? undefined,
      };
    })
    .sort((a, b) => a.rank - b.rank);
};

const getPositionPriority = (position: string) => {
  const weights: Record<string, number> = {
    QB: -8,
    RB: 8,
    WR: 18,
    TE: 30,
    K: -20,
    'D/ST': -20,
  };
  return weights[position] ?? 1;
};

const POSITION_TARGETS: Record<string, number> = {
  QB: 1,
  RB: 2,
  WR: 2,
  TE: 2,
};

const INJURY_RISK_PENALTY: Record<NonNullable<Player['injuryRisk']>, number> = {
  low: 0,
  medium: 8,
  high: 20,
  unknown: 0,
};

const getInjuryRiskLabel = (player: Player) => {
  const risk = player.injuryRisk ?? 'unknown';
  return risk.charAt(0).toUpperCase() + risk.slice(1);
};

const getMarketPositionNumber = (player: Player) => {
  const match = player.marketPositionRank?.match(/\d+$/);
  return match ? Number(match[0]) : undefined;
};

const getKeeperPickNumber = (round: number, draftSlot: number) => (
  (round - 1) * 12 + (round % 2 === 1 ? draftSlot : 13 - draftSlot)
);

const getAgeDeclinePenalty = (player: Player) => {
  if (player.age === undefined) return 0;

  const declineStart: Record<string, number> = {
    QB: 32,
    RB: 28,
    WR: 30,
    TE: 31,
  };
  const threshold = declineStart[player.position];
  return threshold === undefined ? 0 : Math.max(0, player.age - threshold) * 5;
};

const getDraftAnalysis = (player: Player, rosterPlayers: Player[], availablePlayers: Player[]) => {
  const draftedAtPosition = rosterPlayers.filter(
    (rosterPlayer) => rosterPlayer.position === player.position
  ).length;
  const positionTarget = POSITION_TARGETS[player.position] ?? 0;
  const rosterNeed = Math.max(0, positionTarget - draftedAtPosition) * 7;
  const positionSaturation = Math.max(0, draftedAtPosition - positionTarget) * 10;
  const nonQuarterbacks = rosterPlayers.filter((rosterPlayer) => rosterPlayer.position !== 'QB').length;
  const tightEndNeeded = !rosterPlayers.some((rosterPlayer) => rosterPlayer.position === 'TE');
  const tightEndAvailable = availablePlayers.some((availablePlayer) => availablePlayer.position === 'TE');
  const eliteTightEndAvailable = availablePlayers.some(
    (availablePlayer) => availablePlayer.position === 'TE' && getMarketPositionNumber(availablePlayer) === 1
  );
  const openRequiredPositions = LEAGUE_SUMMARY.requiredPositions.filter(
    (position) => !rosterPlayers.some((rosterPlayer) => rosterPlayer.position === position)
  );
  const openDraftSlots = LEAGUE_SUMMARY.rosterSpots - rosterPlayers.length;
  const nonKeeperPicks = rosterPlayers.length;
  const earlySkillPositionLock = player.position === 'QB' && nonKeeperPicks < 3 ? -90 : 0;
  const tightEndCapAdjustment = player.position === 'TE'
    && draftedAtPosition >= LEAGUE_SUMMARY.maxTightEnds
    ? -150
    : 0;
  const specialPositionCapAdjustment = (player.position === 'K' && draftedAtPosition >= LEAGUE_SUMMARY.maxKickers)
    || (player.position === 'D/ST' && draftedAtPosition >= LEAGUE_SUMMARY.maxDefenses)
    ? -150
    : 0;
  const quarterbackCapAdjustment = player.position === 'QB'
    && draftedAtPosition >= LEAGUE_SUMMARY.maxQuarterbacks
    ? -150
    : 0;
  const requiredPositionAdjustment = openRequiredPositions.length > 0 && openDraftSlots <= openRequiredPositions.length
    ? (openRequiredPositions.includes(player.position) ? 120 : -120)
    : 0;
  const quarterbackWait = player.position === 'QB'
    ? (draftedAtPosition >= 1 && tightEndNeeded && tightEndAvailable
      ? -80
      : (draftedAtPosition >= 1 ? -24 : (nonQuarterbacks < 3 ? -18 : 0)))
    : 0;
  const eliteTightEndBonus = player.position === 'TE' && getMarketPositionNumber(player) === 1 ? 18 : 0;
  const ageDeclinePenalty = getAgeDeclinePenalty(player);
  const marketDisagreementPenalty = Math.min(
    24,
    Math.max(0, (getMarketPositionNumber(player) ?? 1) - 5) * 2
  );
  const sameTeamStackBonus = player.position === 'QB'
    ? (rosterPlayers.some((rosterPlayer) =>
      (rosterPlayer.position === 'WR' || rosterPlayer.position === 'TE') && rosterPlayer.nflTeam === player.nflTeam
    ) ? 10 : 0)
    : ((player.position === 'WR' || player.position === 'TE') && rosterPlayers.some((rosterPlayer) =>
      rosterPlayer.position === 'QB' && rosterPlayer.nflTeam === player.nflTeam
    ) ? 10 : 0);
  const injuryReplacementBonus = player.depthChartOrder !== undefined && player.depthChartOrder > 1
    ? availablePlayers
      .filter((availablePlayer) => availablePlayer.id !== player.id
        && availablePlayer.nflTeam === player.nflTeam
        && availablePlayer.position === player.position
        && availablePlayer.depthChartOrder === 1)
      .reduce((bonus, starter) => Math.max(
        bonus,
        starter.injuryRisk === 'high' ? 14 : starter.injuryRisk === 'medium' ? 7 : 0
      ), 0)
    : 0;
  const skillPositionChokeHold = player.position !== 'TE'
    && (player.position === 'RB' || player.position === 'WR')
    && draftedAtPosition >= 2
    && tightEndNeeded
    && eliteTightEndAvailable
    ? -75
    : 0;
  const marketRankValue = Math.max(0, 120 - player.rank) * 0.9;
  const marketPosition = getMarketPositionNumber(player) ?? 99;
  const positionMarketValue = Math.max(0, 36 - marketPosition) * 1.5;
  const replacementValue = Math.max(0, 36 - marketPosition) * 2;
  const rankValue = marketRankValue;
  const projectedValue = positionMarketValue;
  const adpValue = 0;
  const injuryPenalty = INJURY_RISK_PENALTY[player.injuryRisk ?? 'unknown'];

  const replacementScore = replacementValue * 0.65;
  const positionScore = getPositionPriority(player.position);
  const total = Math.round(
    rankValue + projectedValue + replacementScore + adpValue + positionScore + rosterNeed - positionSaturation + quarterbackWait + eliteTightEndBonus + skillPositionChokeHold + requiredPositionAdjustment + quarterbackCapAdjustment + earlySkillPositionLock + tightEndCapAdjustment + specialPositionCapAdjustment + sameTeamStackBonus + injuryReplacementBonus - injuryPenalty - ageDeclinePenalty - marketDisagreementPenalty
  );

  return {
    score: total,
    scoreBreakdown: [
      { label: 'Market value', value: Math.round(rankValue) },
      { label: 'Live market production proxy', value: Math.round(projectedValue) },
      { label: 'Live replacement value', value: Math.round(replacementScore) },
      { label: 'Legacy ADP value', value: Math.round(adpValue) },
      { label: 'Position value', value: Math.round(positionScore) },
      { label: 'Roster need', value: Math.round(rosterNeed) },
      { label: 'Position saturation', value: Math.round(-positionSaturation) },
      { label: 'QB opportunity cost', value: Math.round(quarterbackWait) },
      { label: 'TE1 premium', value: Math.round(eliteTightEndBonus) },
      { label: 'RB/WR3 choke hold', value: Math.round(skillPositionChokeHold) },
      { label: 'Roster requirement', value: Math.round(requiredPositionAdjustment) },
      { label: 'QB cap', value: Math.round(quarterbackCapAdjustment) },
      { label: 'Early QB lock', value: Math.round(earlySkillPositionLock) },
      { label: 'TE cap', value: Math.round(tightEndCapAdjustment) },
      { label: 'K/DST cap', value: Math.round(specialPositionCapAdjustment) },
      { label: 'QB/skill stack', value: Math.round(sameTeamStackBonus) },
      { label: 'Injury replacement value', value: Math.round(injuryReplacementBonus) },
      { label: 'Age decline', value: Math.round(-ageDeclinePenalty) },
      { label: 'Market disagreement', value: Math.round(-marketDisagreementPenalty) },
      { label: 'Injury risk', value: Math.round(-injuryPenalty) },
    ],
  };
};

const addPositionRanks = (players: Player[]) => {
  const ranksById = new Map<string, number>();
  const positions = Array.from(new Set(players.map((player) => player.position)));

  positions.forEach((position) => {
    players
      .filter((player) => player.position === position)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.rank - b.rank)
      .forEach((player, index) => ranksById.set(player.id, index + 1));
  });

  return players.map((player) => ({
    ...player,
    positionRank: ranksById.get(player.id),
  }));
};

const buildStablePositionRanks = (players: Player[]) => {
  const scoredPlayers = addPositionRanks(players.map((player) => ({
    ...player,
    ...getDraftAnalysis(player, [], players),
  })));
  return scoredPlayers.reduce<Record<string, number>>((ranks, player) => {
    ranks[player.id] = player.positionRank ?? 0;
    return ranks;
  }, {});
};

const addContinuousMarketRanks = (players: Player[]) => {
  return [...players]
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .map((player, index) => ({
      ...player,
      rank: index + 1,
    }));
};

const addMarketPositionRanks = (players: Player[]) => {
  const positionCounts: Record<string, number> = {};

  return players.map((player) => {
    const nextRank = (positionCounts[player.position] ?? 0) + 1;
    positionCounts[player.position] = nextRank;

    return {
      ...player,
      marketPositionRank: `${player.position}${nextRank}`,
    };
  });
};

const getRecommendationReason = (player: Player, rosterPlayers: Player[], availablePlayers: Player[]) => {
  const draftedAtPosition = rosterPlayers.filter(
    (rosterPlayer) => rosterPlayer.position === player.position
  ).length;
  const positionTarget = POSITION_TARGETS[player.position] ?? 0;
  const eliteTightEndAvailable = availablePlayers.some(
    (availablePlayer) => availablePlayer.position === 'TE' && getMarketPositionNumber(availablePlayer) === 1
  );
  const openRequiredPositions = LEAGUE_SUMMARY.requiredPositions.filter(
    (position) => !rosterPlayers.some((rosterPlayer) => rosterPlayer.position === position)
  );
  const openDraftSlots = LEAGUE_SUMMARY.rosterSpots - rosterPlayers.length;

  if (openRequiredPositions.length > 0 && openDraftSlots <= openRequiredPositions.length) {
    if (openRequiredPositions.includes(player.position)) return `Required ${player.position} slot`;
    return `Must fill ${openRequiredPositions.join(' and ')} before more depth`;
  }
  if (player.position === 'QB' && draftedAtPosition >= LEAGUE_SUMMARY.maxQuarterbacks) {
    return 'QB limit reached';
  }
  if (player.position === 'TE' && draftedAtPosition >= LEAGUE_SUMMARY.maxTightEnds) {
    return 'TE limit reached';
  }
  if (player.position === 'K' && draftedAtPosition >= LEAGUE_SUMMARY.maxKickers) return 'K limit reached';
  if (player.position === 'D/ST' && draftedAtPosition >= LEAGUE_SUMMARY.maxDefenses) return 'D/ST limit reached';
  if (player.position === 'QB' && rosterPlayers.length < 3) {
    return 'Build RB/WR foundation before QB';
  }

  if (player.position === 'QB' && draftedAtPosition >= 1 && !rosterPlayers.some((rosterPlayer) => rosterPlayer.position === 'TE')) {
    return 'Wait on QB2 until TE premium is addressed';
  }
  if ((player.position === 'RB' || player.position === 'WR') && draftedAtPosition >= 2
    && !rosterPlayers.some((rosterPlayer) => rosterPlayer.position === 'TE')
    && eliteTightEndAvailable) {
    return 'Wait on RB3/WR3 until elite TE1 is addressed';
  }
  if (player.position === 'QB' && rosterPlayers.filter((rosterPlayer) => rosterPlayer.position !== 'QB').length < 3) {
    return 'Wait on QB; protect scarce RB/WR value';
  }
  if (player.injuryRisk === 'high') return `High injury risk; ${player.injuryNote ?? 'discounted for availability'}`;
  if (player.injuryRisk === 'medium') return 'Moderate injury risk; slight value discount';
  if (draftedAtPosition < positionTarget) {
    return `${player.position} starter need`;
  }
  if (player.position === 'TE' && player.rank <= 15) return 'TE premium value';
  if (player.position === 'RB' && player.rank <= 20) return 'RB value window';
  if (player.position === 'WR' && player.rank <= 15) return 'WR value window';
  if (player.position === 'QB' && player.rank <= 12) return 'QB starter value';
  return 'Best available board value';
};

const isByeWeekCompatible = (candidate: Player, rosterPlayers: Player[], playerPool: Player[]) => {
  if (!candidate.byeWeek || !['QB', 'RB', 'WR'].includes(candidate.position)) return true;

  const matchingRosterPlayers = rosterPlayers.filter((rosterPlayer) => {
    const byeWeek = rosterPlayer.byeWeek
      ?? findMatchingPlayer(playerPool, rosterPlayer)?.byeWeek;
    return byeWeek === candidate.byeWeek;
  });

  if (candidate.position === 'QB') {
    return !matchingRosterPlayers.some((rosterPlayer) => rosterPlayer.position === 'QB');
  }

  return matchingRosterPlayers.filter(
    (rosterPlayer) => rosterPlayer.position === 'RB' || rosterPlayer.position === 'WR'
  ).length < 2;
};

const getKeeperRound = (player: Player, existingKeepers: Player[]) => {
  const draftedRound = player.acquisition?.match(/^Drafted Round (\d+)$/)?.[1];
  const originalRound = draftedRound ? Number(draftedRound) : undefined;

  if (originalRound !== undefined && originalRound <= 8) return originalRound;

  const occupiedRounds = new Set(existingKeepers.map((keeper) => keeper.keeperRound));
  return [8, 7].find((round) => !occupiedRounds.has(round)) ?? 7;
};

const normalizeKeeperRounds = (keepers: Player[]) => {
  const occupiedRounds = new Set<number>();

  return keepers.map((keeper) => {
    const originalRound = keeper.acquisition?.match(/^Drafted Round (\d+)$/)?.[1];
    const originalCost = originalRound ? Number(originalRound) : undefined;
    const preferredRound = originalCost !== undefined && originalCost <= 8 ? originalCost : keeper.keeperRound;
    const keeperRound = preferredRound !== undefined && !occupiedRounds.has(preferredRound)
      ? preferredRound
      : [8, 7].find((round) => !occupiedRounds.has(round)) ?? preferredRound ?? 7;

    occupiedRounds.add(keeperRound);
    return { ...keeper, keeperRound };
  });
};

const App: React.FC = () => {
  const [keepers, setKeepers] = useState<Player[]>(savedDraftState?.keepers ?? []);
  const [playerPool, setPlayerPool] = useState<Player[]>(() => addByeWeeks(playersData));
  const [, setAvailablePlayers] = useState<Player[]>(() => addByeWeeks(playersData));
  const [draftedPlayers, setDraftedPlayers] = useState<Player[]>(savedDraftState?.draftedPlayers ?? []);
  const [removedPlayerIds, setRemovedPlayerIds] = useState<string[]>(savedDraftState?.removedPlayerIds ?? []);
  const [teamAssignments, setTeamAssignments] = useState<Record<string, { team: string; isKeeper: boolean; draftRound: number; keeperRound?: number }>>(savedDraftState?.teamAssignments ?? {});
  const [removedMockPlayerNames, setRemovedMockPlayerNames] = useState<string[]>(savedDraftState?.removedMockPlayerNames ?? []);
  const [confirmedMockKeeperNames, setConfirmedMockKeeperNames] = useState<string[]>(savedDraftState?.confirmedMockKeeperNames ?? []);
  const [selectedMockRound, setSelectedMockRound] = useState<number | undefined>(savedDraftState?.selectedMockRound);
  const [currentMockPick, setCurrentMockPick] = useState(savedDraftState?.currentMockPick ?? 0);
  const [lockedDraft, setLockedDraft] = useState<LockedDraft | undefined>(savedDraftState?.lockedDraft);
  const [showLockedDraft, setShowLockedDraft] = useState(false);
  const [countdownNow, setCountdownNow] = useState(() => Date.now());
  const hasLoadedLiveData = useRef(false);
  const [autoDraftAfterPick, setAutoDraftAfterPick] = useState(false);
  const [dataStatus, setDataStatus] = useState('Loading full NFL player database...');
  const [keeperPickerOpen, setKeeperPickerOpen] = useState(savedDraftState?.keeperPickerOpen ?? true);
  const [poolHeight, setPoolHeight] = useState<number>();
  const [stablePositionRanks, setStablePositionRanks] = useState<Record<string, number>>(
    () => buildStablePositionRanks(addByeWeeks(playersData))
  );

  useEffect(() => {
    const stateToSave: SavedDraftState = {
      keepers,
      draftedPlayers,
      removedPlayerIds,
      keeperPickerOpen,
      teamAssignments,
      removedMockPlayerNames,
      confirmedMockKeeperNames,
      selectedMockRound,
      currentMockPick,
      lockedDraft,
    };
    localStorage.setItem(DRAFT_STATE_KEY, JSON.stringify(stateToSave));
  }, [confirmedMockKeeperNames, currentMockPick, draftedPlayers, keeperPickerOpen, keepers, lockedDraft, removedPlayerIds, removedMockPlayerNames, selectedMockRound, teamAssignments]);

  useEffect(() => {
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const updatePoolHeight = () => {
      const playerPool = document.querySelector('.left-panel .player-remover');
      const draftBoard = document.querySelector('.right-panel .draft-board');

      if (playerPool && draftBoard) {
        const playerPoolTop = playerPool.getBoundingClientRect().top;
        const draftBoardBottom = draftBoard.getBoundingClientRect().bottom;
        setPoolHeight(Math.max(0, draftBoardBottom - playerPoolTop));
      }
    };

    updatePoolHeight();
    const observer = new ResizeObserver(updatePoolHeight);
    const rightPanel = document.querySelector('.right-panel');
    if (rightPanel) observer.observe(rightPanel);

    window.addEventListener('resize', updatePoolHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePoolHeight);
    };
  }, [keeperPickerOpen, keepers.length]);

  useEffect(() => {
    const refreshLiveData = () => Promise.all([
      fetch('https://api.sleeper.app/v1/players/nfl').then((response) => {
        if (!response.ok) throw new Error(`Player database request failed: ${response.status}`);
        return response.json() as Promise<Record<string, SleeperPlayer>>;
      }),
      window.fantasyDraftAPI?.fetchMarketRankings().then(parseMarketRankings) ?? Promise.resolve(new Map<string, MarketRankingRecord>()),
    ])
      .then(([records, marketRankings]) => {
        const fullPlayerPool = addMarketPositionRanks(
          addContinuousMarketRanks(buildFullPlayerPool(records, marketRankings))
        );
        if (fullPlayerPool.length > 0) {
          setPlayerPool(fullPlayerPool);
          setStablePositionRanks(buildStablePositionRanks(fullPlayerPool));
          if (!hasLoadedLiveData.current) {
            const unavailableNames = new Set(
              [...(savedDraftState?.keepers ?? []), ...(savedDraftState?.draftedPlayers ?? [])]
                .map((player) => normalizePlayerName(player.name))
            );
            setAvailablePlayers(fullPlayerPool.filter(
              (player) => !unavailableNames.has(normalizePlayerName(player.name)) && !(savedDraftState?.removedPlayerIds ?? []).includes(player.id)
            ));
            hasLoadedLiveData.current = true;
          } else {
            setAvailablePlayers((current) => {
              const availableNames = new Set(current.map((player) => normalizePlayerName(player.name)));
              return fullPlayerPool.filter((player) => availableNames.has(normalizePlayerName(player.name)));
            });
          }
          setDataStatus(`${fullPlayerPool.length} players + live ranks/status refreshed`);
        } else {
          setDataStatus('Using saved player list');
        }
      })
      .catch(() => {
        setDataStatus('Offline: using saved player list');
      });
    refreshLiveData();
    const refreshTimer = window.setInterval(refreshLiveData, 5 * 60 * 1000);
    return () => window.clearInterval(refreshTimer);
  }, []);

  const remainingPlayers = useMemo(() => {
    const keeperIds = keepers.map((keeper) => keeper.id);
    const draftedIds = draftedPlayers.map((player) => player.id);
    const assignedPlayerIds = Object.keys(teamAssignments);
    const assignedPlayerNames = new Set(
      assignedPlayerIds
        .map((playerId) => playerPool.find((player) => player.id === playerId))
        .filter((player): player is Player => Boolean(player))
        .map((player) => normalizePlayerName(player.name))
    );
    const defaultMockKeeperNames = new Set(
      DEFAULT_TEAM_WATCH.flatMap((team) => {
        const teamKeepers = team.name === 'Kacee' && keepers.length > 0
          ? keepers.map((keeper) => ({ name: keeper.name, round: keeper.keeperRound ?? 8 }))
          : (CONFIRMED_KEEPERS[team.name] ?? team.keepers);
        return teamKeepers
          .filter((keeper) => {
            if (removedMockPlayerNames.includes(keeper.name)) return false;
            const keeperRound = Math.min(8, keeper.round);
            return !Object.values(teamAssignments).some(
              (assignment) => assignment.team === team.name
                && assignment.draftRound === keeperRound
            );
          })
          .map((keeper) => normalizePlayerName(keeper.name));
      })
    );

    return playerPool.filter(
      (player) => !keeperIds.includes(player.id)
        && !draftedIds.includes(player.id)
        && !assignedPlayerIds.includes(player.id)
        && !assignedPlayerNames.has(normalizePlayerName(player.name))
        && !defaultMockKeeperNames.has(normalizePlayerName(player.name))
        && !removedPlayerIds.includes(player.id)
    );
  }, [draftedPlayers, keepers, playerPool, removedMockPlayerNames, removedPlayerIds, teamAssignments]);

  const scoredRemainingPlayers = useMemo(() => {
    const rosterPlayers = [...keepers, ...draftedPlayers];

    return remainingPlayers.map((player) => ({
      ...player,
      ...getDraftAnalysis(player, rosterPlayers, remainingPlayers),
      positionRank: stablePositionRanks[player.id] ?? player.positionRank,
    }));
  }, [draftedPlayers, keepers, remainingPlayers, stablePositionRanks]);

  const teamRosters = useMemo(() => {
    const rosterMap: Record<string, Player[]> = {};
    const teams = DEFAULT_TEAM_WATCH.map((team) => team.name);

    teams.forEach((teamName) => {
      if (teamName === 'Kacee') {
        const seenNames = new Set<string>();
        const kaceeAssignments = Object.entries(teamAssignments)
          .filter(([, assignment]) => assignment.team === 'Kacee')
          .map(([playerId]) => playerPool.find((player) => player.id === playerId))
          .filter((player): player is Player => Boolean(player));

        rosterMap[teamName] = [...keepers, ...draftedPlayers, ...kaceeAssignments].filter((player) => {
          const normalizedName = normalizePlayerName(player.name);
          if (seenNames.has(normalizedName)) return false;
          seenNames.add(normalizedName);
          return true;
        });
        return;
      }

      const teamDefaults = CONFIRMED_KEEPERS[teamName]
        ?? DEFAULT_TEAM_WATCH.find((team) => team.name === teamName)?.keepers
        ?? [];
      const teamKeepers = teamDefaults;
      const players: Player[] = [];

      for (let round = 1; round <= 17; round += 1) {
        const assignmentEntry = Object.entries(teamAssignments).find(
          ([, assignment]) => assignment.team === teamName && assignment.draftRound === round
        );
        const assignedPlayer = assignmentEntry
          ? playerPool.find((player) => player.id === assignmentEntry[0])
          : undefined;
        const defaultKeeper = teamKeepers.find(
          (keeper) => Math.min(8, keeper.round) === round && !removedMockPlayerNames.includes(keeper.name)
        );
        const defaultPlayer = defaultKeeper
          ? playerPool.find((player) => normalizePlayerName(player.name) === normalizePlayerName(defaultKeeper.name)) ?? (
            teamName === 'Kacee'
              ? keepers.find((keeper) => normalizePlayerName(keeper.name) === normalizePlayerName(defaultKeeper.name))
              : {
                id: `${teamName}-${defaultKeeper.name}`,
                name: defaultKeeper.name,
                rank: 999,
                position: defaultKeeper.position,
                nflTeam: '',
                advp: 999,
              }
          )
          : undefined;
        const player = assignedPlayer ?? defaultPlayer;

        if (player && !players.some((rostered) => normalizePlayerName(rostered.name) === normalizePlayerName(player.name))) {
          players.push(player);
        }
      }

      rosterMap[teamName] = players;
    });

    return Object.entries(rosterMap).map(([owner, players]) => {
      const seenNames = new Set<string>();
      const uniquePlayers = players.filter((player) => {
        const normalizedName = normalizePlayerName(player.name);
        if (seenNames.has(normalizedName)) return false;
        seenNames.add(normalizedName);
        return true;
      });

      return { owner, players: uniquePlayers };
    });
  }, [draftedPlayers, keepers, playerPool, removedMockPlayerNames, teamAssignments]);

  const rankedKeeperCandidates = useMemo(() => {
    return keeperCandidates.map((candidate) => {
      const matchingPlayer = findMatchingPlayer(playerPool, candidate);
      const analysis = matchingPlayer
        ? getDraftAnalysis(matchingPlayer, [], playerPool)
        : undefined;

      return {
        ...candidate,
        ...matchingPlayer,
        keeperRound: candidate.keeperRound,
        acquisition: candidate.acquisition,
        score: analysis?.score,
        positionRank: matchingPlayer ? stablePositionRanks[matchingPlayer.id] : undefined,
        scoreBreakdown: analysis?.scoreBreakdown,
      };
    });
  }, [playerPool, stablePositionRanks]);

  const keeperRatings = useMemo(() => {
    const boardKeepers = DEFAULT_TEAM_WATCH.flatMap((team) => {
      const teamKeepers = team.name === 'Kacee' && keepers.length > 0
        ? keepers.map((keeper) => ({
          name: keeper.name,
          position: keeper.position,
          round: keeper.keeperRound ?? 8,
        }))
        : (CONFIRMED_KEEPERS[team.name] ?? team.keepers);

      return teamKeepers
        .filter((keeper) => !removedMockPlayerNames.includes(keeper.name))
        .map((keeper) => ({ ...keeper, team: team.name, round: Math.min(keeper.round, 8) }));
    });

    Object.entries(teamAssignments)
      .filter(([, assignment]) => assignment.isKeeper)
      .forEach(([playerId, assignment]) => {
        const player = playerPool.find((candidate) => candidate.id === playerId);
        if (!player || boardKeepers.some((keeper) => keeper.team === assignment.team
          && normalizePlayerName(keeper.name) === normalizePlayerName(player.name))) return;

        boardKeepers.push({
          name: player.name,
          position: player.position,
          team: assignment.team,
          round: Math.min(assignment.keeperRound ?? assignment.draftRound, 8),
        });
      });

    const valuedKeepers = boardKeepers.map((keeper) => {
      const player = playerPool.find(
        (candidate) => normalizePlayerName(candidate.name) === normalizePlayerName(keeper.name)
      );
      const marketRank = player?.marketRank ?? player?.rank;
      const draftPick = getKeeperPickNumber(keeper.round, DRAFT_SLOTS[keeper.team]);
      const value = marketRank === undefined ? Number.NEGATIVE_INFINITY : draftPick - marketRank;

      return { keeper, value };
    }).sort((a, b) => b.value - a.value || a.keeper.name.localeCompare(b.keeper.name));

    return valuedKeepers.reduce<Record<string, { rank: number; label: string; value: number }>>(
      (ratings, { keeper, value }, index) => {
        ratings[normalizePlayerName(keeper.name)] = {
          rank: index + 1,
          label: Number.isFinite(value)
            ? `${value >= 0 ? '+' : ''}${value} picks vs market`
            : 'Market rank unavailable',
          value,
        };
        return ratings;
      },
      {}
    );
  }, [keepers, playerPool, removedMockPlayerNames, teamAssignments]);

  const rankedRecommendations = useMemo(() => {
    const rosterPlayers = [...keepers, ...draftedPlayers];
    const selectedKeeperNames = new Set(
      keepers.map((keeper) => normalizeComparablePlayerName(keeper.name))
    );
    const recommendationCards = scoredRemainingPlayers
      .filter((player) => !selectedKeeperNames.has(normalizeComparablePlayerName(player.name))
        && isByeWeekCompatible(player, rosterPlayers, playerPool))
      .map((player) => ({
        ...player,
        reason: `${getRecommendationReason(player, rosterPlayers, scoredRemainingPlayers)} · Injury: ${getInjuryRiskLabel(player)}`,
      }))
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 10);

    return recommendationCards;
  }, [draftedPlayers, keepers, playerPool, scoredRemainingPlayers]);


  const handleAddKeeper = (player: Player) => {
    if (keepers.length >= LEAGUE_SUMMARY.keepers) {
      return;
    }
    if (!keepers.some((keeper) => keeper.id === player.id)) {
      setRemovedMockPlayerNames((current) => current.filter(
        (name) => normalizePlayerName(name) !== normalizePlayerName(player.name)
      ));
      const livePlayer = findMatchingPlayer(playerPool, player);
      const keeperToAdd = livePlayer
        ? {
          ...livePlayer,
          keeperRound: getKeeperRound(player, keepers),
          acquisition: player.acquisition,
        }
        : { ...player, keeperRound: getKeeperRound(player, keepers) };

      setAvailablePlayers((current) => current.filter(
        (availablePlayer) => normalizePlayerName(availablePlayer.name) !== normalizePlayerName(player.name)
      ));
      setKeepers((current) => {
        const nextKeepers = [...current, keeperToAdd];
        if (nextKeepers.length >= LEAGUE_SUMMARY.keepers) {
          setKeeperPickerOpen(false);
        }
        return nextKeepers;
      });
    }
  };

  const handleRemoveKeeper = (playerId: string) => {
    setKeepers((current) => {
      const removedKeeper = current.find((keeper) => keeper.id === playerId);

      if (removedKeeper && !draftedPlayers.some((player) => player.id === removedKeeper.id)) {
        setAvailablePlayers((available) => {
          if (available.some((player) => player.id === removedKeeper.id)) return available;
          const restoredPlayer = playerPool.find((player) => player.id === removedKeeper.id) ?? removedKeeper;
          return [...available, restoredPlayer].sort((a, b) => a.rank - b.rank);
        });
      }

      return current.filter((keeper) => keeper.id !== playerId);
    });
  };

  const handleAssignTeam = (playerId: string, assignment: { team: string; isKeeper: boolean; draftRound: number; keeperRound?: number }) => {
    const assignedPlayer = playerPool.find((player) => player.id === playerId);
    if (!assignedPlayer) return;

    if (assignment.team === 'Kacee' && assignment.isKeeper) {
      const existingKeeper = keepers.find((keeper) => keeper.id === playerId);
      if (!existingKeeper && keepers.length >= LEAGUE_SUMMARY.keepers) {
        const keeperNames = keepers.map((keeper) => keeper.name).join(', ');
        const replacementName = window.prompt(`You already have ${LEAGUE_SUMMARY.keepers} keepers. Which keeper should be removed? Enter one of: ${keeperNames}`);
        const keeperToRemove = keepers.find(
          (keeper) => normalizePlayerName(keeper.name) === normalizePlayerName(replacementName ?? '')
        );

        if (!keeperToRemove) {
          window.alert('Keeper replacement cancelled. Enter an exact keeper name next time.');
          return;
        }

        setKeepers((current) => current.filter((keeper) => keeper.id !== keeperToRemove.id));
        setAvailablePlayers((current) => current.some((player) => player.id === keeperToRemove.id)
          ? current
          : [...current, keeperToRemove].sort((a, b) => a.rank - b.rank));
      }

      const keeperToAdd = {
        ...assignedPlayer,
        keeperRound: Math.min(8, assignment.keeperRound ?? assignment.draftRound),
      };
      setKeepers((current) => [
        ...current.filter((keeper) => keeper.id !== playerId),
        keeperToAdd,
      ].slice(-LEAGUE_SUMMARY.keepers));
    }

    const previousAssignment = teamAssignments[playerId];
    const replacedAssignment = Object.entries(teamAssignments).find(
      ([existingPlayerId, value]) => existingPlayerId !== playerId
        && value.team === assignment.team
        && value.draftRound === assignment.draftRound
    );

    if (replacedAssignment) {
      const replacedPlayer = playerPool.find((player) => player.id === replacedAssignment[0]);
      if (replacedPlayer && !draftedPlayers.some((player) => player.id === replacedPlayer.id)) {
        setAvailablePlayers((current) => current.some((player) => player.id === replacedPlayer.id)
          ? current
          : [...current, replacedPlayer].sort((a, b) => a.rank - b.rank));
      }
    }

    if (assignment.isKeeper) {
      const teamDefaultKeepers = CONFIRMED_KEEPERS[assignment.team]
        ?? DEFAULT_TEAM_WATCH.find((team) => team.name === assignment.team)?.keepers
        ?? [];
      const displacedDefault = teamDefaultKeepers.find(
        (keeper) => Math.min(8, keeper.round) === Math.min(8, assignment.keeperRound ?? assignment.draftRound)
      ) ?? teamDefaultKeepers[0];
      const displacedAssignment = Object.entries(teamAssignments).find(
        ([, value]) => value.team === assignment.team && value.isKeeper && value.keeperRound === assignment.keeperRound
      );
      const displacedName = displacedAssignment
        ? playerPool.find((player) => player.id === displacedAssignment[0])?.name
        : displacedDefault?.name;

      if (displacedName && normalizePlayerName(displacedName) !== normalizePlayerName(assignedPlayer?.name ?? '')) {
        const displacedPlayer = playerPool.find(
          (player) => normalizePlayerName(player.name) === normalizePlayerName(displacedName)
        );
        if (displacedPlayer && !draftedPlayers.some((player) => player.id === displacedPlayer.id)) {
          setAvailablePlayers((current) => current.some((player) => player.id === displacedPlayer.id)
            ? current
            : [...current, displacedPlayer].sort((a, b) => a.rank - b.rank));
        }
      }
    }

    setTeamAssignments((current) => {
      const next = { ...current };
      if (replacedAssignment) delete next[replacedAssignment[0]];
      next[playerId] = assignment;
      return next;
    });
    setAvailablePlayers((current) => current.filter(
      (player) => player.id !== playerId
        && normalizePlayerName(player.name) !== normalizePlayerName(assignedPlayer?.name ?? '')
    ));
    setRemovedPlayerIds((current) => current.filter((id) => id !== playerId));

    if (previousAssignment && !assignment.isKeeper) {
      setAvailablePlayers((current) => current.filter((player) => player.id !== playerId));
    }
  };

  const handleRemoveMockPlayer = (playerName: string) => {
    const normalizedName = normalizePlayerName(playerName);
    const player = playerPool.find((candidate) => normalizePlayerName(candidate.name) === normalizedName);

    setRemovedMockPlayerNames((current) => current.includes(playerName) ? current : [...current, playerName]);
    setTeamAssignments((current) => Object.fromEntries(
      Object.entries(current).filter(([playerId]) => playerId !== player?.id)
    ));
    setKeepers((current) => current.filter((keeper) => normalizePlayerName(keeper.name) !== normalizedName));

    if (player && !draftedPlayers.some((drafted) => drafted.id === player.id)) {
      setAvailablePlayers((current) => current.some((available) => available.id === player.id)
        ? current
        : [...current, player].sort((a, b) => a.rank - b.rank));
      setRemovedPlayerIds((current) => current.filter((id) => id !== player.id));
    }
  };

  const handleConfirmKeeper = (playerName: string) => {
    setConfirmedMockKeeperNames((current) => current.includes(playerName) ? current : [...current, playerName]);
  };

  const getKaceeDraftRound = () => {
    if (selectedMockRound) return selectedMockRound;
    const occupiedRounds = new Set([
      ...keepers.map((keeper) => Math.min(8, keeper.keeperRound ?? 8)),
      ...Object.values(teamAssignments)
        .filter((assignment) => assignment.team === 'Kacee')
        .map((assignment) => assignment.draftRound),
    ]);
    return Array.from({ length: 17 }, (_, index) => index + 1).find((round) => !occupiedRounds.has(round)) ?? 17;
  };

  const getPickNumber = (round: number, teamSlot: number) => (
    (round - 1) * 12 + (round % 2 === 1 ? teamSlot : 13 - teamSlot)
  );

  const handleSelectMockRound = (round: number) => {
    setSelectedMockRound(round);
  };

  const handleAutoDraftToTurn = () => {
    const teamOrder = ['Sam', 'Greg', 'Scott', 'Brian', 'Rob', 'Chris', 'BFG', 'Kacee', 'Justin', 'Tyler', 'Spencer', 'Denis'];
    const nextAssignments = { ...teamAssignments };
    const usedPlayerIds = new Set(Object.keys(nextAssignments));
    const ourCandidates = [...scoredRemainingPlayers].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const marketCandidates = [...scoredRemainingPlayers].sort((a, b) => a.rank - b.rank);
    const teamPositionCounts: Record<string, Record<string, number>> = {};

    DEFAULT_TEAM_WATCH.forEach((team) => {
      teamPositionCounts[team.name] = {};
      const keepersForTeam = team.name === 'Kacee' && keepers.length > 0
        ? keepers.map((keeper) => ({ position: keeper.position }))
        : (CONFIRMED_KEEPERS[team.name] ?? team.keepers).map((keeper) => ({ position: keeper.position }));
      keepersForTeam.forEach((keeper) => {
        teamPositionCounts[team.name][keeper.position] = (teamPositionCounts[team.name][keeper.position] ?? 0) + 1;
      });
    });
    Object.values(nextAssignments).forEach((assignment) => {
      const player = playerPool.find((candidate) => candidate.id === Object.keys(nextAssignments).find((id) => nextAssignments[id] === assignment));
      if (player) {
        teamPositionCounts[assignment.team][player.position] = (teamPositionCounts[assignment.team][player.position] ?? 0) + 1;
      }
    });
    const occupied = (team: string, round: number) => {
      if (team === 'Kacee') {
        return keepers.some((keeper) => Math.min(8, keeper.keeperRound ?? 8) === round)
          || Object.values(nextAssignments).some((assignment) => assignment.team === team && assignment.draftRound === round);
      }
      const teamKeepers = CONFIRMED_KEEPERS[team]
        ?? DEFAULT_TEAM_WATCH.find((entry) => entry.name === team)?.keepers
        ?? [];
      return teamKeepers.some((keeper) => !removedMockPlayerNames.includes(keeper.name)
          && Math.min(8, keeper.round) === round)
        || Object.values(nextAssignments).some((assignment) => assignment.team === team && assignment.draftRound === round);
    };

    const kaceeRounds = Object.values(teamAssignments)
      .filter((assignment) => assignment.team === 'Kacee' && !assignment.isKeeper)
      .map((assignment) => assignment.draftRound);
    const highestKaceePick = kaceeRounds.length > 0
      ? Math.max(...kaceeRounds.map((round) => getPickNumber(round, 8)))
      : 0;
    const startingPick = Math.max(currentMockPick, highestKaceePick);
    let lastCompletedPick = startingPick;

    for (let pick = 1; pick <= 17 * 12; pick += 1) {
      const round = Math.floor((pick - 1) / 12) + 1;
      const slot = round % 2 === 1 ? ((pick - 1) % 12) + 1 : 12 - ((pick - 1) % 12);
      const team = teamOrder[slot - 1];

      if (team === 'Kacee' && pick > startingPick && !occupied(team, round)) {
        setSelectedMockRound(round);
        setCurrentMockPick(pick - 1);
        break;
      }
      if (team === 'Kacee' || occupied(team, round)) continue;

      const candidatePool = team === 'Kacee' ? ourCandidates : marketCandidates;
      const teamCounts = teamPositionCounts[team];
      const teamRosterCount = Object.values(teamCounts).reduce((total, count) => total + count, 0);
      const missingRequiredPositions = LEAGUE_SUMMARY.requiredPositions.filter(
        (position) => (teamCounts[position] ?? 0) === 0
      );
      const slotsRemainingAfterPick = LEAGUE_SUMMARY.rosterSpots - teamRosterCount - 1;
      const candidate = candidatePool.find((player) => {
        if (usedPlayerIds.has(player.id)) return false;
        if (player.position === 'TE' && (teamCounts.TE ?? 0) >= LEAGUE_SUMMARY.maxTightEnds) return false;
        if (player.position === 'QB' && (teamCounts.QB ?? 0) >= LEAGUE_SUMMARY.maxQuarterbacks) return false;
        if (player.position === 'K' && (teamCounts.K ?? 0) >= LEAGUE_SUMMARY.maxKickers) return false;
        if (player.position === 'D/ST' && (teamCounts['D/ST'] ?? 0) >= LEAGUE_SUMMARY.maxDefenses) return false;
        if (player.position === 'QB' && teamRosterCount < 3) return false;
        if (missingRequiredPositions.length > slotsRemainingAfterPick
          && !missingRequiredPositions.includes(player.position)) return false;
        return true;
      }) ?? (team === 'Kacee'
        ? undefined
        : marketCandidates.find((player) => !usedPlayerIds.has(player.id)
          && (player.position === 'RB' || player.position === 'WR')
          && !(missingRequiredPositions.length > slotsRemainingAfterPick)));
      if (!candidate) {
        lastCompletedPick = pick;
        continue;
      }
      usedPlayerIds.add(candidate.id);
      nextAssignments[candidate.id] = { team, isKeeper: false, draftRound: round };
      teamCounts[candidate.position] = (teamCounts[candidate.position] ?? 0) + 1;
      lastCompletedPick = pick;
    }

    setTeamAssignments(nextAssignments);
    setCurrentMockPick(lastCompletedPick);
    const assignedIds = new Set(Object.keys(nextAssignments));
    setAvailablePlayers((current) => current.filter((player) => !assignedIds.has(player.id)));
  };

  useEffect(() => {
    if (!autoDraftAfterPick) return;
    setAutoDraftAfterPick(false);
    handleAutoDraftToTurn();
  }, [autoDraftAfterPick, draftedPlayers.length, handleAutoDraftToTurn, teamAssignments]);

  const handleDraftPlayer = (player: Player) => {
    const rosterCount = keepers.length + draftedPlayers.length;
    if (rosterCount >= LEAGUE_SUMMARY.rosterSpots) {
      window.alert(`Your ${LEAGUE_SUMMARY.rosterSpots} draft spots are full.`);
      return;
    }

    const quarterbackCount = [...keepers, ...draftedPlayers]
      .filter((rosterPlayer) => rosterPlayer.position === 'QB').length;
    if (player.position === 'QB' && quarterbackCount >= LEAGUE_SUMMARY.maxQuarterbacks) {
      window.alert(`You can draft no more than ${LEAGUE_SUMMARY.maxQuarterbacks} quarterbacks.`);
      return;
    }

    const tightEndCount = [...keepers, ...draftedPlayers]
      .filter((rosterPlayer) => rosterPlayer.position === 'TE').length;
    if (player.position === 'TE' && tightEndCount >= LEAGUE_SUMMARY.maxTightEnds) {
      window.alert(`You can draft no more than ${LEAGUE_SUMMARY.maxTightEnds} tight ends.`);
      return;
    }

    const specialPosition = player.position === 'K' ? 'K' : player.position === 'D/ST' ? 'D/ST' : undefined;
    const specialPositionCount = specialPosition
      ? [...keepers, ...draftedPlayers].filter((rosterPlayer) => rosterPlayer.position === specialPosition).length
      : 0;
    const specialPositionLimit = player.position === 'K' ? LEAGUE_SUMMARY.maxKickers : LEAGUE_SUMMARY.maxDefenses;
    if (specialPosition && specialPositionCount >= specialPositionLimit) {
      window.alert(`You can draft no more than ${specialPositionLimit} ${specialPosition}.`);
      return;
    }

    if (player.position === 'QB' && rosterCount < 3) {
      window.alert('Build your RB/WR foundation before drafting a quarterback.');
      return;
    }

    const missingRequiredPositions = LEAGUE_SUMMARY.requiredPositions.filter(
      (position) => ![...keepers, ...draftedPlayers].some((rosterPlayer) => rosterPlayer.position === position)
    );
    const openSlotsAfterThisPick = LEAGUE_SUMMARY.rosterSpots - rosterCount - 1;
    if (missingRequiredPositions.length > openSlotsAfterThisPick
      && !missingRequiredPositions.includes(player.position)) {
      window.alert(`You need to fill ${missingRequiredPositions.join(' and ')} before adding more depth.`);
      return;
    }

    const draftRound = getKaceeDraftRound();
    const draftPick = getPickNumber(draftRound, 8);
    setDraftedPlayers((current) => [...current, player]);
    setTeamAssignments((current) => ({
      ...current,
      [player.id]: { team: 'Kacee', isKeeper: false, draftRound },
    }));
    setSelectedMockRound(undefined);
    setCurrentMockPick(draftPick);
    setAutoDraftAfterPick(true);
    setAvailablePlayers((current) => current.filter((availablePlayer) => availablePlayer.id !== player.id));
    setRemovedPlayerIds((current) => current.filter((id) => id !== player.id));
  };

  const handleRemoveDraftedPlayer = (playerId: string) => {
    setDraftedPlayers((current) => {
      const removedPlayer = current.find((player) => player.id === playerId);

      if (removedPlayer) {
        setAvailablePlayers((available) => {
          if (available.some((player) => player.id === removedPlayer.id)) {
            return available;
          }

          setRemovedPlayerIds((currentIds) => currentIds.filter((id) => id !== removedPlayer.id));

          return [...available, removedPlayer].sort((a, b) => a.rank - b.rank);
        });
      }

      return current.filter((player) => player.id !== playerId);
    });
  };

  const handleResetDraft = () => {
    const confirmed = window.confirm(
      'Reset the draft board? This will clear your keepers, drafted players, and player removals.'
    );

    if (!confirmed) return;

    const backupTimestamp = new Date();
    const backupState = {
      savedAt: backupTimestamp.toISOString(),
      keepers,
      draftedPlayers,
      removedPlayerIds,
      keeperPickerOpen,
    };
    const backupKey = `${DRAFT_BACKUP_KEY_PREFIX}${backupTimestamp.toISOString().replace(/[:.]/g, '-')}`;
    localStorage.setItem(backupKey, JSON.stringify(backupState));

    setKeepers([]);
    setDraftedPlayers([]);
    setRemovedPlayerIds([]);
    setTeamAssignments({});
    setRemovedMockPlayerNames([]);
    setConfirmedMockKeeperNames([]);
    setSelectedMockRound(undefined);
    setCurrentMockPick(0);
    setAvailablePlayers(playerPool);
    setKeeperPickerOpen(true);
    localStorage.removeItem(DRAFT_STATE_KEY);
  };

  const handleLockDraft = () => {
    if (lockedDraft && !window.confirm('Replace the existing locked original draft with the current board?')) return;

    setLockedDraft(JSON.parse(JSON.stringify({
      lockedAt: new Date().toISOString(),
      keepers,
      draftedPlayers,
      teamAssignments,
      removedMockPlayerNames,
      confirmedMockKeeperNames,
      selectedMockRound,
      currentMockPick,
    })) as LockedDraft);
    setShowLockedDraft(true);
  };

  const handleReorderDraftedPlayers = (dragIndex: number, dropIndex: number) => {
    setDraftedPlayers((current) => {
      if (dragIndex === dropIndex || dragIndex < 0 || dropIndex < 0) {
        return current;
      }

      const reordered = [...current];
      const [moved] = reordered.splice(dragIndex, 1);
      reordered.splice(dropIndex, 0, moved);
      return reordered;
    });
  };

  return (
    <div className="App">
      <header className="header">
        <div className="header-topline">
          <div>
            <h1>Fantasy Football Draft Advisor</h1>
            <p>League-aware personal draft helper</p>
            <span className="data-status">{dataStatus}</span>
          </div>
          <div className="draft-countdown" aria-label="Countdown to draft day">
            <span className="countdown-label">Draft Day · Sun, Aug 30 · 12:00 PM</span>
            {(() => {
              const countdown = getCountdownParts(countdownNow);
              return countdown.isComplete
                ? <strong>Draft day is here</strong>
                : <strong>{countdown.days}d {String(countdown.hours).padStart(2, '0')}h {String(countdown.minutes).padStart(2, '0')}m {String(countdown.seconds).padStart(2, '0')}s</strong>;
            })()}
          </div>
          <button className="btn-reset" onClick={handleResetDraft}>Reset Draft</button>
        </div>
      </header>

      <div className="info-banner">
        <div><strong>Draft slot:</strong> {LEAGUE_SUMMARY.draftSlot}</div>
        <div><strong>Keepers:</strong> {LEAGUE_SUMMARY.keepers}</div>
        <div><strong>Starters:</strong> {LEAGUE_SUMMARY.starters}</div>
        <div><strong>Flex:</strong> {LEAGUE_SUMMARY.flexSpots}</div>
        <div><strong>Format:</strong> {LEAGUE_SUMMARY.format}</div>
      </div>

      <div className="container">
        <div className="main-content">
          <div className="left-panel">
            <KeeperManager
              keepers={keepers}
              onAddKeeper={handleAddKeeper}
              onRemoveKeeper={handleRemoveKeeper}
              availablePlayers={rankedKeeperCandidates}
              maxKeepers={LEAGUE_SUMMARY.keepers}
              isOpen={keeperPickerOpen}
              onDone={() => setKeeperPickerOpen(false)}
            />
            <PlayerRemover
              players={scoredRemainingPlayers.map((player) => ({
                ...player,
                ...teamAssignments[player.id],
                assignedDraftRound: teamAssignments[player.id]?.draftRound,
              }))}
              panelHeight={poolHeight}
              onAssignTeam={handleAssignTeam}
              onDraftPlayer={handleDraftPlayer}
            />
          </div>

          <div className="right-panel">
            <DraftRecommendations
              topPlayers={rankedRecommendations}
              onDraft={handleDraftPlayer}
            />
            <DraftBoard
              draftedPlayers={draftedPlayers}
              keepers={keepers}
              remainingPlayers={remainingPlayers}
              remainingCount={remainingPlayers.length}
              onRemoveDraftedPlayer={handleRemoveDraftedPlayer}
              onReorderDraftedPlayers={handleReorderDraftedPlayers}
              teamRosters={teamRosters}
            />
          </div>
        </div>
        <MockDraftBoard
          removedPlayerNames={showLockedDraft && lockedDraft ? lockedDraft.removedMockPlayerNames : removedMockPlayerNames}
          onRemovePlayer={handleRemoveMockPlayer}
          onConfirmKeeper={handleConfirmKeeper}
          confirmedKeeperNames={showLockedDraft && lockedDraft ? lockedDraft.confirmedMockKeeperNames : confirmedMockKeeperNames}
          selectedRound={showLockedDraft && lockedDraft ? lockedDraft.selectedMockRound : selectedMockRound}
          onSelectRound={handleSelectMockRound}
          onAutoDraftToTurn={handleAutoDraftToTurn}
          onLockDraft={handleLockDraft}
          onToggleLockedDraft={() => setShowLockedDraft((current) => !current)}
          lockedAt={lockedDraft?.lockedAt}
          isReferenceView={showLockedDraft && Boolean(lockedDraft)}
          selectedKeepers={normalizeKeeperRounds(showLockedDraft && lockedDraft ? lockedDraft.keepers : keepers).map((keeper) => ({
            name: keeper.name,
            position: keeper.position,
            round: keeper.keeperRound ?? 8,
            confirmed: (showLockedDraft && lockedDraft ? lockedDraft.confirmedMockKeeperNames : confirmedMockKeeperNames).includes(keeper.name),
          }))}
          keeperRatings={keeperRatings}
          playerByeWeeks={playerPool.reduce<Record<string, number>>((byeWeeks, player) => {
            if (player.byeWeek) byeWeeks[normalizePlayerName(player.name)] = player.byeWeek;
            return byeWeeks;
          }, {})}
          assignedPlayers={Object.entries(showLockedDraft && lockedDraft ? lockedDraft.teamAssignments : teamAssignments).flatMap(([playerId, assignment]) => {
            const player = playerPool.find((candidate) => candidate.id === playerId);
            return player ? [{
              name: player.name,
              position: player.position,
              overallRank: player.marketRank ?? player.rank,
              byeWeek: player.byeWeek,
              isManualAssignment: true,
              ...assignment,
            }] : [];
          })}
        />
      </div>
    </div>
  );
};

export default App;
