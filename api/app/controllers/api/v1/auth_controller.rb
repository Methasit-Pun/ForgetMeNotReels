require "net/http"
require "json"

module Api
  module V1
    class AuthController < ApplicationController
      skip_before_action :authenticate!, only: %i[github_callback]

      # Handle GitHub OAuth callback
      # Receives authorization code from GitHub and exchanges it for an access token
      def github_callback
        code = params[:code]
        state = params[:state]
        error = params[:error]

        # Check for errors from GitHub
        if error.present?
          return render json: {
            error: "GitHub authorization failed",
            error_description: params[:error_description]
          }, status: :unauthorized
        end

        unless code.present?
          return render json: { error: "Missing authorization code" }, status: :bad_request
        end

        # Exchange code for access token
        token_response = exchange_code_for_token(code)

        if token_response[:error]
          return render json: token_response, status: :unauthorized
        end

        # Extract user info using the access token
        user_info = fetch_user_info(token_response[:access_token])

        if user_info[:error]
          return render json: user_info, status: :unauthorized
        end

        # Optionally: Create/update user in your database
        # user = User.find_or_create_by(github_id: user_info[:id]) do |u|
        #   u.email = user_info[:email]
        #   u.login = user_info[:login]
        #   u.avatar_url = user_info[:avatar_url]
        # end

        # Issue our own JWT so the frontend can authenticate future API calls
        app_token = issue_app_token("github:#{user_info[:id]}")

        render json: {
          success: true,
          user: {
            id: user_info[:id],
            login: user_info[:login],
            email: user_info[:email],
            avatar_url: user_info[:avatar_url],
            name: user_info[:name]
          },
          access_token: token_response[:access_token],
          app_token: app_token,
          token_type: token_response[:token_type]
        }, status: :ok
      end

      private

      def issue_app_token(user_id)
        payload = {
          sub: user_id,
          iat: Time.now.to_i,
          exp: (Time.now + 30.days).to_i
        }
        JWT.encode(payload, ENV["SECRET_KEY_BASE"], "HS256")
      end

      # Exchange GitHub authorization code for access token
      def exchange_code_for_token(code)
        uri = URI("https://github.com/login/oauth/access_token")
        http = Net::HTTP.new(uri.host, uri.port)
        http.use_ssl = true

        request = Net::HTTP::Post.new(uri.path)
        request["Accept"] = "application/json"
        request.set_form_data({
          client_id: ENV["GITHUB_CLIENT_ID"],
          client_secret: ENV["GITHUB_CLIENT_SECRET"],
          code: code
        })

        response = http.request(request)
        result = JSON.parse(response.body, symbolize_names: true)

        if result[:error]
          {
            error: result[:error],
            error_description: result[:error_description]
          }
        else
          {
            access_token: result[:access_token],
            token_type: result[:token_type],
            scope: result[:scope]
          }
        end
      rescue StandardError => e
        {
          error: "Failed to exchange code for token",
          error_description: e.message
        }
      end

      # Fetch authenticated user information from GitHub
      def fetch_user_info(access_token)
        uri = URI("https://api.github.com/user")
        http = Net::HTTP.new(uri.host, uri.port)
        http.use_ssl = true

        request = Net::HTTP::Get.new(uri.path)
        request["Authorization"] = "Bearer #{access_token}"
        request["User-Agent"] = "ForgetMeNotReels"
        request["Accept"] = "application/json"

        response = http.request(request)
        result = JSON.parse(response.body, symbolize_names: true)

        if response.code.to_i >= 400
          {
            error: "Failed to fetch user info",
            error_description: result[:message]
          }
        else
          result
        end
      rescue StandardError => e
        {
          error: "Failed to fetch user info",
          error_description: e.message
        }
      end
    end
  end
end
