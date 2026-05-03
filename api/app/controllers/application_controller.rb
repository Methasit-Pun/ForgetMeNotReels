require "net/http"

class ApplicationController < ActionController::API
  before_action :authenticate!

  private

  # Fetched once per process, cached for the lifetime of the server.
  # Supabase rotates keys rarely; restart the server if you ever need a refresh.
  def self.supabase_jwks
    @supabase_jwks ||= begin
      uri  = URI("#{ENV['SUPABASE_URL']}/auth/v1/.well-known/jwks.json")
      body = Net::HTTP.get(uri)
      JSON.parse(body, symbolize_names: true)
    end
  end

  def authenticate!
    token = request.headers["Authorization"]&.split(" ")&.last
    return render_unauthorized unless token

    # Try Supabase JWT (Google OAuth users)
    begin
      payload = JWT.decode(
        token, nil, true,
        algorithms: %w[ES256 RS256],
        jwks: self.class.supabase_jwks
      ).first
      @current_user_id = payload["sub"]
      return
    rescue JWT::DecodeError
      # Not a Supabase token — try app token below
    end

    # Try app-issued JWT (GitHub OAuth users)
    payload = JWT.decode(
      token, ENV["SECRET_KEY_BASE"], true,
      algorithms: ["HS256"]
    ).first
    @current_user_id = payload["sub"]
  rescue JWT::DecodeError
    render_unauthorized
  end

  def render_unauthorized
    render json: { error: "Unauthorized" }, status: :unauthorized
  end
end
