/**
 * Australian insurers the intermediary places business with. `aliases` are the
 * spellings staff typed in the register; the matcher also accepts close
 * misspellings (Jaro-Winkler >= 0.9). Admins can add aliases in the app.
 * Lines: HEALTH (private health), MOTOR, LIFE_PA (life, personal accident), SME (business), HOME.
 */
module.exports = [
  { name: 'Medibank Private', legalName: 'Medibank Private Limited', lines: ['HEALTH'], aliases: ['MEDIBANK PRIVATE LIMITED', 'MEDIBANK'] },
  { name: 'Bupa', legalName: 'Bupa HI Pty Ltd', lines: ['HEALTH'], aliases: ['BUPA HI PTY LTD', 'BUPA HEALTH INSURANCE', 'BUPA'] },
  { name: 'HCF', legalName: 'The Hospitals Contribution Fund of Australia Ltd', lines: ['HEALTH'], aliases: ['THE HOSPITALS CONTRIBUTION FUND OF AUSTRALIA LTD', 'HCF HEALTH', 'HCF'] },
  { name: 'HBF', legalName: 'HBF Health Limited', lines: ['HEALTH'], aliases: ['HBF HEALTH LIMITED', 'HBF'] },
  { name: 'nib', legalName: 'nib health funds limited', lines: ['HEALTH'], aliases: ['NIB HEALTH FUNDS LIMITED', 'NIB'] },
  { name: 'Australian Unity', legalName: 'Australian Unity Health Limited', lines: ['HEALTH'], aliases: ['AUSTRALIAN UNITY HEALTH LIMITED', 'AUSTRALIAN UNITY'] },
  { name: 'GMHBA', legalName: 'GMHBA Limited', lines: ['HEALTH'], aliases: ['GMHBA LIMITED', 'GMHBA'] },
  { name: 'CBHS Health', legalName: 'CBHS Health Fund Limited', lines: ['HEALTH'], aliases: ['CBHS HEALTH FUND LIMITED', 'CBHS'] },
  { name: 'Teachers Health', legalName: 'Teachers Federation Health Ltd', lines: ['HEALTH'], aliases: ['TEACHERS FEDERATION HEALTH LTD', 'TFH LTD', 'TEACHERS HEALTH'] },
  { name: 'Westfund', legalName: 'Westfund Limited', lines: ['HEALTH'], aliases: ['WESTFUND LIMITED', 'WESTFUND HEALTH LTD', 'WESTFUND'] },
  { name: 'AAMI', legalName: 'AAI Limited t/a AAMI', lines: ['MOTOR', 'HOME'], aliases: ['AAI LIMITED T/A AAMI', 'AAMI INSURANCE', 'AAMI'] },
  { name: 'GIO', legalName: 'AAI Limited t/a GIO', lines: ['MOTOR', 'HOME', 'SME'], aliases: ['AAI LIMITED T/A GIO', 'GIO INSURANCE', 'GIO'] },
  { name: 'Suncorp Insurance', legalName: 'AAI Limited t/a Suncorp Insurance', lines: ['MOTOR', 'HOME'], aliases: ['AAI LIMITED T/A SUNCORP INSURANCE', 'SUNCORP INSURANCE', 'SUNCORP'] },
  { name: 'Vero', legalName: 'AAI Limited t/a Vero Insurance', lines: ['SME'], aliases: ['AAI LIMITED T/A VERO INSURANCE', 'VERO'] },
  { name: 'Bingle', legalName: 'AAI Limited t/a Bingle', lines: ['MOTOR'], aliases: ['AAI LIMITED T/A BINGLE', 'BINGLE INSURANCE', 'BINGLE'] },
  { name: 'Budget Direct', legalName: 'Auto & General Insurance Company Limited', lines: ['MOTOR', 'HOME'], aliases: ['AUTO & GENERAL INSURANCE COMPANY LIMITED', 'AUTO & GENERAL INS CO LTD', 'BUDGET DIRECT'] },
  { name: 'NRMA Insurance', legalName: 'Insurance Australia Limited t/a NRMA Insurance', lines: ['MOTOR', 'HOME'], aliases: ['INSURANCE AUSTRALIA LIMITED T/A NRMA INSURANCE', 'NRMA INSURANCE', 'NRMA'] },
  { name: 'CGU', legalName: 'CGU Insurance Limited', lines: ['SME', 'MOTOR'], aliases: ['CGU INSURANCE LIMITED', 'CGU'] },
  { name: 'QBE', legalName: 'QBE Insurance (Australia) Limited', lines: ['SME', 'MOTOR'], aliases: ['QBE INSURANCE (AUSTRALIA) LIMITED', 'QBE'] },
  { name: 'Zurich', legalName: 'Zurich Australian Insurance Limited', lines: ['SME', 'LIFE_PA'], aliases: ['ZURICH AUSTRALIAN INSURANCE LIMITED', 'ZURICH'] },
  { name: 'Chubb', legalName: 'Chubb Insurance Australia Limited', lines: ['SME', 'LIFE_PA'], aliases: ['CHUBB INSURANCE AUSTRALIA LIMITED', 'CHUBB'] },
  { name: 'Hollard', legalName: 'The Hollard Insurance Company Pty Ltd', lines: ['MOTOR', 'HOME', 'LIFE_PA'], aliases: ['THE HOLLARD INSURANCE COMPANY PTY LTD', 'HOLLARD INSURANCE', 'HOLLARD'] },
  { name: 'Youi', legalName: 'Youi Pty Ltd', lines: ['MOTOR', 'HOME'], aliases: ['YOUI PTY LTD', 'YOUI INSURANCE', 'YOUI'] },
  { name: 'RACV', legalName: 'RACV Insurance Services Pty Ltd', lines: ['MOTOR', 'HOME'], aliases: ['RACV INSURANCE SERVICES PTY LTD', 'RACV INSURANCE', 'RACV'] },
  { name: 'RACQ', legalName: 'RACQ Insurance Limited', lines: ['MOTOR', 'HOME'], aliases: ['RACQ INSURANCE LIMITED', 'RACQ'] },
  { name: 'TAL', legalName: 'TAL Life Limited', lines: ['LIFE_PA'], aliases: ['TAL LIFE LIMITED', 'TAL'] },
  { name: 'MLC Life', legalName: 'MLC Limited', lines: ['LIFE_PA'], aliases: ['MLC LIMITED', 'MLC LIFE INSURANCE', 'MLC'] },
  { name: 'ClearView', legalName: 'ClearView Life Assurance Limited', lines: ['LIFE_PA'], aliases: ['CLEARVIEW LIFE ASSURANCE LIMITED', 'CLEARVIEW'] },
];
