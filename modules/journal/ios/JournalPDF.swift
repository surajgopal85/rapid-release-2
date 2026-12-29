import UIKit

final class JournalPDF: UIPrintPageRenderer {
  override var paperRect: CGRect { CGRect(x: 0, y: 0, width: 612, height: 792) }
  override var printableRect: CGRect { paperRect.insetBy(dx: 32, dy: 36) }

  static func render(_ html: String) throws -> String {
    let renderer = JournalPDF()
    renderer.addPrintFormatter(UIMarkupTextPrintFormatter(markupText: html), startingAtPageAt: 0)
    let pages = renderer.numberOfPages
    guard pages > 0 else { throw CocoaError(.fileWriteUnknown) }
    renderer.prepare(forDrawingPages: NSRange(location: 0, length: pages))
    let data = UIGraphicsPDFRenderer(bounds: renderer.paperRect).pdfData { context in
      for page in 0..<pages {
        context.beginPage()
        renderer.drawPage(at: page, in: renderer.paperRect)
      }
    }
    let url = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("appointment-summary.pdf")
    try data.write(to: url, options: [.atomic, .completeFileProtection])
    return url.absoluteString
  }
}
