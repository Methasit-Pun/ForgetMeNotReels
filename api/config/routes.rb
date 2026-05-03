Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :clips, only: %i[index show update destroy] do
        collection { post :bulk }
      end
      resources :tags, only: %i[index destroy]
      
      # GitHub OAuth callback
      get "/auth/github/callback", to: "auth#github_callback"
    end
  end
end
