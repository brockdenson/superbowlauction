import { TeamData, Conference } from './types'

// 2026 NFL Playoff Teams
export const DEFAULT_AFC_TEAMS: Omit<TeamData, 'id'>[] = [
  { conference: 'AFC', seed: 1, name: 'Denver Broncos', abbrev: 'DEN', logoPath: '/teams/den.svg' },
  { conference: 'AFC', seed: 2, name: 'New England Patriots', abbrev: 'NE', logoPath: '/teams/ne.svg' },
  { conference: 'AFC', seed: 3, name: 'Jacksonville Jaguars', abbrev: 'JAX', logoPath: '/teams/jax.svg' },
  { conference: 'AFC', seed: 4, name: 'Pittsburgh Steelers', abbrev: 'PIT', logoPath: '/teams/pit.svg' },
  { conference: 'AFC', seed: 5, name: 'Houston Texans', abbrev: 'HOU', logoPath: '/teams/hou.svg' },
  { conference: 'AFC', seed: 6, name: 'Buffalo Bills', abbrev: 'BUF', logoPath: '/teams/buf.svg' },
  { conference: 'AFC', seed: 7, name: 'Los Angeles Chargers', abbrev: 'LAC', logoPath: '/teams/lac.svg' },
]

export const DEFAULT_NFC_TEAMS: Omit<TeamData, 'id'>[] = [
  { conference: 'NFC', seed: 1, name: 'Seattle Seahawks', abbrev: 'SEA', logoPath: '/teams/sea.svg' },
  { conference: 'NFC', seed: 2, name: 'Chicago Bears', abbrev: 'CHI', logoPath: '/teams/chi.svg' },
  { conference: 'NFC', seed: 3, name: 'Philadelphia Eagles', abbrev: 'PHI', logoPath: '/teams/phi.svg' },
  { conference: 'NFC', seed: 4, name: 'Carolina Panthers', abbrev: 'CAR', logoPath: '/teams/car.svg' },
  { conference: 'NFC', seed: 5, name: 'Los Angeles Rams', abbrev: 'LAR', logoPath: '/teams/lar.svg' },
  { conference: 'NFC', seed: 6, name: 'San Francisco 49ers', abbrev: 'SF', logoPath: '/teams/sf.svg' },
  { conference: 'NFC', seed: 7, name: 'Green Bay Packers', abbrev: 'GB', logoPath: '/teams/gb.svg' },
]

// Team colors for styling
export const TEAM_COLORS: Record<string, { primary: string; secondary: string }> = {
  // AFC
  DEN: { primary: '#FB4F14', secondary: '#002244' },
  NE: { primary: '#002244', secondary: '#C60C30' },
  JAX: { primary: '#006778', secondary: '#D7A22A' },
  PIT: { primary: '#FFB612', secondary: '#101820' },
  HOU: { primary: '#03202F', secondary: '#A71930' },
  BUF: { primary: '#00338D', secondary: '#C60C30' },
  LAC: { primary: '#0080C6', secondary: '#FFC20E' },
  // NFC
  SEA: { primary: '#002244', secondary: '#69BE28' },
  CHI: { primary: '#0B162A', secondary: '#C83803' },
  PHI: { primary: '#004C54', secondary: '#A5ACAF' },
  CAR: { primary: '#0085CA', secondary: '#101820' },
  LAR: { primary: '#003594', secondary: '#FFA300' },
  SF: { primary: '#AA0000', secondary: '#B3995D' },
  GB: { primary: '#203731', secondary: '#FFB612' },
}

export function getTeamColors(abbrev: string): { primary: string; secondary: string } {
  return TEAM_COLORS[abbrev] || { primary: '#666666', secondary: '#999999' }
}

export function getTeamColor(conference: Conference): string {
  return conference === 'AFC' ? '#ef4444' : '#3b82f6'
}

export function getTeamBgColor(conference: Conference): string {
  return conference === 'AFC' ? '#fee2e2' : '#dbeafe'
}
