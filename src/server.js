const dns = require('dns');
dns.setServers(['1.1.1.1', '8.8.8.8']);

const dotenv = require('dotenv');
// Load environment variables
dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 4000;

// Connect to Database
connectDB().then(() => {
  // Start server after DB connection is successful
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error(`Database connection failed: ${error.message}`);
  process.exit(1);
});
