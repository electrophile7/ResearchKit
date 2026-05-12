import express from 'express';
import http from 'http';
import cors from 'cors';
import { getDb } from './db/schema';
import { initSocket } from './socket';
import authRoutes from './routes/auth';
import patientRoutes from './routes/patients';
import triageRoutes from './routes/triage';
import emergencyRoutes from './routes/emergency';
import telemedicineRoutes from './routes/telemedicine';

const app = express();
const httpServer = http.createServer(app);
const io = initSocket(httpServer);

// Initialize DB on startup
getDb();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Attach io to requests so routes can emit events
app.use((req, _res, next) => {
  (req as any).io = io;
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/triage', triageRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/telemedicine', telemedicineRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Emergency Alert Platform server running on port ${PORT}`);
});
