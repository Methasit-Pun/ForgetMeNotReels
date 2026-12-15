module Api
  module V1
    class TagsController < ApplicationController
      after_action(unless: -> { request.get? }) { ClipCache.bump(@current_user_id) if @current_user_id }

      def index
        key = ClipCache.key(@current_user_id, :tags, {})
        response.headers["Vary"] = "Authorization"
        return unless stale?(etag: key)

        render json: ClipCache.fetch(key) { Tag.where(user_id: @current_user_id).order(:name).map { |t| { id: t.id, name: t.name } } }
      end

      def destroy
        Tag.find_by!(id: params[:id], user_id: @current_user_id).destroy!
        head :no_content
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end
    end
  end
end
