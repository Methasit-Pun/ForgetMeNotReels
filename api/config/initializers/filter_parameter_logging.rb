# Request parameters are written to the runtime logs. Keep sign-in codes, tokens
# and the user's private notes out of them.
Rails.application.config.filter_parameters += %i[
  passw secret token _key code state transcript lesson next_action
]
