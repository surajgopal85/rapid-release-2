Pod::Spec.new do |s|
  s.name = 'JournalNative'
  s.version = '1.0.0'
  s.summary = 'On-device journal tools'
  s.description = 'Private iOS integrations for the medication journal'
  s.author = 'Journal'
  s.license = 'Proprietary'
  s.homepage = 'https://github.com/surajgopal85/rapid-release-2'
  s.source = { :git => s.homepage + '.git' }
  s.platform = :ios, '16.4'
  s.source_files = '*.swift'
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
end
