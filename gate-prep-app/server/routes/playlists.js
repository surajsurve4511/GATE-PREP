const express = require('express');
const router = express.Router();
const db = require('../db');
const yts = require('yt-search');
const { authMiddleware } = require('../middleware/auth');

router.post('/playlists', authMiddleware, async (req, res) => {
  const { url, subject_id } = req.body;
  try {
    let playlistId = url;
    try {
      const urlObj = new URL(url);
      const listParam = urlObj.searchParams.get("list");
      if (listParam) playlistId = listParam;
    } catch (e) {}

    if (!playlistId) return res.status(400).json({ error: "Invalid Playlist URL" });

    const playlist = await yts({ listId: playlistId });

    if (!playlist || !playlist.videos || playlist.videos.length === 0) {
      throw new Error("Failed to fetch playlist or playlist is empty");
    }

    await db.query(
      `INSERT INTO playlists (id, title, url, thumbnail, subject_id, user_id)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id, user_id)
       DO UPDATE SET title = EXCLUDED.title, thumbnail = EXCLUDED.thumbnail`,
      [playlistId, playlist.title, playlist.url, playlist.thumbnail || '', subject_id, req.user.id]
    );

    for (let index = 0; index < playlist.videos.length; index++) {
      const item = playlist.videos[index];
      await db.query(
        `INSERT INTO playlist_videos (id, playlist_id, title, thumbnail, position, user_id)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id, user_id) DO NOTHING`,
        [item.videoId, playlistId, item.title, item.thumbnail || '', index, req.user.id]
      );
    }

    res.json({ success: true, playlistId: playlistId, title: playlist.title });
  } catch (err) {
    console.error("Playlist Error:", err);
    res.status(500).json({ error: err.message || "Failed to load playlist" });
  }
});

router.delete('/playlists/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM playlists WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/playlists', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT 
        p.*, 
        COUNT(pv.id) as total_videos, 
        SUM(CASE WHEN pv.is_completed = TRUE THEN 1 ELSE 0 END) as completed_videos 
      FROM playlists p 
      LEFT JOIN playlist_videos pv ON p.id = pv.playlist_id AND pv.user_id = p.user_id
      WHERE p.user_id = ?
      GROUP BY p.id, p.title, p.url, p.thumbnail, p.subject_id, p.created_at
      ORDER BY p.created_at DESC
    `;
    const [rows] = await db.query(query, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/playlists/:id', authMiddleware, async (req, res) => {
  try {
    const [playlist] = await db.query('SELECT * FROM playlists WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    const [videos] = await db.query('SELECT * FROM playlist_videos WHERE playlist_id = ? AND user_id = ? ORDER BY position ASC', [req.params.id, req.user.id]);

    if (playlist.length === 0) return res.status(404).json({ error: "Playlist not found" });

    res.json({ ...playlist[0], videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/playlists/video/toggle', authMiddleware, async (req, res) => {
  const { video_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM playlist_videos WHERE id = ? AND user_id = ?', [video_id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: "Video not found" });

    const newState = !existing[0].is_completed;
    await db.query('UPDATE playlist_videos SET is_completed = ? WHERE id = ? AND user_id = ?', [newState, video_id, req.user.id]);

    res.json({ success: true, is_completed: newState });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
