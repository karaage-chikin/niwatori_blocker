import SwiftUI
import WebKit

@MainActor
final class BrowserTab: ObservableObject, Identifiable {
    let id = UUID()
    let webView: WKWebView
    @Published var title = "新しいタブ"
    @Published var address = ""
    @Published var isLoading = false
    @Published var canGoBack = false
    @Published var canGoForward = false

    init(ruleList: WKContentRuleList?) {
        let controller = WKUserContentController()
        if let ruleList {
            controller.add(ruleList)
        }
        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.allowsBackForwardNavigationGestures = true
        webView.isInspectable = true
    }

    func open(_ text: String) {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }

        let target: URL?
        if let candidate = URL(string: trimmed),
           let scheme = candidate.scheme?.lowercased(),
           ["http", "https"].contains(scheme) {
            target = candidate
        } else if !trimmed.contains(" "), trimmed.contains("."),
                  let candidate = URL(string: "https://" + trimmed) {
            target = candidate
        } else {
            var components = URLComponents(string: "https://duckduckgo.com/")
            components?.queryItems = [URLQueryItem(name: "q", value: trimmed)]
            target = components?.url
        }

        guard let target else { return }
        address = target.absoluteString
        webView.load(URLRequest(url: target))
    }

    func syncNavigationState() {
        canGoBack = webView.canGoBack
        canGoForward = webView.canGoForward
        isLoading = webView.isLoading
        address = webView.url?.absoluteString ?? address
        title = webView.title ?? webView.url?.host ?? "ページ"
    }
}

struct BrowserWebView: UIViewRepresentable {
    @ObservedObject var tab: BrowserTab

    func makeUIView(context: Context) -> WKWebView {
        tab.webView.navigationDelegate = context.coordinator
        return tab.webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator(tab: tab) }

    final class Coordinator: NSObject, WKNavigationDelegate {
        let tab: BrowserTab
        init(tab: BrowserTab) { self.tab = tab }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            tab.syncNavigationState()
        }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            tab.syncNavigationState()
        }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            tab.syncNavigationState()
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            tab.syncNavigationState()
        }
    }
}

struct ContentView: View {
    @StateObject private var blocker = ContentBlockerManager.shared
    @State private var tabs: [BrowserTab] = []
    @State private var selectedID: UUID?
    @State private var addressInput = ""
    @State private var showTabs = false

    private var selectedTab: BrowserTab? {
        tabs.first { $0.id == selectedID }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                addressBar
                if let tab = selectedTab {
                    BrowserWebView(tab: tab)
                        .id(tab.id)
                        .ignoresSafeArea(edges: .bottom)
                } else {
                    welcomeView
                }
            }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Text("niwatori_blocker")
                        .font(.headline)
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showTabs = true
                    } label: {
                        Label("\(tabs.count)", systemImage: "square.on.square")
                    }
                    .disabled(tabs.isEmpty)
                }
            }
            .toolbarBackground(.visible, for: .navigationBar)
            .sheet(isPresented: $showTabs) { tabPicker }
            .task {
                await blocker.load()
                if tabs.isEmpty { addTab() }
            }
        }
        .tint(.green)
    }

    private var addressBar: some View {
        HStack(spacing: 8) {
            Button { selectedTab?.webView.goBack(); selectedTab?.syncNavigationState() } label: {
                Image(systemName: "chevron.left")
            }
            .disabled(selectedTab?.canGoBack != true)

            Button { selectedTab?.webView.goForward(); selectedTab?.syncNavigationState() } label: {
                Image(systemName: "chevron.right")
            }
            .disabled(selectedTab?.canGoForward != true)

            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass")
                    .foregroundStyle(.secondary)
                TextField("URLまたは検索ワード", text: $addressInput)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .keyboardType(.URL)
                    .submitLabel(.go)
                    .onSubmit { navigate() }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 9)
            .background(.white.opacity(0.09), in: RoundedRectangle(cornerRadius: 11))

            Button { selectedTab?.webView.reload() } label: {
                Image(systemName: "arrow.clockwise")
            }
            .disabled(selectedTab == nil)
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 12)
        .padding(.vertical, 9)
        .background(.bar)
    }

    private var welcomeView: some View {
        VStack(spacing: 14) {
            Image(systemName: "shield.lefthalf.filled")
                .font(.system(size: 48))
                .foregroundStyle(.green)
            Text("広告をブロックして閲覧")
                .font(.title2.bold())
            Text(blocker.statusMessage)
                .font(.footnote)
                .foregroundStyle(.secondary)
            Button("新しいタブを開く") { addTab() }
                .buttonStyle(.borderedProminent)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var tabPicker: some View {
        NavigationStack {
            List {
                ForEach(tabs) { tab in
                    Button {
                        selectedID = tab.id
                        addressInput = tab.address
                        showTabs = false
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(tab.title).foregroundStyle(.primary)
                                Text(tab.address.isEmpty ? "新しいタブ" : tab.address)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                            }
                            Spacer()
                            if tab.id == selectedID {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(.green)
                            }
                        }
                    }
                    .swipeActions {
                        Button(role: .destructive) { closeTab(tab) } label: {
                            Label("閉じる", systemImage: "xmark")
                        }
                    }
                }
                Button {
                    addTab()
                    showTabs = false
                } label: {
                    Label("新しいタブ", systemImage: "plus")
                }
            }
            .navigationTitle("タブ")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完了") { showTabs = false }
                }
            }
        }
    }

    private func navigate() {
        if selectedTab == nil { addTab() }
        selectedTab?.open(addressInput)
        selectedTab?.syncNavigationState()
    }

    private func addTab() {
        let tab = BrowserTab(ruleList: blocker.ruleList)
        tabs.append(tab)
        selectedID = tab.id
        addressInput = ""
    }

    private func closeTab(_ tab: BrowserTab) {
        tabs.removeAll { $0.id == tab.id }
        if selectedID == tab.id {
            selectedID = tabs.last?.id
            addressInput = tabs.last?.address ?? ""
        }
        if tabs.isEmpty { addTab() }
    }
}
