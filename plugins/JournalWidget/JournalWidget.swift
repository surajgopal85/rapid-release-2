import SwiftUI
import WidgetKit

struct Day: TimelineEntry { let date: Date }
struct Days: TimelineProvider {
  func placeholder(in context: Context) -> Day { Day(date: Date()) }
  func getSnapshot(in context: Context, completion: @escaping (Day) -> Void) {
    completion(placeholder(in: context))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<Day>) -> Void) {
    let today = Date()
    let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: today))!
    completion(Timeline(entries: [Day(date: today)], policy: .after(tomorrow)))
  }
}
struct JournalFace: View {
  let day: Day
  @Environment(\.widgetFamily) var family
  var body: some View {
    HStack {
      VStack(alignment: .leading, spacing: 8) {
        Image(systemName: "sunrise.fill").foregroundStyle(.orange)
        Text(day.date, format: .dateTime.weekday(.wide).month(.abbreviated).day()).font(.caption.bold())
        Text("Open journal ↗").font(.system(.headline, design: .serif))
      }
      if family == .systemMedium {
        Spacer()
        VStack(alignment: .leading, spacing: 18) {
          Link("Log an entry", destination: URL(string: "glp1journal://log")!)
          Link("Progress", destination: URL(string: "glp1journal://progress")!)
        }.font(.subheadline.bold())
      }
    }.foregroundStyle(Color(red:0.07,green:0.24,blue:0.22))
     .widgetURL(URL(string:"glp1journal://journal"))
     .containerBackground(Color(red:0.97,green:0.96,blue:0.92), for:.widget)
  }
}
@main
struct JournalWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind:"JournalWidget",provider:Days()) { JournalFace(day:$0) }
      .configurationDisplayName("Daily journal")
      .description("Open your journal without displaying private entries.")
      .supportedFamilies([.systemSmall,.systemMedium])
  }
}
