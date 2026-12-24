import Foundation

/// The ruler. The sheet moves freely between the marks. The timer uses all of it, the recordings only as far as they go.
nonisolated enum Ruler {
    static let marks = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180, 240]
    static let top = marks.count - 1
    /// 99 hours 59 minutes, which is as far as a length can be typed.
    static let longest = 99 * 60 + 59

    static func minutes(at pos: Double) -> Int {
        let i = min(max(Int(pos.rounded(.down)), 0), marks.count - 2)
        let minutes = Double(marks[i]) + Double(marks[i + 1] - marks[i]) * min(max(pos - Double(i), 0), 1)
        return minutes < 20 ? Int(minutes.rounded()) : Int((minutes / 5).rounded()) * 5
    }

    static func mark(of minutes: Double) -> Double {
        if minutes < 1 { return minutes - 1 } // the last minute lets the sheet down past the first mark
        let m = min(minutes, Double(marks[top]))
        let i = max((marks.firstIndex { Double($0) >= m } ?? top) - 1, 0)
        return Double(i) + (m - Double(marks[i])) / Double(marks[i + 1] - marks[i])
    }

    /// The marks that get a line when each has `row` points: every one, or fewer where they would lie on each other.
    static func lines(_ steps: Int, row: Double, atLeast: Double) -> [Int] {
        let every = max(Int((atLeast / max(row, 1)).rounded(.up)), 1)
        return (0...steps).filter { (steps - $0) % every == 0 }
    }
}
