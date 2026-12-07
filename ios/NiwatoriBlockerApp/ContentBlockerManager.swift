import Foundation
import WebKit

@MainActor
final class ContentBlockerManager: ObservableObject {
    static let shared = ContentBlockerManager()

    @Published private(set) var isReady = false
    @Published private(set) var statusMessage = "フィルターを読み込み中"
    private(set) var ruleList: WKContentRuleList?

    func load() async {
        guard !isReady else { return }
        guard let url = Bundle.main.url(forResource: "blocker-rules", withExtension: "json"),
              let rules = try? String(contentsOf: url, encoding: .utf8) else {
            statusMessage = "フィルターを読み込めません"
            return
        }

        await withCheckedContinuation { continuation in
            WKContentRuleListStore.default().compileContentRuleList(
                forIdentifier: "niwatori-blocker-basic",
                encodedContentRuleList: rules
            ) { [weak self] list, error in
                Task { @MainActor in
                    if let list {
                        self?.ruleList = list
                        self?.isReady = true
                        self?.statusMessage = "コンテンツブロック有効"
                    } else {
                        self?.statusMessage = error?.localizedDescription ?? "フィルターの読み込みに失敗"
                    }
                    continuation.resume()
                }
            }
        }
    }
}
