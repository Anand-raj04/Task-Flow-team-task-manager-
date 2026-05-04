
require('dotenv').config({ path: __dirname + '/.env' }); // Load environment variables from .env file

const express = require('express');
const cors = require('cors');
const path = require('path');
const { sequelize } = require('./models');

// ─── IMPORT ROUTES ────────────────────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;
console.log("JWT_SECRET:", process.env.JWT_SECRET);
// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
// Middleware runs on every request, in order, before reaching route handlers

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',  
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parse JSON request bodies (req.body)
app.use(express.json());

// Serve static frontend files from the public folder
app.use(express.static(path.join(__dirname, '../frontend/public')));

// ─── API ROUTES ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);       
app.use('/api/projects', projectRoutes); 
app.use('/api/tasks', taskRoutes);      
app.use('/api/users', userRoutes);     

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/index.html'));
});

// ─── 404 HANDLER ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── START SERVER ─────────────────────────────────────────────────────────────
async function startServer() {
  try {
   
    await sequelize.sync({ alter: true });
    console.log('✅ Database connected and synced');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
