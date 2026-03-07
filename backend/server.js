require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 AMS Server running on port ${PORT}`);
  console.log(`   EMS API: http://localhost:${PORT}/api/ems`);
  console.log(`   HMS API: http://localhost:${PORT}/api/hms`);
});
