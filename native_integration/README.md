# Native Widget Integration Guide

This directory contains code snippets for integrating your Web Diary with native Android and iOS home screen widgets.

## 1. PWA Shortcuts (Recommended for Web)
If you are running this as a Progressive Web App (PWA) added to the home screen from Chrome or Safari:
- **Android**: The `manifest.json` file has been updated to include a "Quick Memo" shortcut. Long-press the app icon on Android to see "Quick Memo", which you can drag to the home screen.
- **Widgets**: The `manifest.json` also defines a specialized PWA Widget configuration.

## 2. Native Wrapper Integration
If you are wrapping this web app using Android Studio (Kotlin) or Xcode (Swift), use the provided files.

### Android (`Android_MemoWidget.kt`)
- **Usage**: Add this file to your Android project.
- **Functionality**: Creates a home screen widget with a "Write" button.
- **Connection**: Clicking the button launches a transparent Activity (`MemoPopupActivity`) that loads your `widget_memo.html` file.
- **Data Sync**: Note that standard Android widgets *cannot* read Chrome's LocalStorage. You must use the `MemoPopupActivity` approach (loading the web page) to access your data.

### iOS (`iOS_MemoWidget.swift`)
- **Usage**: Add a "Widget Extension" target to your Xcode project and paste this code.
- **Functionality**: Displays a sticky note widget.
- **Connection**: Tapping the widget opens the app via a URL Scheme (`mydiary://new-memo`).
- **Data Sync**: To show the *latest memo content* on the widget itself, you need to implement `App Groups` and sync data from your WebView to `UserDefaults` using `WKScriptMessageHandler` in your main iOS app code.

## Files
- `Android_MemoWidget.kt`: Kotlin code for Android Widget Provider.
- `iOS_MemoWidget.swift`: Swift code for iOS WidgetKit.
