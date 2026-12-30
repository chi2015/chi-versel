// The 40 spaces, clockwise from START. rents = [none, 1, 2, 3, 4 houses, hotel]
export const GROUPS = {
  brown: { name: 'Brown', color: '#8a5a3c' },
  sky: { name: 'Light blue', color: '#8fd0ea' },
  pink: { name: 'Pink', color: '#e0569b' },
  orange: { name: 'Orange', color: '#f08a24' },
  red: { name: 'Red', color: '#d8352f' },
  yellow: { name: 'Yellow', color: '#f5cf1d' },
  green: { name: 'Green', color: '#2f9e58' },
  blue: { name: 'Dark blue', color: '#2b4fb0' },
  station: { name: 'Stations', color: '#14282d' },
  utility: { name: 'Utilities', color: '#7f949a' },
};

const street = (group, name, price, rents, build) => ({ type: 'street', group, name, price, rents, build });
const station = (name) => ({ type: 'station', group: 'station', name, price: 2000 });
const utility = (name, icon) => ({ type: 'utility', group: 'utility', name, price: 1500, icon });
const bank = () => ({ type: 'bank', name: 'Bank' });

export const BOARD = [
  { type: 'start', name: 'Start' },
  street('brown', 'Kettle Lane', 600, [20, 100, 300, 900, 1600, 2500], 500),
  bank(),
  street('brown', 'Teaspoon Row', 800, [40, 200, 600, 1800, 3200, 4500], 500),
  { type: 'tax', name: 'Income tax', amount: 2000 },
  station('Harbour Station'),
  street('sky', 'Drizzle Street', 1000, [60, 300, 900, 2700, 4000, 5500], 500),
  bank(),
  street('sky', 'Breeze Street', 1000, [60, 300, 900, 2700, 4000, 5500], 500),
  street('sky', 'Rainbow Walk', 1200, [80, 400, 1000, 3000, 4500, 6000], 500),
  { type: 'casino', name: 'Casino' },
  street('pink', 'Nougat Road', 1400, [100, 500, 1500, 4500, 6250, 7500], 1000),
  utility('Windmill Power', 'mill'),
  street('pink', 'Toffee Road', 1400, [100, 500, 1500, 4500, 6250, 7500], 1000),
  street('pink', 'Praline Avenue', 1600, [120, 600, 1800, 5000, 7000, 9000], 1000),
  station('Foundry Station'),
  street('orange', 'Pumpkin Street', 1800, [140, 700, 2000, 5500, 7500, 9500], 1000),
  bank(),
  street('orange', 'Acorn Street', 1800, [140, 700, 2000, 5500, 7500, 9500], 1000),
  street('orange', 'Maple Crescent', 2000, [160, 800, 2200, 6000, 8000, 10000], 1000),
  { type: 'parking', name: 'Free parking' },
  street('red', 'Trumpet Road', 2200, [180, 900, 2500, 7000, 8750, 10500], 1500),
  bank(),
  street('red', 'Fiddle Road', 2200, [180, 900, 2500, 7000, 8750, 10500], 1500),
  street('red', 'Opera Square', 2400, [200, 1000, 3000, 7500, 9250, 11000], 1500),
  station('Meadow Station'),
  street('yellow', 'Comet Road', 2600, [220, 1100, 3300, 8000, 9750, 11500], 1500),
  street('yellow', 'Meteor Road', 2600, [220, 1100, 3300, 8000, 9750, 11500], 1500),
  utility('Spring Water', 'drop'),
  street('yellow', 'Zenith Avenue', 2800, [240, 1200, 3600, 8500, 10250, 12000], 1500),
  { type: 'gocasino', name: 'Go to casino' },
  street('green', 'Fern Drive', 3000, [260, 1300, 3900, 9000, 11000, 12750], 2000),
  street('green', 'Moss Drive', 3000, [260, 1300, 3900, 9000, 11000, 12750], 2000),
  bank(),
  street('green', 'Orchard Hill', 3200, [280, 1500, 4500, 10000, 12000, 14000], 2000),
  station('Summit Station'),
  bank(),
  street('blue', "Captain's Pier", 3500, [350, 1750, 5000, 11000, 13000, 15000], 2000),
  { type: 'tax', name: 'Luxury tax', amount: 1000 },
  street('blue', 'Lighthouse Quay', 4000, [500, 2000, 6000, 14000, 17000, 20000], 2000),
];

export const CASINO_POS = 10;
export const members = (group) => BOARD.flatMap((s, i) => (s.group === group ? [i] : []));
