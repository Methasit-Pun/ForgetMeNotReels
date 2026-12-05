class AddCreatorToClips < ActiveRecord::Migration[7.2]
  def change
    add_column :clips, :creator, :string
  end
end
