class Clip < ApplicationRecord
  PLATFORMS = %w[youtube tiktok instagram facebook other].freeze
  STATUSES  = %w[unseen watched reviewed].freeze

  has_many :clip_tags, dependent: :delete_all
  has_many :tags, through: :clip_tags

  validates :url,      presence: true
  validates :user_id,  presence: true
  validates :platform, presence: true, inclusion: { in: PLATFORMS }
  validates :status,   presence: true, inclusion: { in: STATUSES }
  validates :category, length: { maximum: 60 }
  validates :creator,  length: { maximum: 100 }
  validates :url, uniqueness: { scope: :user_id, message: "already saved" }

  # Size limits stop one account from filling the database.
  validates :url, :thumbnail_url, length: { maximum: 2048 }
  validates :title,       length: { maximum: 500 }
  validates :lesson,      length: { maximum: 20_000 }
  validates :next_action, length: { maximum: 5_000 }
  validates :transcript,  length: { maximum: 100_000 }

  # Links are shown as clickable, so only web addresses are stored.
  WEB_ADDRESS = %r{\Ahttps?://[^/\s?#]+\S*\z}i
  validates :url, format: { with: WEB_ADDRESS, message: "must be an http or https address" }, if: :will_save_change_to_url?
  validates :thumbnail_url, format: { with: WEB_ADDRESS, message: "must be an http or https address" },
                            allow_blank: true, if: :will_save_change_to_thumbnail_url?
end
