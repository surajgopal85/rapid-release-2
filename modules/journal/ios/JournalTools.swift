import HealthKit
import UIKit
import UniformTypeIdentifiers

enum JournalHealth {
  static func latest() async throws -> [String: Double] {
    guard HKHealthStore.isHealthDataAvailable(),
          let mass = HKQuantityType.quantityType(forIdentifier: .bodyMass)
    else { throw CocoaError(.featureUnsupported) }
    let store = HKHealthStore()
    try await store.requestAuthorization(toShare: [], read: [mass])
    let descriptor = HKSampleQueryDescriptor(
      predicates: [.quantitySample(type: mass, predicate: HKQuery.predicateForSamples(
        withStart: nil, end: Date(), options: .strictEndDate))],
      sortDescriptors: [SortDescriptor(\HKQuantitySample.endDate, order: .reverse)], limit: 1)
    guard let sample = try await descriptor.result(for: store).first else { return [:] }
    return ["weight":sample.quantity.doubleValue(for: .pound()),
            "time":sample.endDate.timeIntervalSince1970 * 1000]
  }
}

@MainActor
final class BackupPicker: NSObject, UIDocumentPickerDelegate {
  static let shared = BackupPicker()
  private var pending: CheckedContinuation<String?, Error>?
  func choose() async throws -> String? {
    guard pending == nil, let scene = UIApplication.shared.connectedScenes.compactMap({$0 as? UIWindowScene})
      .first(where: {$0.activationState == .foregroundActive}),
      var host = scene.keyWindow?.rootViewController else { throw CocoaError(.featureUnsupported) }
    while let next = host.presentedViewController { host = next }
    let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.json], asCopy: false)
    picker.delegate = self
    return try await withCheckedThrowingContinuation { continuation in
      pending = continuation
      host.present(picker, animated: true)
    }
  }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    pending?.resume(returning: nil)
    pending = nil
  }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    defer { pending = nil }
    do {
      guard let url = urls.first else { throw CocoaError(.fileReadUnknown) }
      let access = url.startAccessingSecurityScopedResource()
      defer { if access { url.stopAccessingSecurityScopedResource() } }
      let file = try FileHandle(forReadingFrom: url)
      defer { try? file.close() }
      guard let data = try file.read(upToCount: 10000001), data.count <= 10000000,
            let text = String(data: data, encoding: .utf8) else { throw CocoaError(.fileReadCorruptFile) }
      pending?.resume(returning: text)
    } catch { pending?.resume(throwing: error) }
  }
}
