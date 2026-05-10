class DraftPostService
  IG_CHAR_LIMIT = 2_200
  DESC_EXCERPT  = 300

  def self.build(clip)
    description = VideoMetadataService.fetch_description(clip.url)
    caption     = build_caption(clip.title.to_s.strip, description, build_hashtags(clip))

    {
      caption:       caption,
      thumbnail_url: clip.thumbnail_url,
      char_count:    caption.length,
      char_limit:    IG_CHAR_LIMIT
    }
  end

  private_class_method def self.build_hashtags(clip)
    tag_hashes     = clip.tags.map { |t| "##{t.name.gsub(/\s+/, '')}" }
    platform_hash  = clip.platform == "other" ? nil : "##{clip.platform}"
    ([platform_hash] + tag_hashes).compact
  end

  private_class_method def self.build_caption(title, description, hashtags)
    parts = [title]

    if description.present?
      # Strip repeated title from description (common on YouTube)
      cleaned = description.sub(/\A#{Regexp.escape(title)}\n*/i, "").strip
      if cleaned.present?
        excerpt = cleaned.split("\n").reject(&:blank?).first(3).join(" ")
        excerpt = excerpt.length > DESC_EXCERPT ? "#{excerpt.slice(0, DESC_EXCERPT)}…" : excerpt
        parts << "\n\n#{excerpt}"
      end
    end

    parts << "\n\n#{hashtags.join(' ')}" if hashtags.any?

    parts.join.first(IG_CHAR_LIMIT)
  end
end
