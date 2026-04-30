class Clip < ApplicationRecord
  PLATFORMS = %w[youtube instagram facebook other].freeze

  has_many :clip_tags, dependent: :destroy
  has_many :tags, through: :clip_tags

  validates :url, presence: true
  validates :user_id, presence: true
  validates :platform, presence: true, inclusion: { in: PLATFORMS }
  validates :url, uniqueness: { scope: :user_id, message: "already saved" }
end
