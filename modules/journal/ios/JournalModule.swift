import ExpoModulesCore
import UIKit

public final class JournalModule: Module {
  public func definition() -> ModuleDefinition {
    Name("JournalNative")
    AsyncFunction("pdf") { (html: String) -> String in
      try JournalPDF.render(html)
    }.runOnQueue(.main)
  }
}
