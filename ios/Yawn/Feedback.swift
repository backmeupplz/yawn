import SwiftUI
import UIKit

/// "Send feedback…" opens an email with the details filled in; without a mail app it copies them. The same shape as in the
/// other Borodutch apps.
nonisolated struct Feedback: Equatable {
    static let address = "support@borodutch.com"
    var platform: String, version: String, build: String, system: String, device: String, language: String

    var subject: String { "Yawn feedback (\(platform) \(version))" }
    private var details: String { "App: Yawn \(platform) \(version) (\(build))\nSystem: \(system)\nDevice: \(device)\nLanguage: \(language)\n" }
    var text: String { "To: \(Self.address)\nSubject: \(subject)\n\n\(details)" }
    var url: URL {
        var safe = CharacterSet.alphanumerics.intersection(.init(charactersIn: Unicode.Scalar(0)..<Unicode.Scalar(128)))
        safe.insert(charactersIn: "-._~")
        func escaped(_ s: String) -> String { s.addingPercentEncoding(withAllowedCharacters: safe) ?? "" }
        return URL(string: "mailto:\(Self.address)?subject=\(escaped(subject))&body=\(escaped("\n\n--\n\(details)".replacingOccurrences(of: "\n", with: "\r\n")))")!
    }

    @MainActor static var here: Feedback {
        var info = utsname()
        uname(&info)
        let machine = withUnsafeBytes(of: &info.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
        let pad = UIDevice.current.userInterfaceIdiom == .pad
        return Feedback(platform: pad ? "iPad" : "iPhone", version: Release.version, build: Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "",
                        system: "\(UIDevice.current.systemName) \(UIDevice.current.systemVersion)", device: machine, language: Locale.preferredLanguages.first ?? "en")
    }
}

struct FeedbackButton: View {
    @Environment(Model.self) private var model
    @Environment(\.openURL) private var open
    var body: some View {
        Button(say("feedback.send")) {
            let mail = Feedback.here
            #if DEBUG
            if UserDefaults.standard.bool(forKey: "nomail") { return copy(mail) } // tests never open a mail app
            #endif
            open(mail.url) { if !$0 { copy(mail) } }
        }
        .buttonStyle(Quiet())
        .accessibilityIdentifier("feedback")
    }
    private func copy(_ mail: Feedback) {
        UIPasteboard.general.string = mail.text
        model.say(toast: say("feedback.copied"))
    }
}

/// A sentence at the bottom that goes away by itself, or with a tap.
struct Toast: View {
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.tones) private var tones
    var body: some View {
        VStack {
            if let toast = model.toast {
                Button { model.hush() } label: {
                    Text(toast)
                        .type(17, line: 1.3, cap: 36)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 24)
                        .padding(.vertical, 16)
                        .foregroundStyle(tones.onGo)
                        .background(tones.go, in: .rect(cornerRadius: 28))
                }
                .buttonStyle(Plain(highlights: false))
                .frame(maxWidth: 460)
                .padding(.horizontal, 20)
                .padding(.bottom, 24 + place.bottom + (model.hasMini ? 72 : 0))
                .transition(.opacity.combined(with: .move(edge: .bottom)))
                .accessibilityIdentifier("toast")
            }
        }
        .frame(width: place.W, height: place.H, alignment: .bottom)
        .animation(.spring(duration: 0.4), value: model.toast)
    }
}
