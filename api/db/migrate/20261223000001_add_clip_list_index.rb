# The clip list is always one user's clips, newest first. This index serves that order
# directly, so a page of 20 reads 20 index entries however large the library is.
class AddClipListIndex < ActiveRecord::Migration[7.2]
  disable_ddl_transaction!

  def change
    add_index :clips, [:user_id, :created_at, :id], order: { created_at: :desc, id: :desc },
              name: "index_clips_on_user_id_and_created_at_and_id", algorithm: :concurrently, if_not_exists: true
  end
end
