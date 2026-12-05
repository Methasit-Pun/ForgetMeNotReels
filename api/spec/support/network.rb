# Tests never depend on real name lookups, and only the rate-limit specs switch the limiter on.
RSpec.configure do |config|
  config.before do
    allow(Resolv).to receive(:getaddresses).and_return(["93.184.216.34"])
    Rack::Attack.enabled = false
  end
end
