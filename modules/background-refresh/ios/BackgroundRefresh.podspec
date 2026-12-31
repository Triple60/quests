Pod::Spec.new do |s|
  s.name           = 'BackgroundRefresh'
  s.version        = '1.0.0'
  s.summary        = 'Lets Quests sync while it is closed'
  s.homepage       = 'https://github.com/triple60/quests'
  s.license        = 'UNLICENSED'
  s.author         = 'Quests'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'Expo'
  s.dependency 'React-RCTAppDelegate'
  s.frameworks     = 'BackgroundTasks'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
