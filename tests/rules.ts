// The rules once more, written by hand from the sources and apart from `ragas.json`: which note may follow which,
// going up and going down. The pairs after the second line of each raga come from its characteristic phrases.
export const RULES: Record<string, { up: string; down: string }> = {
  bhairav: { up: 'Sr rG Gm mP Pd dN NS md Nr', down: 'SN Nd dP Pm mG Gr rS PG mr' },
  jaunpuri: { up: 'SR Rm mP Pd dn nS Pn', down: 'Sn nd dP Pm mg gR RS dm Pg' },
  // Re down to the low Ni and up to Sa: the sources' "R (N) S".
  sarang: { up: 'SR Rm mP PN NS Pn', down: 'Sn nP Pm mR RS RN' },
  bhimpalasi: { up: 'nS Sg gm mP Pn nS Sm gP', down: 'Sn nD DP Pm mg gR RS Pg' },
  yaman: { up: 'SR RG GM MP PD DN NS NR SP RM MD', down: 'SN ND DP PM MG GR RS PR' },
  bhoopali: { up: 'SR RG GP PD DS GD', down: 'SD DP PG GR RS' },
  desh: { up: 'SR Rm mP PN NS RG PD Pn', down: 'Sn nD DP Pm mG GR RS GS Dm GN Rn' },
  malkauns: { up: 'Sg gm md dn nS Sm', down: 'Sn nd dm mg gS' },
};
