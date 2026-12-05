class AddCategoryToClips < ActiveRecord::Migration[7.2]
  def change
    add_column :clips, :category, :string
  end
end
