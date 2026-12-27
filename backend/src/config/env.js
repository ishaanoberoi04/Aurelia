const path = require('path');

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  HOTEL_NAME: 'The Aurelia',
  TOTAL_FLOORS: 50,
  TAX_RATE: 0.14,
  TASTING_MENU_PRICE: 240,
  DATA_DIR: path.join(__dirname, '..', '..', 'data'),
  STORE_PATH: path.join(__dirname, '..', '..', 'data', 'store.json'),
};
