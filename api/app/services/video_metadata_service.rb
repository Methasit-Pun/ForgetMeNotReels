class VideoMetadataService
  PLATFORM_PATTERNS = {
    "youtube"   => /(?:youtube\.com|youtu\.be)/,
    "tiktok"    => /tiktok\.com/,
    "instagram" => /instagram\.com/,
    "facebook"  => /facebook\.com/
  }.freeze

  # User-Agent used for og:image scraping fallback.
  SCRAPE_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)".freeze

  def self.detect_platform(url)
    PLATFORM_PATTERNS.each { |p, re| return p if url.match?(re) }
    "other"
  end

  def self.fetch(url)
    platform = detect_platform(url)
    metadata = case platform
               when "youtube"   then fetch_youtube(url)
               when "tiktok"    then fetch_oembed("https://www.tiktok.com/oembed", url)
               when "instagram" then fetch_instagram(url)
               when "facebook"  then fetch_facebook(url)
               else {}
               end
    metadata.merge(platform: platform)
  end

  private_class_method def self.fetch_youtube(url)
    video_id = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)&.captures&.first
    return {} unless video_id

    thumbnail_url = "https://img.youtube.com/vi/#{video_id}/hqdefault.jpg"
    title = ENV["YOUTUBE_API_KEY"].present? ? fetch_youtube_title(video_id) : fetch_youtube_title_oembed(url)
    { title: title, thumbnail_url: thumbnail_url }
  end

  private_class_method def self.fetch_youtube_title(video_id)
    response = HTTParty.get(
      "https://www.googleapis.com/youtube/v3/videos",
      query: { id: video_id, key: ENV["YOUTUBE_API_KEY"], part: "snippet" }
    )
    response.parsed_response.dig("items", 0, "snippet", "title")
  rescue StandardError
    nil
  end

  private_class_method def self.fetch_youtube_title_oembed(url)
    response = HTTParty.get("https://www.youtube.com/oembed", query: { url: url })
    response.success? ? response.parsed_response["title"] : nil
  rescue StandardError
    nil
  end

  # Facebook Graph API oEmbed (v18.0) requires a Facebook App access token.
  # Falls back to og:image scraping for public pages when no token is configured.
  private_class_method def self.fetch_facebook(url)
    token = ENV["FACEBOOK_ACCESS_TOKEN"]
    if token.present?
      result = fetch_oembed_with_token("https://graph.facebook.com/v18.0/oembed_video", url, token)
      return result unless result.empty?
    end
    fetch_og_image(url)
  end

  # Instagram oEmbed (Graph API) uses the same Facebook App access token.
  # Falls back to og:image scraping for public posts when no token is configured.
  private_class_method def self.fetch_instagram(url)
    token = ENV["FACEBOOK_ACCESS_TOKEN"]
    if token.present?
      result = fetch_oembed_with_token("https://graph.facebook.com/v18.0/instagram_oembed", url, token)
      return result unless result.empty?
    end
    fetch_og_image(url)
  end

  private_class_method def self.fetch_oembed_with_token(endpoint, url, token)
    response = HTTParty.get(endpoint, query: { url: url, access_token: token })
    return {} unless response.success?

    data = response.parsed_response
    { title: data["title"], thumbnail_url: data["thumbnail_url"] }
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

  # Extracts og:image from page HTML. Works for public Facebook/Instagram pages.
  # Returns {} silently on any error so callers always get a safe hash.
  private_class_method def self.fetch_og_image(url)
    response = HTTParty.get(
      url,
      headers: { "User-Agent" => SCRAPE_UA },
      follow_redirects: true,
      timeout: 5
    )
    return {} unless response.success?

    html = response.body.to_s
    thumbnail = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)&.captures&.first ||
                html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)&.captures&.first
    thumbnail.present? ? { thumbnail_url: thumbnail } : {}
  rescue StandardError
    {}
  end
end
