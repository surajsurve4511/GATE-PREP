const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const DEFAULT_LOCAL_ROOTS = [
  {
    id: 1,
    name: 'Root Library (GATE PREP)',
    path: '/home/suraj/Suraj/MY_OS/GATE PREP',
    type: 'FOLDER',
    category: 'root'
  },
  {
    id: 2,
    name: 'Study Documents',
    path: '/home/suraj/Suraj/MY_OS/GATE PREP/docs',
    type: 'FOLDER',
    category: 'docs'
  }
];

const ALLOWED_BASES = [
  '/home/suraj/Suraj/MY_OS/GATE PREP',
  '/home/suraj/Documents'
];

router.get('/library/roots', authMiddleware, async (req, res) => {
  try {
    let rows = [];
    try {
      const [dbRows] = await db.query('SELECT * FROM library_paths WHERE user_id = ?', [req.user.id]);
      rows = dbRows || [];
    } catch (dbErr) {
      console.warn('DB query for library_paths failed, using local fallback roots:', dbErr.message);
    }

    const validRows = rows.filter(r => r && r.path && fs.existsSync(r.path));

    if (validRows.length === 0) {
      const activeDefaults = DEFAULT_LOCAL_ROOTS.filter(r => fs.existsSync(r.path));
      return res.json(activeDefaults);
    }

    for (const defRoot of DEFAULT_LOCAL_ROOTS) {
      if (fs.existsSync(defRoot.path) && !validRows.some(r => path.resolve(r.path) === path.resolve(defRoot.path))) {
        validRows.unshift(defRoot);
      }
    }

    res.json(validRows);
  } catch (err) {
    console.error('Error fetching library roots:', err.message);
    const activeDefaults = DEFAULT_LOCAL_ROOTS.filter(r => fs.existsSync(r.path));
    res.json(activeDefaults);
  }
});

router.post('/library/roots', authMiddleware, async (req, res) => {
  const { name, path, type, category } = req.body;
  try {
    const [result] = await db.query('INSERT INTO library_paths (name, path, type, category, user_id) VALUES (?, ?, ?, ?, ?) RETURNING id', [name, path, type, category, req.user.id]);
    res.json({ id: result.insertId, name, path, type, category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/library/list', authMiddleware, async (req, res) => {
  const dirPath = req.query.path;
  if (!dirPath) return res.status(400).json({ error: 'Path required' });

  try {
    const resolvedPath = path.resolve(dirPath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Path not found' });
    }

    const stat = fs.statSync(resolvedPath);
    if (!stat.isDirectory()) {
      return res.status(400).json({ error: 'Path is not a directory' });
    }

    const items = fs.readdirSync(resolvedPath, { withFileTypes: true }).map(dirent => ({
      name: dirent.name,
      isDirectory: dirent.isDirectory(),
      path: path.join(resolvedPath, dirent.name)
    }));

    items.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });

    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/library/open', authMiddleware, (req, res) => {
  const filePath = req.query.path;
  if (!filePath) {
    return res.status(400).json({ error: 'Path parameter is required' });
  }

  const resolvedPath = path.resolve(filePath);
  
  // Fix path traversal vulnerability
  const isAllowed = ALLOWED_BASES.some(base => resolvedPath.startsWith(path.resolve(base)));
  if (!isAllowed) {
    return res.status(403).json({ error: 'Access denied' });
  }

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: `File not found: ${filePath}` });
  }

  try {
    const stat = fs.statSync(resolvedPath);
    if (stat.isDirectory()) {
      return res.status(400).json({ error: 'Specified path is a directory, not a file' });
    }

    res.setHeader('Content-Disposition', 'inline');
    res.sendFile(resolvedPath, (err) => {
      if (err && !res.headersSent) {
        res.status(500).json({ error: `Failed to send file: ${err.message}` });
      }
    });
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
});

module.exports = router;
