class AddStatusToClips < ActiveRecord::Migration[7.2]
  def change
    add_column :clips, :status, :string, default: "unseen", null: false
  end
end
