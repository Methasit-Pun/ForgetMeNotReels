class Tag < ApplicationRecord
  has_many :clip_tags, dependent: :delete_all
  has_many :clips, through: :clip_tags

  validates :name, presence: true,
                   length: { maximum: 50 },
                   format: { with: /\A[^\s,\n\r\t][^,\n\r\t]{0,49}\z/, message: "must not contain commas or newlines" }
  validates :user_id, presence: true
  validates :name, uniqueness: { scope: :user_id, case_sensitive: false }
end
