module Api
  module V1
    class TagsController < ApplicationController
      def index
        tags = Tag.where(user_id: @current_user_id).order(:name)
        render json: tags.map { |t| { id: t.id, name: t.name } }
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
