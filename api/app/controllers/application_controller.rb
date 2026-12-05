require "net/http"

class ApplicationController < ActionController::API
  before_action :authenticate!

  JWKS_TTL     = 3600
  JWKS_MUTEX   = Mutex.new

  private

  def self.supabase_jwks
    JWKS_MUTEX.synchronize do
      if @supabase_jwks.nil? || Time.now.to_i - @supabase_jwks_fetched_at.to_i > JWKS_TTL
        uri = URI("#{ENV['SUPABASE_URL']}/auth/v1/.well-known/jwks.json")
        body = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https", open_timeout: 5, read_timeout: 5) { |http| http.get(uri.path).body }
        @supabase_jwks = JSON.parse(body, symbolize_names: true)
        @supabase_jwks_fetched_at = Time.now
      end
    end
    @supabase_jwks
  end

  def authenticate!
    token = request.headers["Authorization"]&.split(" ")&.last
    return render_unauthorized unless token

    # Try Supabase JWT (Google OAuth users)
    begin
      payload = JWT.decode(
        token, nil, true,
        algorithms: %w[ES256 RS256],
        jwks: self.class.supabase_jwks,
        iss: "#{ENV['SUPABASE_URL'].to_s.chomp('/')}/auth/v1", verify_iss: true,
        aud: "authenticated", verify_aud: true
      ).first
      @current_user_id = payload["sub"]
      return
    rescue JWT::DecodeError
      # Not a Supabase token — try app token below
    end

    # Try app-issued JWT (GitHub OAuth users)
    key = ENV["SECRET_KEY_BASE"].to_s
    return render_unauthorized if key.empty?

    payload = JWT.decode(
      token, key, true,
      algorithms: ["HS256"]
    ).first

    # Ensure this token was actually issued for a GitHub user
    raise JWT::DecodeError, "Invalid token subject" unless payload["sub"]&.start_with?("github:")

    @current_user_id = payload["sub"]
  rescue JWT::DecodeError
    render_unauthorized
  end

  def render_unauthorized
    render json: { error: "Unauthorized" }, status: :unauthorized
  end
end
