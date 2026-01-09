import { TeamData, Conference } from './types'

// Default playoff team placeholders for 2025
// These can be replaced with actual team data when available

export const DEFAULT_AFC_TEAMS: Omit<TeamData, 'id'>[] = [
  { conference: 'AFC', seed: 1, name: 'AFC Team 1', abbrev: 'AFC1', logoPath: '/teams/afc1.svg' },
  { conference: 'AFC', seed: 2, name: 'AFC Team 2', abbrev: 'AFC2', logoPath: '/teams/afc2.svg' },
  { conference: 'AFC', seed: 3, name: 'AFC Team 3', abbrev: 'AFC3', logoPath: '/teams/afc3.svg' },
  { conference: 'AFC', seed: 4, name: 'AFC Team 4', abbrev: 'AFC4', logoPath: '/teams/afc4.svg' },
  { conference: 'AFC', seed: 5, name: 'AFC Team 5', abbrev: 'AFC5', logoPath: '/teams/afc5.svg' },
  { conference: 'AFC', seed: 6, name: 'AFC Team 6', abbrev: 'AFC6', logoPath: '/teams/afc6.svg' },
  { conference: 'AFC', seed: 7, name: 'AFC Team 7', abbrev: 'AFC7', logoPath: '/teams/afc7.svg' },
]

export const DEFAULT_NFC_TEAMS: Omit<TeamData, 'id'>[] = [
  { conference: 'NFC', seed: 1, name: 'NFC Team 1', abbrev: 'NFC1', logoPath: '/teams/nfc1.svg' },
  { conference: 'NFC', seed: 2, name: 'NFC Team 2', abbrev: 'NFC2', logoPath: '/teams/nfc2.svg' },
  { conference: 'NFC', seed: 3, name: 'NFC Team 3', abbrev: 'NFC3', logoPath: '/teams/nfc3.svg' },
  { conference: 'NFC', seed: 4, name: 'NFC Team 4', abbrev: 'NFC4', logoPath: '/teams/nfc4.svg' },
  { conference: 'NFC', seed: 5, name: 'NFC Team 5', abbrev: 'NFC5', logoPath: '/teams/nfc5.svg' },
  { conference: 'NFC', seed: 6, name: 'NFC Team 6', abbrev: 'NFC6', logoPath: '/teams/nfc6.svg' },
  { conference: 'NFC', seed: 7, name: 'NFC Team 7', abbrev: 'NFC7', logoPath: '/teams/nfc7.svg' },
]

// Real NFL teams for reference (can be used to populate actual teams)
export const NFL_TEAMS = {
  AFC: [
    { name: 'Kansas City Chiefs', abbrev: 'KC' },
    { name: 'Buffalo Bills', abbrev: 'BUF' },
    { name: 'Baltimore Ravens', abbrev: 'BAL' },
    { name: 'Houston Texans', abbrev: 'HOU' },
    { name: 'Cleveland Browns', abbrev: 'CLE' },
    { name: 'Miami Dolphins', abbrev: 'MIA' },
    { name: 'Pittsburgh Steelers', abbrev: 'PIT' },
    { name: 'Cincinnati Bengals', abbrev: 'CIN' },
    { name: 'Indianapolis Colts', abbrev: 'IND' },
    { name: 'Jacksonville Jaguars', abbrev: 'JAX' },
    { name: 'Tennessee Titans', abbrev: 'TEN' },
    { name: 'Las Vegas Raiders', abbrev: 'LV' },
    { name: 'Los Angeles Chargers', abbrev: 'LAC' },
    { name: 'Denver Broncos', abbrev: 'DEN' },
    { name: 'New York Jets', abbrev: 'NYJ' },
    { name: 'New England Patriots', abbrev: 'NE' },
  ],
  NFC: [
    { name: 'San Francisco 49ers', abbrev: 'SF' },
    { name: 'Dallas Cowboys', abbrev: 'DAL' },
    { name: 'Detroit Lions', abbrev: 'DET' },
    { name: 'Philadelphia Eagles', abbrev: 'PHI' },
    { name: 'Tampa Bay Buccaneers', abbrev: 'TB' },
    { name: 'Los Angeles Rams', abbrev: 'LAR' },
    { name: 'Green Bay Packers', abbrev: 'GB' },
    { name: 'Seattle Seahawks', abbrev: 'SEA' },
    { name: 'Minnesota Vikings', abbrev: 'MIN' },
    { name: 'New Orleans Saints', abbrev: 'NO' },
    { name: 'Atlanta Falcons', abbrev: 'ATL' },
    { name: 'Arizona Cardinals', abbrev: 'ARI' },
    { name: 'Chicago Bears', abbrev: 'CHI' },
    { name: 'Washington Commanders', abbrev: 'WAS' },
    { name: 'New York Giants', abbrev: 'NYG' },
    { name: 'Carolina Panthers', abbrev: 'CAR' },
  ],
}

export function getTeamColor(conference: Conference): string {
  return conference === 'AFC' ? '#ef4444' : '#3b82f6'
}

export function getTeamBgColor(conference: Conference): string {
  return conference === 'AFC' ? '#fee2e2' : '#dbeafe'
}
