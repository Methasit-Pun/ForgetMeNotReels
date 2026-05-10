class AddQueuedToClips < ActiveRecord::Migration[7.2]
  def change
    add_column :clips, :queued, :boolean, default: false, null: false
  end
end
