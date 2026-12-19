# Saves clips that arrive with their own notes, script and tags.
# Nothing is fetched from the clip URL, and notes the user already has are never overwritten.
class ClipImportService
  MAX_TAGS = 20
  FILLABLE = %i[lesson transcript category creator].freeze

  def self.import(user_id, items)
    result = { created: 0, updated: 0, failed: [] }

    items.each do |item|
      url = item[:url].to_s.strip
      outcome = save_clip(user_id, url, item)
      result[outcome] += 1 if outcome
    rescue ArgumentError => e
      result[:failed] << { url: url, reason: e.message }
    rescue ActiveRecord::ActiveRecordError => e
      Rails.logger.error "Import error for #{url}: #{e.message}"
      reason = e.is_a?(ActiveRecord::RecordInvalid) ? e.record.errors.full_messages.join(", ") : "Internal error"
      result[:failed] << { url: url, reason: reason }
    end

    result
  end

  # Returns :created, :updated, or nil when there was nothing new.
  private_class_method def self.save_clip(user_id, url, item)
    platform = platform_for(url)
    item = item.merge(category: item[:category].to_s.strip, creator: item[:creator].to_s.strip)

    Clip.transaction do
      clip = Clip.find_or_initialize_by(user_id: user_id, url: url)
      created = clip.new_record?

      clip.platform = platform if created
      # A title equal to the URL is the placeholder used when none could be fetched.
      clip.title = item[:title].presence || url if clip.title.blank? || clip.title == url
      # A supplied permanent cover intentionally replaces metadata links that may expire.
      clip.thumbnail_url = item[:thumbnail_url].to_s.strip if item[:thumbnail_url].present?
      FILLABLE.each { |field| clip[field] = item[field].presence if clip[field].blank? }

      changed = clip.changed?
      clip.save! if changed
      tagged = add_tags(clip, item[:tags])

      if created
        :created
      elsif changed || tagged
        :updated
      end
    end
  end

  # The URL is rendered as a link, so only web addresses are accepted.
  private_class_method def self.platform_for(url)
    uri = URI.parse(url)
    raise ArgumentError, "URL must use http or https" unless uri.is_a?(URI::HTTP) && uri.host.present?

    VideoMetadataService.detect_platform(uri.host)
  rescue URI::InvalidURIError
    raise ArgumentError, "Invalid URL"
  end

  private_class_method def self.add_tags(clip, names)
    wanted = Array(names).map { |n| n.to_s.strip.downcase }.reject(&:empty?).uniq
    missing = (wanted - clip.tags.map(&:name)).first([MAX_TAGS - clip.tags.size, 0].max)
    missing.each { |name| clip.tags << Tag.find_or_create_by!(user_id: clip.user_id, name: name) }
    missing.any?
  end
end
