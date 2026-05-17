import express, { Application } from 'express';
import cors from 'cors';
import path from 'path';
import siteRoutes from './routes/siteRoutes';

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static sites
app.use('/sites', express.static(path.join(__dirname, '../public/sites')));

// API Routes
app.use('/api', siteRoutes);

export default app; 
