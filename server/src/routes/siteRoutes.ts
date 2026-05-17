import { Router } from 'express';
import multer from 'multer';
import { uploadFile, uploadCode, getSites, deleteSite } from '../controllers/siteController';

const router = Router();

// Store file in memory to validate before saving to disk
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/upload/file', upload.single('file'), uploadFile);
router.post('/upload/code', uploadCode);
router.get('/sites', getSites);
router.delete('/sites/:siteId', deleteSite);

export default router;
