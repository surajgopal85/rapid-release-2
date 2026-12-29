import ExpoModulesCore
import UIKit

public final class JournalModule: Module {
  public func definition() -> ModuleDefinition {
    Name("JournalNative")
    AsyncFunction("latestWeight") { () async throws -> [String: Double] in
      try await JournalHealth.latest()
    }
    AsyncFunction("chooseBackup") { () async throws -> String? in
      try await BackupPicker.shared.choose()
    }
    AsyncFunction("feedback") {
      UINotificationFeedbackGenerator().notificationOccurred(.success)
    }.runOnQueue(.main)
    AsyncFunction("pdf") { (html: String) -> String in
      try JournalPDF.render(html)
    }.runOnQueue(.main)
  }
}
