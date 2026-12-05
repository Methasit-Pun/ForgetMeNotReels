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
end
