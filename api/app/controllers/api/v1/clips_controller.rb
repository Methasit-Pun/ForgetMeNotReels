module Api
  module V1
    class ClipsController < ApplicationController
      after_action :expire_cached_lists, unless: -> { request.get? }
      # The list leaves out each script (up to 100 KB apiece); the page that shows a clip fetches it.
      LIST_COLUMNS = %w[id url platform title thumbnail_url lesson next_action ai_summary category creator
                        status queued created_at updated_at].freeze
      HAS_TRANSCRIPT = "(transcript IS NOT NULL AND transcript <> '') AS has_transcript".freeze
      MAX_QUERY = 100

      def index
        tags_filter = Array(params[:tag]).flatten.map(&:to_s).select(&:present?).first(20).sort
        page        = [params.fetch(:page, 1).to_i, 1].max
        per_page    = [[params.fetch(:per_page, 20).to_i, 1].max, 100].min
        query       = {
          tags: tags_filter, platform: params[:platform].presence, status: params[:status].presence,
          queued: params[:queued] == "true", q: params[:q].to_s.strip.first(MAX_QUERY).presence,
          transcript: params[:include] == "transcript", page: page, per_page: per_page
        }

        key = ClipCache.key(@current_user_id, :clips, query)
        response.headers["Vary"] = "Authorization"
        return unless stale?(etag: key)

        render json: ClipCache.fetch(key) { index_payload(query) }
      end

      def show
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        render json: clip_json(clip)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      MAX_BULK_URLS = 50
      BULK_CONCURRENCY = 5

      def bulk
        urls = Array(params[:urls])
        if urls.length > MAX_BULK_URLS
          return render json: { error: "Too many URLs. Maximum is #{MAX_BULK_URLS} per request." },
                        status: :unprocessable_entity
        end
        user_id = @current_user_id

        # A few links at a time, so one request cannot exhaust threads or connections.
        results = urls.each_slice(BULK_CONCURRENCY).flat_map do |slice|
          slice.map do |url|
            Thread.new do
              existing = Clip.find_by(user_id: user_id, url: url)
              next { duplicate: clip_json(existing) } if existing

              metadata = VideoMetadataService.fetch(url)
              clip = Clip.create(
                user_id:       user_id,
                url:           url,
                platform:      metadata[:platform] || "other",
                title:         metadata[:title] || url,
                thumbnail_url: metadata[:thumbnail_url]
              )
              clip.persisted? ? { saved: clip_json(clip) } : { failed: { url: url, reason: clip.errors.full_messages.join(", ") } }
            rescue ArgumentError => e
              { failed: { url: url, reason: e.message } }
            rescue StandardError => e
              Rails.logger.error "Bulk import error for #{url}: #{e.message}"
              { failed: { url: url, reason: "Internal error" } }
            ensure
              ActiveRecord::Base.connection_pool.release_connection
            end
          end.map(&:value)
        end

        render json: {
          saved:      results.filter_map { |r| r[:saved] },
          duplicates: results.filter_map { |r| r[:duplicate] },
          failed:     results.filter_map { |r| r[:failed] }
        }
      end

      MAX_IMPORT_CLIPS = 100

      def import
        items = Array(params[:clips])
        if items.length > MAX_IMPORT_CLIPS
          return render json: { error: "Too many clips. Maximum is #{MAX_IMPORT_CLIPS} per request." },
                        status: :unprocessable_entity
        end

        # Anything that is not an object becomes an empty item and is reported as failed.
        items = items.map do |item|
          next {} unless item.is_a?(ActionController::Parameters)

          item.permit(:url, :title, :thumbnail_url, :lesson, :transcript, :category, :creator, tags: []).to_h.symbolize_keys
        end

        render json: ClipImportService.import(@current_user_id, items)
      end

      def update
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        attrs = {}
        attrs[:lesson]      = params[:lesson]      if params.key?(:lesson)
        attrs[:next_action] = params[:next_action] if params.key?(:next_action)
        attrs[:status]      = params[:status]      if params.key?(:status)
        attrs[:queued]      = ActiveModel::Type::Boolean.new.cast(params[:queued]) if params.key?(:queued)
        clip.update!(attrs)

        if params.key?(:tags)
          tag_names = Array(params[:tags]).map { |n| n.to_s.strip.downcase }.uniq.reject(&:empty?).first(20)
          clip.tags = tag_names.map { |name| Tag.find_or_create_by!(user_id: @current_user_id, name: name) }
        end

        render json: clip_json(clip.reload)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.record.errors.full_messages.join(", ") }, status: :unprocessable_entity
      end

      def upload_thumbnail
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        thumbnail_url = SupabaseStorageService.upload_thumbnail(
          params[:thumbnail],
          user_id: @current_user_id,
          clip_id: clip.id
        )
        clip.update!(thumbnail_url: thumbnail_url)
        render json: clip_json(clip.reload)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      rescue SupabaseStorageService::InvalidUploadError => e
        render json: { error: e.message }, status: :unprocessable_entity
      rescue SupabaseStorageService::StorageError => e
        Rails.logger.error "Thumbnail upload error: #{e.message}"
        render json: { error: e.message }, status: :bad_gateway
      end

      def destroy
        Clip.find_by!(id: params[:id], user_id: @current_user_id).destroy!
        head :no_content
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      def draft_post
        clip = Clip.includes(:tags).find_by!(id: params[:id], user_id: @current_user_id)
        render json: DraftPostService.build(clip)
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Not found" }, status: :not_found
      end

      private

      def expire_cached_lists
        ClipCache.bump(@current_user_id) if @current_user_id
      end

      # The user's clips narrowed by the filters. Tags use a subquery rather than a join, so a clip
      # with several matching tags is not repeated and the rows need no de-duplicating.
      def filtered_clips(query)
        clips = Clip.where(user_id: @current_user_id)
        if query[:tags].any?
          tag_ids = Tag.where(user_id: @current_user_id, name: query[:tags]).select(:id)
          clips = clips.where(id: ClipTag.where(tag_id: tag_ids).select(:clip_id))
        end
        clips = clips.where(platform: query[:platform]) if query[:platform]
        clips = clips.where(status: query[:status])     if query[:status]
        clips = clips.where(queued: true)               if query[:queued]
        clips = clips.where("title ILIKE ?", "%#{Clip.sanitize_sql_like(query[:q])}%") if query[:q]
        clips
      end

      def index_payload(query)
        clips = filtered_clips(query)
        total = clips.count
        columns = LIST_COLUMNS.map { |name| "clips.#{name}" }
        columns += query[:transcript] ? ["clips.transcript"] : [HAS_TRANSCRIPT]
        rows = clips.select(*columns).includes(:tags)
                    .order(created_at: :desc, id: :desc)
                    .offset((query[:page] - 1) * query[:per_page]).limit(query[:per_page])

        pages = (total.to_f / query[:per_page]).ceil
        {
          clips: rows.map { |c| clip_json(c, list: !query[:transcript]) },
          meta: { total: total, page: query[:page], per_page: query[:per_page], pages: pages, has_more: query[:page] < pages }
        }
      end

      def clip_json(clip, list: false)
        {
          id:            clip.id,
          url:           clip.url,
          platform:      clip.platform,
          title:         clip.title,
          thumbnail_url: clip.thumbnail_url,
          lesson:        clip.lesson,
          next_action:   clip.next_action,
          ai_summary:    clip.ai_summary,
          category:      clip.category,
          creator:       clip.creator,
          status:        clip.status,
          queued:        clip.queued,
          tags:          clip.tags.map(&:name),
          created_at:    clip.created_at,
          updated_at:    clip.updated_at
        }.tap do |json|
          if list
            json[:has_transcript] = clip[:has_transcript]
          else
            json[:transcript] = clip.transcript
          end
        end
      end
    end
  end
end
