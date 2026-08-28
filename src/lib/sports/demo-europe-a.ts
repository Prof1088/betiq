/** DEMO DATA (§72): European leagues — part A + shared raw types. */

export type RawTeam = [key: string, name: string, short: string, str: number];

export interface RawLeague {
  slug: string;
  name: string;
  country?: string;
  teams: RawTeam[];
}

export const EUROPE_LEAGUES_A: RawLeague[] = [
  {
    slug: "premier-league",
    name: "Premier League",
    country: "England",
    teams: [
      ["manchester-city", "Manchester City", "MCI", 90],
      ["arsenal", "Arsenal", "ARS", 88],
      ["liverpool", "Liverpool", "LIV", 87],
      ["chelsea", "Chelsea", "CHE", 80],
      ["tottenham-hotspur", "Tottenham Hotspur", "TOT", 78],
      ["manchester-united", "Manchester United", "MUN", 77],
      ["newcastle-united", "Newcastle United", "NEW", 76],
      ["aston-villa", "Aston Villa", "AVL", 75],
      ["brighton-and-hove-albion", "Brighton & Hove Albion", "BHA", 72],
      ["west-ham-united", "West Ham United", "WHU", 68],
      ["crystal-palace", "Crystal Palace", "CRY", 65],
      ["brentford", "Brentford", "BRE", 64],
      ["fulham", "Fulham", "FUL", 63],
      ["everton", "Everton", "EVE", 62],
      ["nottingham-forest", "Nottingham Forest", "NFO", 61],
      ["wolverhampton-wanderers", "Wolverhampton Wanderers", "WOL", 60],
    ],
  },
  {
    slug: "la-liga",
    name: "La Liga",
    country: "Spain",
    teams: [
      ["real-madrid", "Real Madrid", "RMA", 91],
      ["barcelona", "FC Barcelona", "BAR", 87],
      ["atletico-madrid", "Atlético Madrid", "ATM", 83],
      ["athletic-club", "Athletic Club", "ATH", 78],
      ["real-sociedad", "Real Sociedad", "RSO", 74],
      ["villarreal", "Villarreal", "VIL", 72],
      ["girona", "Girona", "GIR", 71],
      ["real-betis", "Real Betis", "BET", 70],
      ["sevilla", "Sevilla", "SEV", 69],
      ["valencia", "Valencia", "VAL", 66],
      ["osasuna", "CA Osasuna", "OSA", 63],
      ["getafe", "Getafe", "GET", 61],
      ["mallorca", "Mallorca", "MLL", 59],
      ["deportivo-alaves", "Deportivo Alavés", "ALA", 58],
    ],
  },
  {
    slug: "serie-a",
    name: "Serie A",
    country: "Italy",
    teams: [
      ["inter", "Inter Milan", "INT", 88],
      ["juventus", "Juventus", "JUV", 82],
      ["ac-milan", "AC Milan", "MIL", 81],
      ["napoli", "Napoli", "NAP", 80],
      ["atalanta", "Atalanta", "ATA", 79],
      ["as-roma", "AS Roma", "ROM", 75],
      ["lazio", "Lazio", "LAZ", 74],
      ["fiorentina", "Fiorentina", "FIO", 71],
      ["bologna", "Bologna", "BOL", 70],
      ["torino", "Torino", "TOR", 65],
      ["udinese", "Udinese", "UDI", 62],
      ["genoa", "Genoa", "GEN", 60],
      ["cagliari", "Cagliari", "CAG", 56],
      ["empoli", "Empoli", "EMP", 55],
    ],
  },
];
