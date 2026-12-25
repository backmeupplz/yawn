import HealthKit
import UIKit

/// Adds what you finish to Apple Health as mindful minutes, for those who turn it on. It only writes.
enum Health {
    private static let store = HKHealthStore(), mindful = HKCategoryType(.mindfulSession)

    /// What iOS calls it in this language.
    static var name: String { say("health.apple") }
    static var isThere: Bool { HKHealthStore.isHealthDataAvailable() }
    static var isAllowed: Bool { isThere && store.authorizationStatus(for: mindful) == .sharingAuthorized }

    /// iOS shows its question once; after that only the Health app's own settings change the answer.
    static func ask() async { try? await store.requestAuthorization(toShare: [mindful], read: []) }

    /// It ends when the session ended and is as long as you rested: neither pauses nor what was skipped count.
    nonisolated static func sample(end: Date, seconds: Double) -> HKCategorySample {
        HKCategorySample(type: HKCategoryType(.mindfulSession), value: HKCategoryValue.notApplicable.rawValue, start: end - seconds, end: end)
    }

    /// A session often ends with the phone locked, and without its sound iOS would stop the app before this is done.
    static func save(end: Date, seconds: Double) {
        let app = UIApplication.shared
        var time = UIBackgroundTaskIdentifier.invalid
        let done = { @MainActor in
            app.endBackgroundTask(time)
            time = .invalid
        }
        time = app.beginBackgroundTask(expirationHandler: done)
        Task {
            try? await store.save(sample(end: end, seconds: seconds))
            done()
        }
    }
}
