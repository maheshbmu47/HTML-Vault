import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';
import Site from '../models/Site';

const PUBLIC_SITES_DIR = path.join(__dirname, '../../public/sites');

// Ensure the public directories exist
const ensureDir = async (dirPath: string) => {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
};

export const uploadFile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const { originalname, buffer, size } = req.file;
    const { category } = req.body;

    // Validate if it has basic HTML content
    const content = buffer.toString('utf-8');
    if (!content.toLowerCase().includes('<html') && !content.toLowerCase().includes('<!doctype html>')) {
      res.status(400).json({ error: 'File does not contain valid HTML' });
      return;
    }

    const siteId = uuidv4();
    const siteDir = path.join(PUBLIC_SITES_DIR, siteId);
    
    await ensureDir(siteDir);
    await fs.writeFile(path.join(siteDir, 'index.html'), buffer);

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
    const url = `${baseUrl}/sites/${siteId}/`;

    const newSite = await Site.create({
      siteId,
      originalName: originalname,
      url,
      size,
      inputMode: 'file',
      category: category || 'report',
    });

    res.status(201).json(newSite);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const uploadCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const { htmlCode, name, category } = req.body;

    if (!htmlCode || typeof htmlCode !== 'string' || htmlCode.trim() === '') {
      res.status(400).json({ error: 'HTML code is required' });
      return;
    }

    if (!htmlCode.toLowerCase().includes('<html') && !htmlCode.toLowerCase().includes('<body')) {
      res.status(400).json({ error: 'Code does not contain basic HTML structure' });
      return;
    }

    const siteId = uuidv4();
    const siteDir = path.join(PUBLIC_SITES_DIR, siteId);
    
    await ensureDir(siteDir);
    
    const buffer = Buffer.from(htmlCode, 'utf-8');
    await fs.writeFile(path.join(siteDir, 'index.html'), buffer);

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
    const url = `${baseUrl}/sites/${siteId}/`;

    const newSite = await Site.create({
      siteId,
      originalName: name || 'Pasted Code',
      url,
      size: buffer.length,
      inputMode: 'code',
      category: category || 'report',
    });

    res.status(201).json(newSite);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSites = async (req: Request, res: Response): Promise<void> => {
  try {
    const sites = await Site.find().sort({ uploadedAt: -1 });
    res.status(200).json(sites);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteSite = async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    
    if (typeof siteId !== 'string') {
      res.status(400).json({ error: 'Invalid Site ID' });
      return;
    }

    const site = await Site.findOne({ siteId });
    if (!site) {
      res.status(404).json({ error: 'Site not found' });
      return;
    }

    // Remove from DB
    await Site.deleteOne({ siteId });

    // Remove from disk
    const siteDir = path.join(PUBLIC_SITES_DIR, siteId);
    try {
      await fs.rm(siteDir, { recursive: true, force: true });
    } catch (fsError) {
      console.error(`Error deleting directory: ${siteDir}`, fsError);
    }

    res.status(200).json({ message: 'Site deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
