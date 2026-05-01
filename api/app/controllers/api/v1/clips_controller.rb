module Api
  module V1
    class ClipsController < ApplicationController
      def index
        clips = Clip.where(user_id: @current_user_id)
        tags_filter = Array(params[:tag]).flatten.select(&:present?)
        clips = clips.joins(:tags).where(tags: { name: tags_filter }).distinct if tags_filter.any?
        clips = clips.where(platform: params[:platform])                if params[:platform].present?
        clips = clips.where("title ILIKE ?", "%#{params[:q]}%")         if params[:q].present?
        render json: clips.includes(:tags).map { |c| clip_json(c) }
      end

      def show
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        render json: clip_json(clip)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      def bulk
        urls    = Array(params[:urls])
        user_id = @current_user_id

        results = urls.map do |url|
          Thread.new do
            existing = Clip.find_by(user_id: user_id, url: url)
            next { saved: clip_json(existing) } if existing

            metadata = VideoMetadataService.fetch(url)
            clip = Clip.create(
              user_id:       user_id,
              url:           url,
              platform:      metadata[:platform] || "other",
              title:         metadata[:title] || url,
              thumbnail_url: metadata[:thumbnail_url]
            )
            clip.persisted? ? { saved: clip_json(clip) } : { failed: { url: url, reason: clip.errors.full_messages.join(", ") } }
          rescue StandardError => e
            { failed: { url: url, reason: e.message } }
          ensure
            ActiveRecord::Base.connection_pool.release_connection
          end
        end.map(&:value)

        render json: {
          saved:  results.filter_map { |r| r[:saved] },
          failed: results.filter_map { |r| r[:failed] }
        }
      end

      def update
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        attrs = {}
        attrs[:lesson]      = params[:lesson]      if params.key?(:lesson)
        attrs[:next_action] = params[:next_action] if params.key?(:next_action)
        clip.update!(attrs)

        if params[:tags].present?
          clip.tags = params[:tags].map { |name| Tag.find_or_create_by!(user_id: @current_user_id, name: name) }
        end

        render json: clip_json(clip.reload)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      def destroy
        Clip.find_by!(id: params[:id], user_id: @current_user_id).destroy!
        head :no_content
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      private

      def clip_json(clip)
        {
          id:            clip.id,
          url:           clip.url,
          platform:      clip.platform,
          title:         clip.title,
          thumbnail_url: clip.thumbnail_url,
          lesson:        clip.lesson,
          next_action:   clip.next_action,
          ai_summary:    clip.ai_summary,
          tags:          clip.tags.map(&:name),
          created_at:    clip.created_at,
          updated_at:    clip.updated_at
        }
      end
    end
  end
end
