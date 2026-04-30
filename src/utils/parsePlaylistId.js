/**
 * Extract a YouTube playlist ID from a URL or bare ID string.
 * Accepts formats like:
 *   https://www.youtube.com/playlist?list=PLxxxxxx
 *   https://www.youtube.com/watch?v=xxx&list=PLxxxxxx
 *   PLxxxxxx  (bare ID)
 */
function parsePlaylistId(input) {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid playlist URL or ID');
  }

  const trimmed = input.trim();

  // Try extracting list= param from a URL
  try {
    const url = new URL(trimmed);
    const listParam = url.searchParams.get('list');
    if (listParam) return listParam;
  } catch {
    // Not a valid URL — fall through to bare ID check
  }

  // Accept bare playlist IDs (typically start with PL, FL, UU, RD, etc.)
  if (/^[A-Za-z0-9_-]{10,}$/.test(trimmed)) {
    return trimmed;
  }

  throw new Error('Could not extract a playlist ID from the provided input');
}

module.exports = parsePlaylistId;
