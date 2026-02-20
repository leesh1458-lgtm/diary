import WidgetKit
import SwiftUI

/**
 * [iOS Widget Integration Code]
 *
 * This file demonstrates a WidgetKit extension in Swift to add a "Quick Memo" widget.
 *
 * 1. Add a Widget Extension target to your Xcode project.
 * 2. Ensure both the App and Widget are in the same App Group to share UserDefaults 
 *    (if you want to *read* data).
 *    Note: Web LocalStorage is NOT accessible to Widgets. usage 'App Groups' and 
 *    sync data from your Web View to UserDefaults using a WKScriptMessageHandler.
 */

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> SimpleEntry {
        SimpleEntry(date: Date(), content: "Tap to write...")
    }

    func getSnapshot(in context: Context, completion: @escaping (SimpleEntry) -> ()) {
        let entry = SimpleEntry(date: Date(), content: "Tap to write...")
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> ()) {
        // Reader: Retrieve shared data from App Group (synced from Web App)
        let userDefaults = UserDefaults(suiteName: "group.com.mydiary.data")
        let lastMemo = userDefaults?.string(forKey: "last_memo") ?? "Start writing..."
        
        let entry = SimpleEntry(date: Date(), content: lastMemo)
        
        // Refresh every 15 minutes
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}

struct SimpleEntry: TimelineEntry {
    let date: Date
    let content: String
}

struct MemoWidgetEntryView : View {
    var entry: Provider.Entry

    var body: some View {
        ZStack {
            // Background Color (Sticky Note Yellow)
            Color(red: 1.0, green: 0.98, blue: 0.77)
            
            VStack(alignment: .leading) {
                HStack {
                    Image(systemName: "square.and.pencil")
                        .foregroundColor(.brown)
                    Text("Quick Memo")
                        .font(.system(size: 12, weight: .bold, design: .rounded))
                        .foregroundColor(.brown)
                    Spacer()
                }
                .padding(.bottom, 4)
                
                // Content Display (Read Only)
                Text(entry.content)
                    .font(.system(size: 14, weight: .regular, design: .serif))
                    .foregroundColor(.black.opacity(0.8))
                    .lineLimit(3)
                
                Spacer()
                
                // DEEP LINKING: This is the "Connection" code
                // Clicking this widget opens the app with the specific URL scheme
                // The Main App must handle 'mydiary://new-memo' to open the Memo Input immediately.
                Link(destination: URL(string: "mydiary://new-memo")!) {
                    HStack {
                        Spacer()
                        Text("Write New")
                            .font(.caption2)
                            .fontWeight(.bold)
                            .padding(6)
                            .background(Color.brown.opacity(0.1))
                            .cornerRadius(8)
                            .foregroundColor(.brown)
                    }
                }
            }
            .padding()
        }
    }
}

@main
struct MemoWidget: Widget {
    let kind: String = "MemoWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            MemoWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Quick Memo")
        .description("Instantly open the diary to write a note.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
