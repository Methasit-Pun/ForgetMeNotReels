const express = require('express');
const router = express.Router();
const { getPlaylistVideos } = require('../services/youtubeService');
const { getTranscript } = require('../services/transcriptService');
const { appendRows, getAllRows } = require('../services/sheetsService');
const parsePlaylistId = require('../utils/parsePlaylistId');

// POST /api/playlist — fetch playlist, get transcripts, save to Sheets
router.post('/playlist', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'Missing url in request body' });
  }

  let playlistId;
  try {
    playlistId = parsePlaylistId(url);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  let videos;
  try {
    videos = await getPlaylistVideos(playlistId);
  } catch (err) {
    return res.status(502).json({ error: `YouTube API error: ${err.message}` });
  }

  // Fetch transcript for each video sequentially
  for (const video of videos) {
    video.transcript = await getTranscript(video.videoId);
    video.savedAt = new Date().toISOString();
  }

  try {
    await appendRows(videos);
  } catch (err) {
    return res.status(502).json({ error: `Google Sheets error: ${err.message}` });
  }

  res.json({ success: true, count: videos.length });
});

// GET /api/videos — read all saved videos from Sheets
router.get('/videos', async (req, res) => {
  try {
    const rows = await getAllRows();
    res.json(rows);
  } catch (err) {
    res.status(502).json({ error: `Failed to read sheet: ${err.message}` });
  }
});

module.exports = router;
