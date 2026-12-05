require "net/http"
require "json"
require "openssl"

module Api
  module V1
    class AuthController < ApplicationController
      skip_before_action :authenticate!, only: %i[github_auth_url github_callback]

      STATE_TTL = 600 # 10 minutes
      # App tokens cannot be revoked, so they are kept short-lived.
      APP_TOKEN_TTL = 7.days

      GITHUB_ALLOWED_ERROR_DESCRIPTIONS = [
        "The code passed is incorrect or expired.",
        "Redirect URI mismatch.",
        "The permission 'user:email' is required."
      ].freeze

      # GET /api/v1/auth/github
      # Generates a signed state token and returns the GitHub OAuth URL.
      # Frontend must redirect the user to auth_url and store state for validation.
      def github_auth_url
        state       = generate_signed_state
        client_id   = ENV.fetch("GITHUB_CLIENT_ID")
        callback    = ENV.fetch("GITHUB_CALLBACK_URL", "#{request.base_url}/auth/github/callback")
        qs          = URI.encode_www_form(
          client_id:    client_id,
          redirect_uri: callback,
          scope:        "read:user user:email",
          state:        state,
          allow_signup: "true"
        )
        render json: { state: state, auth_url: "https://github.com/login/oauth/authorize?#{qs}" }
      end

      # POST /api/v1/auth/github/callback
      def github_callback
        code  = params[:code]
        state = params[:state]
        error = params[:error]

        if error.present?
          error_desc = params[:error_description]
          safe_error_desc = GITHUB_ALLOWED_ERROR_DESCRIPTIONS.include?(error_desc) ? error_desc : "GitHub authorization failed"

          return render json: {
            error: "GitHub authorization failed",
            error_description: safe_error_desc
          }, status: :unauthorized
        end

        return render json: { error: "Missing authorization code" }, status: :bad_request unless code.present?

        unless state.present? && valid_signed_state?(state)
          return render json: { error: "Invalid or expired state parameter" }, status: :bad_request
        end

        token_response = exchange_code_for_token(code)
        return render json: token_response, status: :unauthorized if token_response[:error]

        user_info = fetch_user_info(token_response[:access_token])
        return render json: user_info, status: :unauthorized if user_info[:error]

        app_token = issue_app_token("github:#{user_info[:id]}")

        render json: {
          success:   true,
          user: {
            id:         user_info[:id],
            login:      user_info[:login],
            email:      user_info[:email],
            avatar_url: user_info[:avatar_url],
            name:       user_info[:name]
          },
          app_token: app_token
        }, status: :ok
      end

      private

      def generate_signed_state
        nonce     = SecureRandom.hex(16)
        timestamp = Time.now.to_i.to_s
        payload   = "#{nonce}.#{timestamp}"
        sig       = OpenSSL::HMAC.hexdigest("sha256", ENV["SECRET_KEY_BASE"], payload)
        "#{payload}.#{sig}"
      end

      def valid_signed_state?(state)
        parts = state.split(".")
        return false unless parts.length == 3

        nonce, timestamp_str, sig = parts
        timestamp = timestamp_str.to_i
        return false if (Time.now.to_i - timestamp) > STATE_TTL || timestamp > Time.now.to_i

        expected = OpenSSL::HMAC.hexdigest("sha256", ENV["SECRET_KEY_BASE"], "#{nonce}.#{timestamp_str}")
        ActiveSupport::SecurityUtils.secure_compare(sig, expected)
      end

      def issue_app_token(user_id)
        now = Time.now.to_i
        payload = { sub: user_id, iat: now, exp: now + APP_TOKEN_TTL.to_i }
        JWT.encode(payload, ENV["SECRET_KEY_BASE"], "HS256")
      end

      def exchange_code_for_token(code)
        uri  = URI("https://github.com/login/oauth/access_token")
        http = Net::HTTP.new(uri.host, uri.port)
        http.use_ssl = true
        http.open_timeout = 5
        http.read_timeout = 10

        req = Net::HTTP::Post.new(uri.path)
        req["Accept"] = "application/json"
        req.set_form_data(
          client_id:     ENV["GITHUB_CLIENT_ID"],
          client_secret: ENV["GITHUB_CLIENT_SECRET"],
          code:          code
        )

        result = JSON.parse(http.request(req).body, symbolize_names: true)
        if result[:error]
          error_desc = result[:error_description]
          safe_error_desc = GITHUB_ALLOWED_ERROR_DESCRIPTIONS.include?(error_desc) ? error_desc : "OAuth exchange failed"
          { error: result[:error], error_description: safe_error_desc }
        else
          { access_token: result[:access_token], token_type: result[:token_type], scope: result[:scope] }
        end
      rescue StandardError => e
        Rails.logger.error "GitHub OAuth error: #{e.message}"
        { error: "Failed to exchange code for token", error_description: "OAuth exchange failed" }
      end

      def fetch_user_info(access_token)
        uri  = URI("https://api.github.com/user")
        http = Net::HTTP.new(uri.host, uri.port)
        http.use_ssl = true
        http.open_timeout = 5
        http.read_timeout = 10

        req = Net::HTTP::Get.new(uri.path)
        req["Authorization"] = "Bearer #{access_token}"
        req["User-Agent"]    = "ForgetMeNotReels"
        req["Accept"]        = "application/json"

        response = http.request(req)
        result   = JSON.parse(response.body, symbolize_names: true)
        
        if response.code.to_i >= 400
          { error: "Failed to fetch user info", error_description: "Could not retrieve GitHub profile" }
        else
          result
        end
      rescue StandardError => e
        Rails.logger.error "GitHub user info error: #{e.message}"
        { error: "Failed to fetch user info", error_description: "Could not retrieve GitHub profile" }
      end
    end
  end
end
