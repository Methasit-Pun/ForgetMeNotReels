class ClipTag < ApplicationRecord
  self.primary_key = nil
  belongs_to :clip
  belongs_to :tag
end
