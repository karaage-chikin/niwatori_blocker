# niwatori_blocker iPadアプリ版（開発スターター）

このフォルダは既存のGitHub Pages版とは別に開発する、iPad向けネイティブブラウザのソースです。

## 現在の実装

- SwiftUIによる独立したアプリ画面
- WKWebViewによるWeb表示（Safariアプリを起動しない）
- URL入力とDuckDuckGo検索
- 戻る・進む・再読み込み
- タブ追加・切り替え・スワイプで閉じる
- WKContentRuleListによる基本的な広告・トラッカー通信ブロック
- フィルター読み込み状態の表示

## Xcodeで起動する手順

1. Macに対応するXcodeをインストールする。
2. Xcodeで「File > New > Project」を選択し、iOS Appを作成する。
3. Product Nameを `NiwatoriBlocker`、InterfaceをSwiftUI、LanguageをSwiftにする。
4. 作成されたAppエントリーファイルを、このフォルダの `NiwatoriBlockerApp.swift` に置き換える。
5. `ContentView.swift` と `ContentBlockerManager.swift` をアプリターゲットに追加する。
6. `Resources/blocker-rules.json` をXcodeプロジェクトへ追加し、「Copy Bundle Resources」に含める。
7. 実行先にiPadを選択してビルドする。

## 注意

- このリポジトリにはSwiftソース一式を追加した段階です。署名済みアプリやインストール用IPAはまだ作成していません。
- ビルドにはMac上のXcodeとAppleの署名設定が必要です。
- 付属ルールは動作確認用の小さなサンプルです。網羅的な広告フィルターではありません。
- DNS保護はまだ接続していません。アプリ内のWKWebViewコンテンツブロックとは別機能として追加します。
- コンテンツブロックはサイトの機能や表示に影響する場合があります。ルールの検証と調整が必要です。
- 一部のサイトはWebKitの制限やログイン・DRM・認証方式などにより正常に動作しない場合があります。
- ブロック数を正確に集計する機能はまだありません。未計測の数値は表示しません。

## 次の開発項目

1. Xcodeプロジェクト設定とiPad実機ビルド
2. フィルター更新機能（取得元・更新頻度・署名/検証）
3. ルール別のON/OFFと例外リスト
4. タブごとの状態保持・履歴・ブックマーク
5. 正確なブロック統計
6. 必要に応じたDNS保護の追加
