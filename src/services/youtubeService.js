const { google } = require('googleapis');

const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY,
});

/**
 * Fetch all videos from a YouTube playlist (up to 200).
 * Returns array of { videoId, title, description, thumbnail }
 */
async function getPlaylistVideos(playlistId) {
  const videos = [];
  let pageToken = undefined;

  do {
    const response = await youtube.playlistItems.list({
      part: 'snippet',
      playlistId,
      maxResults: 50,
      pageToken,
    });

    for (const item of response.data.items) {
      const snippet = item.snippet;
      videos.push({
        videoId: snippet.resourceId.videoId,
        title: snippet.title,
        description: snippet.description || '',
        thumbnail:
          snippet.thumbnails?.medium?.url ||
          snippet.thumbnails?.default?.url ||
          '',
      });
    }

    pageToken = response.data.nextPageToken;
  } while (pageToken && videos.length < 200);

  return videos;
}

module.exports = { getPlaylistVideos };
