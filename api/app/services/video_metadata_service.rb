require "uri"
require "ipaddr"
require "resolv"

class VideoMetadataService
  # Match against the hostname only, not the full URL string.
  PLATFORM_HOST_PATTERNS = {
    "youtube"   => /\A(?:(?:www\.)?youtube\.com|youtu\.be)\z/i,
    "tiktok"    => /\A(?:www\.)?tiktok\.com\z/i,
    "instagram" => /\A(?:www\.)?instagram\.com\z/i,
    "facebook"  => /\A(?:www\.)?facebook\.com\z/i
  }.freeze

  PRIVATE_IP_RANGES = [
    IPAddr.new("127.0.0.0/8"),
    IPAddr.new("10.0.0.0/8"),
    IPAddr.new("172.16.0.0/12"),
    IPAddr.new("192.168.0.0/16"),
    IPAddr.new("169.254.0.0/16"),
    IPAddr.new("0.0.0.0/8"),
    IPAddr.new("100.64.0.0/10"),
    IPAddr.new("192.0.0.0/24"),
    IPAddr.new("198.18.0.0/15"),
    IPAddr.new("224.0.0.0/4"),
    IPAddr.new("240.0.0.0/4"),
    IPAddr.new("::/128"),
    IPAddr.new("::1/128"),
    IPAddr.new("fc00::/7"),
    IPAddr.new("fe80::/10"),
    IPAddr.new("ff00::/8")
  ].freeze

  BLOCKED_HOSTNAMES = /\A(localhost|ip6-localhost|ip6-loopback)\z/i

  REQUEST_TIMEOUT = 5 # seconds

  # User-Agent used for og:image scraping fallback.
  SCRAPE_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)".freeze

  def self.detect_platform(host)
    PLATFORM_HOST_PATTERNS.each { |p, re| return p if host.match?(re) }
    "other"
  end

  def self.fetch(url)
    uri = parse_and_validate_url!(url)
    platform = detect_platform(uri.host)
    metadata = case platform
               when "youtube"   then fetch_youtube(url)
               when "tiktok"    then fetch_oembed("https://www.tiktok.com/oembed", url)
               when "instagram" then fetch_instagram(url)
               when "facebook"  then fetch_facebook(url)
               else {}
               end
    metadata.merge(platform: platform)
  end

  # Fetches a description/caption string suitable for use as draft post content.
  # Returns nil when no API keys are configured or the platform is unsupported.
  def self.fetch_description(url)
    uri = parse_and_validate_url!(url)
    platform = detect_platform(uri.host)
    case platform
    when "youtube"   then fetch_youtube_description(url)
    when "instagram" then fetch_instagram_caption(url)
    when "facebook"  then fetch_facebook_description(url)
    end
  rescue StandardError
    nil
  end

  private_class_method def self.parse_and_validate_url!(url)
    uri = URI.parse(url)
    raise ArgumentError, "URL must use http or https" unless %w[http https].include?(uri.scheme)
    raise ArgumentError, "URL is missing a host" if uri.host.blank?
    raise ArgumentError, "Host not allowed" if uri.hostname.match?(BLOCKED_HOSTNAMES)

    addresses = addresses_for(uri.hostname)
    raise ArgumentError, "Could not resolve host" if addresses.empty?
    raise ArgumentError, "Private/reserved IP not allowed" if addresses.any? { |a| private_ip?(a) }

    uri
  rescue URI::InvalidURIError
    raise ArgumentError, "Invalid URL"
  end

  # An address written as numbers is checked as it is; a name is looked up first.
  private_class_method def self.addresses_for(host)
    IPAddr.new(host)
    [host]
  rescue IPAddr::InvalidAddressError
    Resolv.getaddresses(host)
  end

  # Returns true if the given IP is in a private or reserved range.
  private_class_method def self.private_ip?(address)
    ip = IPAddr.new(address).native # reads ::ffff:127.0.0.1 as 127.0.0.1
    PRIVATE_IP_RANGES.any? { |r| r.family == ip.family && r.include?(ip) }
  rescue IPAddr::InvalidAddressError
    true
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
      query: { id: video_id, key: ENV["YOUTUBE_API_KEY"], part: "snippet" },
      timeout: REQUEST_TIMEOUT
    )
    response.parsed_response.dig("items", 0, "snippet", "title")
  rescue StandardError
    nil
  end

  private_class_method def self.fetch_youtube_title_oembed(url)
    response = HTTParty.get("https://www.youtube.com/oembed", query: { url: url }, timeout: REQUEST_TIMEOUT)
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
    response = HTTParty.get(endpoint, query: { url: url, access_token: token }, timeout: REQUEST_TIMEOUT)
    return {} unless response.success?

    data = response.parsed_response
    { title: data["title"], thumbnail_url: data["thumbnail_url"] }
  rescue StandardError
    {}
  end

  private_class_method def self.fetch_oembed(endpoint, url)
    response = HTTParty.get(endpoint, query: { url: url }, timeout: REQUEST_TIMEOUT)
    return {} unless response.success?

    data = response.parsed_response
    { title: data["title"], thumbnail_url: data["thumbnail_url"] }
  rescue StandardError
    {}
  end

  ALLOWED_THUMBNAIL_SCHEMES = %w[http https].freeze
  MAX_REDIRECTS = 5

  # Extracts og:image from page HTML. Works for public Facebook/Instagram pages.
  # Returns {} silently on any error so callers always get a safe hash.
  private_class_method def self.fetch_og_image(url)
    current_url = url
    MAX_REDIRECTS.times do
      response = HTTParty.get(
        current_url,
        headers: { "User-Agent" => SCRAPE_UA },
        follow_redirects: false,
        timeout: REQUEST_TIMEOUT
      )

      if response.redirection?
        location = response.headers["location"].to_s
        # Resolve relative redirects against the current URL
        redirect_uri = URI.join(current_url, location)
        parse_and_validate_url!(redirect_uri.to_s)
        current_url = redirect_uri.to_s
        next
      end

      return {} unless response.success?

      html = response.body.to_s
      thumbnail = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)&.captures&.first ||
                  html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)&.captures&.first

      return {} unless thumbnail.present?
      return {} unless safe_thumbnail_url?(thumbnail)

      return { thumbnail_url: thumbnail }
    end
    {}
  rescue StandardError
    {}
  end

  private_class_method def self.fetch_youtube_description(url)
    return nil unless ENV["YOUTUBE_API_KEY"].present?

    video_id = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)&.captures&.first
    return nil unless video_id

    response = HTTParty.get(
      "https://www.googleapis.com/youtube/v3/videos",
      query: { id: video_id, key: ENV["YOUTUBE_API_KEY"], part: "snippet" },
      timeout: REQUEST_TIMEOUT
    )
    response.parsed_response.dig("items", 0, "snippet", "description").presence
  rescue StandardError
    nil
  end

  private_class_method def self.fetch_instagram_caption(url)
    token = ENV["FACEBOOK_ACCESS_TOKEN"]
    return nil unless token.present?

    response = HTTParty.get(
      "https://graph.facebook.com/v18.0/instagram_oembed",
      query: { url: url, access_token: token },
      timeout: REQUEST_TIMEOUT
    )
    return nil unless response.success?

    response.parsed_response["title"].presence
  rescue StandardError
    nil
  end

  private_class_method def self.fetch_facebook_description(url)
    token = ENV["FACEBOOK_ACCESS_TOKEN"]
    return nil unless token.present?

    response = HTTParty.get(
      "https://graph.facebook.com/v18.0/oembed_video",
      query: { url: url, access_token: token },
      timeout: REQUEST_TIMEOUT
    )
    return nil unless response.success?

    response.parsed_response["title"].presence
  rescue StandardError
    nil
  end

  # Validates that a thumbnail URL uses an allowed scheme and does not point to a private host.
  private_class_method def self.safe_thumbnail_url?(url)
    parse_and_validate_url!(url)
    true
  rescue ArgumentError
    false
  end
end
