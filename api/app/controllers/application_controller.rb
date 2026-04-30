class ApplicationController < ActionController::API
  before_action :authenticate!

  private

  def authenticate!
    token = request.headers["Authorization"]&.split(" ")&.last
    return render_unauthorized unless token

    payload = JWT.decode(
      token,
      ENV["SUPABASE_JWT_SECRET"],
      true,
      { algorithm: "HS256" }
    ).first

    @current_user_id = payload["sub"]
  rescue JWT::DecodeError
    render_unauthorized
  end

  def render_unauthorized
    render json: { error: "Unauthorized" }, status: :unauthorized
  end
end
