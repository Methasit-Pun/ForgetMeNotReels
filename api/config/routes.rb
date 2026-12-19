Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :clips, only: %i[index show update destroy] do
        collection do
          post :bulk
          post :import
        end
        member do
          post :draft_post
          post :thumbnail, action: :upload_thumbnail
        end
      end
      resources :tags, only: %i[index destroy]
      
      # GitHub OAuth — initiate flow then handle POST callback
      get  "/auth/github",          to: "auth#github_auth_url"
      post "/auth/github/callback", to: "auth#github_callback"
    end
  end
end
