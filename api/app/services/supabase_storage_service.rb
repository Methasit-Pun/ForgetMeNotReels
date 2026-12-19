require "digest"
require "json"
require "net/http"
require "uri"

# Stores user-uploaded clip covers in a public Supabase Storage bucket.
# Public objects are intentional: thumbnail_url must remain directly usable by an <img>.
class SupabaseStorageService
  MAX_FILE_SIZE = 4.megabytes
  DEFAULT_BUCKET = "clip-covers"
  ALLOWED_TYPES = {
    "image/jpeg" => :jpeg,
    "image/png" => :png,
    "image/webp" => :webp
  }.freeze

  class InvalidUploadError < StandardError; end
  class StorageError < StandardError; end

  class << self
    def upload_thumbnail(upload, user_id:, clip_id:)
      content_type, body = validated_image(upload)
      ensure_public_bucket!

      # Hash the account id so a public URL never exposes an email-like or provider id.
      account_path = Digest::SHA256.hexdigest(user_id.to_s)
      object_path = "#{account_path}/#{clip_id}/cover"
      response = request(
        :post,
        "/storage/v1/object/#{bucket}/#{object_path}",
        body: body,
        headers: { "Content-Type" => content_type, "x-upsert" => "true" }
      )
      raise StorageError, response_error(response, "Cover upload failed") unless response.is_a?(Net::HTTPSuccess)

      # The version query invalidates browser/CDN caches when a cover is replaced.
      "#{supabase_url}/storage/v1/object/public/#{bucket}/#{object_path}?v=#{Time.now.to_i}"
    end

    private

    def validated_image(upload)
      raise InvalidUploadError, "Choose an image to upload" unless upload.respond_to?(:read)
      raise InvalidUploadError, "Image must be 4 MB or smaller" if upload.size.to_i > MAX_FILE_SIZE

      content_type = upload.content_type.to_s.downcase
      expected_type = ALLOWED_TYPES[content_type]
      raise InvalidUploadError, "Image must be a JPEG, PNG, or WebP file" unless expected_type

      body = upload.read(MAX_FILE_SIZE + 1)
      upload.rewind if upload.respond_to?(:rewind)
      raise InvalidUploadError, "Image must be 4 MB or smaller" if body.bytesize > MAX_FILE_SIZE
      raise InvalidUploadError, "The selected file is empty" if body.empty?
      raise InvalidUploadError, "File contents do not match the image type" unless image_type(body) == expected_type

      [content_type, body]
    end

    def image_type(body)
      bytes = body.b
      return :jpeg if bytes.start_with?("\xFF\xD8\xFF".b)
      return :png if bytes.start_with?("\x89PNG\r\n\x1A\n".b)
      return :webp if bytes.start_with?("RIFF".b) && bytes.byteslice(8, 4) == "WEBP".b
    end

    def ensure_public_bucket!
      response = request(:get, "/storage/v1/bucket/#{bucket}")
      if response.is_a?(Net::HTTPSuccess)
        details = JSON.parse(response.body)
        raise StorageError, "Supabase bucket #{bucket} must be public" unless details["public"]
        return
      end

      unless response.code.to_i == 404 || response.body.to_s.match?(/not[ -]?found/i)
        raise StorageError, response_error(response, "Could not check the cover bucket")
      end

      create = request(
        :post,
        "/storage/v1/bucket",
        body: {
          id: bucket,
          name: bucket,
          public: true,
          file_size_limit: MAX_FILE_SIZE,
          allowed_mime_types: ALLOWED_TYPES.keys
        }.to_json,
        headers: { "Content-Type" => "application/json" }
      )
      return if create.is_a?(Net::HTTPSuccess) || create.code.to_i == 409

      raise StorageError, response_error(create, "Could not create the cover bucket")
    rescue JSON::ParserError
      raise StorageError, "Supabase returned an invalid bucket response"
    end

    def request(method, path, body: nil, headers: {})
      uri = URI("#{supabase_url}#{path}")
      request_class = { get: Net::HTTP::Get, post: Net::HTTP::Post }.fetch(method)
      http_request = request_class.new(uri)
      http_request["apikey"] = service_role_key
      http_request["Authorization"] = "Bearer #{service_role_key}"
      headers.each { |name, value| http_request[name] = value }
      http_request.body = body if body

      Net::HTTP.start(
        uri.host,
        uri.port,
        use_ssl: uri.scheme == "https",
        open_timeout: 5,
        read_timeout: 20
      ) { |http| http.request(http_request) }
    rescue Net::OpenTimeout, Net::ReadTimeout, SocketError, SystemCallError => e
      raise StorageError, "Supabase Storage is unavailable: #{e.message}"
    end

    def response_error(response, fallback)
      parsed = JSON.parse(response.body)
      parsed["message"].presence || parsed["error"].presence || fallback
    rescue JSON::ParserError
      fallback
    end

    def supabase_url
      value = ENV["SUPABASE_URL"].to_s.chomp("/")
      raise StorageError, "SUPABASE_URL is not configured" if value.empty?
      value
    end

    def service_role_key
      value = ENV["SUPABASE_SERVICE_ROLE_KEY"].to_s
      raise StorageError, "SUPABASE_SERVICE_ROLE_KEY is not configured" if value.empty?
      value
    end

    def bucket
      ENV.fetch("SUPABASE_STORAGE_BUCKET", DEFAULT_BUCKET)
    end
  end
end
