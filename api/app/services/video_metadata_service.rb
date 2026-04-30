class VideoMetadataService
  PLATFORM_PATTERNS = {
    "youtube"   => /(?:youtube\.com|youtu\.be)/,
    "instagram" => /instagram\.com/,
    "facebook"  => /facebook\.com/
  }.freeze

  def self.detect_platform(url)
    PLATFORM_PATTERNS.each { |p, re| return p if url.match?(re) }
    "other"
  end

  def self.fetch(url)
    platform = detect_platform(url)
    metadata = case platform
               when "youtube"   then fetch_youtube(url)
               when "instagram" then fetch_oembed("https://api.instagram.com/oembed", url)
               when "facebook"  then fetch_oembed("https://www.facebook.com/plugins/video/oembed.json", url)
               else {}
               end
    metadata.merge(platform: platform)
  end

  private_class_method def self.fetch_youtube(url)
    video_id = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)&.captures&.first
    return {} unless video_id

    response = HTTParty.get(
      "https://www.googleapis.com/youtube/v3/videos",
      query: { id: video_id, key: ENV["YOUTUBE_API_KEY"], part: "snippet" }
    )
    snippet = response.parsed_response.dig("items", 0, "snippet")
    return {} unless snippet

    { title: snippet["title"], thumbnail_url: snippet.dig("thumbnails", "medium", "url") }
  rescue StandardError
    {}
  end

  private_class_method def self.fetch_oembed(endpoint, url)
    response = HTTParty.get(endpoint, query: { url: url })
    return {} unless response.success?

    data = response.parsed_response
    { title: data["title"], thumbnail_url: data["thumbnail_url"] }
  rescue StandardError
    {}
  end
end
