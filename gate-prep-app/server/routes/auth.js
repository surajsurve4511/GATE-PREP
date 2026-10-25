const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many requests, please try again later.' }
});

const JWT_SECRET = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';

const generateTokens = (user) => {
  const payload = { id: user.id, email: user.email, name: user.name, role: user.role };
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
  const refreshToken = crypto.randomBytes(32).toString('hex');
  return { accessToken, refreshToken };
};

router.post('/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password, name, role = 'STUDENT' } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    if (role !== 'STUDENT') {
      return res.status(403).json({ error: 'Mentors and parents must use invite codes to register.' });
    }

    const [existingRows] = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingRows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    
    const [, insertedRows] = await db.query(
      `INSERT INTO users (email, password_hash, name, role) 
       VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, avatar_url`,
      [email, passwordHash, name, role]
    );

    const user = insertedRows[0];
    const { accessToken, refreshToken } = generateTokens(user);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
      [user.id, refreshToken, expiresAt]
    );

    res.status(201).json({ user, accessToken, refreshToken });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    const [users] = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
      [user.id, refreshToken, expiresAt]
    );

    const userProfile = { id: user.id, email: user.email, name: user.name, role: user.role, avatar_url: user.avatar_url };
    res.json({ user: userProfile, accessToken, refreshToken });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/auth/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Missing refresh token' });
    }

    const [tokens] = await db.query('SELECT * FROM refresh_tokens WHERE token = $1', [refreshToken]);
    if (tokens.length === 0) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const tokenRecord = tokens[0];
    if (new Date(tokenRecord.expires_at) < new Date()) {
      await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
      return res.status(401).json({ error: 'Refresh token expired' });
    }

    const [users] = await db.query('SELECT id, email, name, role FROM users WHERE id = $1', [tokenRecord.user_id]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    const user = users[0];
    const payload = { id: user.id, email: user.email, name: user.name, role: user.role };
    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    res.json({ accessToken });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/auth/logout', authMiddleware, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/auth/me', authMiddleware, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, email, name, role, avatar_url, created_at FROM users WHERE id = $1', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(users[0]);
  } catch (error) {
    console.error('Get ME error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/auth/me', authMiddleware, async (req, res) => {
  try {
    const { name, avatar_url } = req.body;
    const updates = [];
    const values = [];
    let paramIdx = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIdx++}`);
      values.push(name);
    }
    if (avatar_url !== undefined) {
      updates.push(`avatar_url = $${paramIdx++}`);
      values.push(avatar_url);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(req.user.id);
    const [, updatedRows] = await db.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIdx} RETURNING id, email, name, role, avatar_url, created_at`,
      values
    );

    res.json(updatedRows[0]);
  } catch (error) {
    console.error('Update ME error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/auth/invite', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') {
      return res.status(403).json({ error: 'Only students can create invite codes' });
    }

    const { role_for } = req.body;
    if (role_for !== 'MENTOR' && role_for !== 'PARENT') {
      return res.status(400).json({ error: 'Invalid role for invite' });
    }

    const code = crypto.randomBytes(4).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await db.query(
      `INSERT INTO invite_codes (code, student_id, role_for, expires_at) VALUES ($1, $2, $3, $4)`,
      [code, req.user.id, role_for, expiresAt]
    );

    res.json({ code, expires_at: expiresAt });
  } catch (error) {
    console.error('Invite error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/auth/redeem-invite', async (req, res) => {
  try {
    const { email, password, name, code } = req.body;
    
    if (!email || !password || !name || !code) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const [invites] = await db.query('SELECT * FROM invite_codes WHERE code = $1 AND used_by IS NULL AND expires_at > CURRENT_TIMESTAMP', [code]);
    if (invites.length === 0) {
      return res.status(400).json({ error: 'Invalid, used, or expired invite code' });
    }

    const invite = invites[0];

    const [existingRows] = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingRows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = invite.role_for;

    const [, insertedRows] = await db.query(
      `INSERT INTO users (email, password_hash, name, role) 
       VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, avatar_url`,
      [email, passwordHash, name, role]
    );

    const user = insertedRows[0];

    await db.query('UPDATE invite_codes SET used_by = $1 WHERE id = $2', [user.id, invite.id]);

    if (role === 'MENTOR') {
      await db.query('INSERT INTO mentor_assignments (mentor_id, student_id) VALUES ($1, $2)', [user.id, invite.student_id]);
    } else if (role === 'PARENT') {
      await db.query('INSERT INTO parent_links (parent_id, student_id) VALUES ($1, $2)', [user.id, invite.student_id]);
    }

    const { accessToken, refreshToken } = generateTokens(user);

    const tokenExpiresAt = new Date();
    tokenExpiresAt.setDate(tokenExpiresAt.getDate() + 7);

    await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
      [user.id, refreshToken, tokenExpiresAt]
    );

    res.status(201).json({ user, accessToken, refreshToken });
  } catch (error) {
    console.error('Redeem invite error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
