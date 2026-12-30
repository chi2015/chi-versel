export const GAME_VERSION = '1.1.6';

export const LOAN = 40000;
export const CIRCLES = 24;
export const CARD_DESIGNS = ['harbour', 'sunset', 'forest', 'midnight', 'gold']; // looks of the bank card, see src/ui/card.js
export const START_PROPERTIES = 5; // random properties you own from the start
export const YEARLY_INTEREST = 0.15; // one circle = one month
export const DEPOSIT_RATE = 0.01; // per circle

// Incomes below this come in cash only; above INCOME_CARD_ABOVE only on the card (cash while you have no card)
export const INCOME_CASH_BELOW = 2000;
export const INCOME_CARD_ABOVE = 5000;

export const MORTGAGE_SHARE = 0.5;
export const MORTGAGE_FEE = 0.1;
export const MORTGAGE_MOVES = 15;
export const BUILDING_SALE_SHARE = 0.5;

export const BET_MIN = 100;
export const BET_MAX = 1000;
export const BET_STEP = 10;
export const CASINO_FEE = 0.1;
export const CASINO_MULTIPLIER = { 1: 5, 2: 3, 3: 2, 4: 1.5, 5: 1.25, 6: 1 };

export const STATION_RENT = [250, 500, 1000, 2000];
export const UTILITY_RENT = [40, 100]; // x dice total
export const HOTEL = 5; // building level

export const DENOMS = [500, 200, 100, 50, 20, 10, 5, 2, 1];
export const START_NOTES = { 500: 60, 200: 25, 100: 30, 50: 20, 20: 25, 10: 25, 5: 30, 2: 30, 1: 40 };
