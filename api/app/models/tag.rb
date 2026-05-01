class Tag < ApplicationRecord
  has_many :clip_tags, dependent: :delete_all
  has_many :clips, through: :clip_tags

  validates :name, presence: true
  validates :user_id, presence: true
  validates :name, uniqueness: { scope: :user_id }
end
