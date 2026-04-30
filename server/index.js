/**
 * MumzCare Server — Entry Point
 * Express server serving the API and static frontend files.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const triageRoutes = require('./routes/triage');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Static files (frontend)
app.use(express.static(path.join(__dirname, '../public')));

// API routes
app.use('/api', triageRoutes);

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🩺 MumzCare Pediatric Triage Assistant`);
  console.log(`   Server running at http://localhost:${PORT}`);
  console.log(`   API endpoint: http://localhost:${PORT}/api/triage`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);

  // Validate API key on startup
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    console.warn('⚠️  OPENROUTER_API_KEY not set! Copy .env.example to .env and add your free key from https://openrouter.ai/keys\n');
  } else {
    console.log('✅ OpenRouter API key configured');
    console.log(`   Model: ${process.env.DEFAULT_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'}\n`);
  }
});
