const createApp = require('./src/app');
const { PORT, HOTEL_NAME } = require('./src/config/env');

const app = createApp();

app.listen(PORT, () => {
  console.log(`${HOTEL_NAME} API server running on http://localhost:${PORT}`);
});
