const { YoutubeTranscript } = require('youtube-transcript');

/**
 * Fetch and join transcript for a given videoId.
 * Returns the full transcript as a single string.
 * Returns "[transcript unavailable]" on error so one failure doesn't abort the batch.
 */
async function getTranscript(videoId) {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    return segments.map((s) => s.text).join(' ');
  } catch {
    return '[transcript unavailable]';
  }
}

module.exports = { getTranscript };
