/**
 * Product catalogue. The register's "Dept" column has ~90 labels, most of them
 * typos or variants of these products. `match` lists the cleaned label words
 * that identify a product (first rule that matches wins, so order matters).
 */
module.exports = [
  { code: 'HEALTH_EXTRAS_ONLY', name: 'Extras Only', line: 'HEALTH', match: [['EXTRAS', 'ONLY']] },
  { code: 'HEALTH_HOSPITAL_CASH', name: 'Hospital Cash', line: 'LIFE_PA', match: [['HOSPITAL', 'CASH']] },
  { code: 'HEALTH_HOSPITAL_EXTRAS', name: 'Hospital & Extras', line: 'HEALTH', match: [['HOSPITAL', 'EXTRAS']] },
  { code: 'HEALTH_HOSPITAL', name: 'Hospital Only', line: 'HEALTH', match: [['HOSPITAL']] },
  { code: 'MOTOR_CAR_COMP', name: 'Car Comprehensive', line: 'MOTOR', match: [['CAR', 'COMP']] },
  { code: 'MOTOR_CAR_TPFT', name: 'Car Third Party Fire & Theft', line: 'MOTOR', match: [['CAR', 'TPFT']] },
  { code: 'MOTOR_CAR_TPP', name: 'Car Third Party Property', line: 'MOTOR', match: [['CAR', 'TPP']] },
  { code: 'MOTOR_BIKE_COMP', name: 'Motorcycle Comprehensive', line: 'MOTOR', match: [['BIKE', 'COMP']] },
  { code: 'MOTOR_BIKE_TPFT', name: 'Motorcycle Third Party Fire & Theft', line: 'MOTOR', match: [['BIKE', 'TPFT']] },
  { code: 'MOTOR_BIKE_TPP', name: 'Motorcycle Third Party Property', line: 'MOTOR', match: [['BIKE', 'TPP']] },
  { code: 'MOTOR_TRUCK', name: 'Truck', line: 'MOTOR', match: [['TRUCK']] },
  { code: 'MOTOR_COMMERCIAL', name: 'Commercial Vehicle', line: 'MOTOR', match: [['COMMERCIAL', 'VEHICLE'], ['BUS']] },
  { code: 'MOTOR_RIDESHARE', name: 'Rideshare', line: 'MOTOR', match: [['RIDESHARE']] },
  { code: 'MOTOR_THEFT', name: 'Theft Cover', line: 'MOTOR', match: [['THEFT', 'COVER']] },
  { code: 'LIFE_PA', name: 'Personal Accident', line: 'LIFE_PA', match: [['PA'], ['PERSONAL', 'ACCIDENT']] },
  { code: 'LIFE_TRAUMA', name: 'Trauma Cover', line: 'LIFE_PA', match: [['TRAUMA']] },
  { code: 'LIFE_LIFE', name: 'Life Cover', line: 'LIFE_PA', match: [['LIFE']] },
  { code: 'SME_WORKERS_COMP', name: 'Workers Compensation', line: 'SME', match: [['WORKERS', 'COMP']] },
  { code: 'SME_BUSINESS_PROPERTY', name: 'Business Property', line: 'SME', match: [['BUSINESS', 'PROPERTY']] },
  { code: 'SME_BUSINESS_PACK', name: 'Business Pack', line: 'SME', match: [['BUSINESS', 'PACK']] },
  { code: 'SME_RETAIL_PACK', name: 'Retail Pack', line: 'SME', match: [['RETAIL', 'PACK']] },
  { code: 'SME_MARINE_TRANSIT', name: 'Marine Transit', line: 'SME', match: [['MARINE']] },
  { code: 'SME_STOCK', name: 'Stock Cover', line: 'SME', match: [['STOCK']] },
  { code: 'SME_ISR', name: 'Industrial Special Risks', line: 'SME', match: [['ISR']] },
  { code: 'SME_TRAVEL', name: 'Travel', line: 'SME', match: [['TRAVEL']] },
  { code: 'HOME_CONTENTS', name: 'Home & Contents', line: 'HOME', match: [['HOME'], ['CONTENTS']] },
];

/** Words that appear in labels; misspelt words are corrected to the closest one. */
module.exports.VOCABULARY = ['HOSPITAL', 'EXTRAS', 'ONLY', 'CASH', 'FAMILY', 'SINGLE', 'COUPLE', 'GOLD', 'SILVER', 'BRONZE', 'BASIC', 'SENIORS', 'CLASSIC', 'PREMIUM', 'FLEXI', 'HEART', 'CAR', 'BIKE', 'COMP', 'TPFT', 'TPP', 'TRUCK', 'COMMERCIAL', 'VEHICLE', 'RIDESHARE', 'THEFT', 'COVER', 'PERSONAL', 'ACCIDENT', 'TRAUMA', 'LIFE', 'WORKERS', 'BUSINESS', 'PROPERTY', 'FLOATER', 'PACK', 'RETAIL', 'MARINE', 'TRANSIT', 'STOCK', 'TRAVEL', 'HOME', 'CONTENTS', 'NEW', 'RENEWAL'];
module.exports.TIERS = ['GOLD', 'SILVER', 'BRONZE', 'BASIC', 'CLASSIC', 'PREMIUM', 'FLEXI', 'HEART', 'SENIORS'];
module.exports.LINES = { HEALTH: 'Health', MOTOR: 'Motor', LIFE_PA: 'Life & PA', SME: 'Business', HOME: 'Home' };
