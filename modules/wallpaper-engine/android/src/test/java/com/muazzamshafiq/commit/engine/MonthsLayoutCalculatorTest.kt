package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

class MonthsLayoutCalculatorTest {
  private val jan4 = YearProgress.of(2026, 1, 4)
  private val screens = listOf(1080 to 2400, 1179 to 2556, 720 to 1280, 1440 to 3200)

  private fun layout(
    progress: YearProgress = jan4,
    firstDayOfWeek: Int = Calendar.SUNDAY,
    w: Int = 1080,
    h: Int = 2400,
  ) = MonthsLayoutCalculator.compute(w, h, progress, firstDayOfWeek)

  /** Dot spacing, read from two neighbouring days in the same week row (Jan 1 and Jan 2, 2026). */
  private fun pitchOf(l: WallpaperLayout) = l.dots[1].cx - l.dots[0].cx

  /** Weekday column (0..6) of a day in its month, measured from the month's label. */
  private fun columnOf(l: WallpaperLayout, dayIndex: Int, month: Int): Int {
    val monthLeft = l.labels[month - 1].x + l.dots[0].radius
    return Math.round((l.dots[dayIndex].cx - monthLeft) / pitchOf(l))
  }

  @Test
  fun `one dot per day, matching image2 on Jan 4`() {
    val l = layout()
    assertEquals(365, l.dots.size)
    assertEquals(3, l.dots.count { it.state == DotState.PAST })
    assertEquals(DotState.TODAY, l.dots[3].state)
    assertEquals(361, l.dots.count { it.state == DotState.FUTURE })
    assertEquals(366, layout(YearProgress.of(2028, 3, 1)).dots.size)
  }

  @Test
  fun `twelve month labels in a 3 by 4 grid`() {
    val l = layout()
    assertEquals(listOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"), l.labels.map { it.text })
    assertEquals(3, l.labels.map { it.x }.distinct().size)
    assertEquals(4, l.labels.map { it.centerY }.distinct().size)
  }

  @Test
  fun `Sunday-first week puts Jan 1 2026 (a Thursday) in the 5th column`() {
    val l = layout(firstDayOfWeek = Calendar.SUNDAY)
    assertEquals(4, columnOf(l, dayIndex = 0, month = 1))
    // Jan 4 is a Sunday, so it starts the second row in the first column (as in image2).
    assertEquals(0, columnOf(l, dayIndex = 3, month = 1))
    assertTrue(l.dots[3].cy > l.dots[2].cy)
  }

  @Test
  fun `Monday-first week shifts every day one column left`() {
    val l = layout(firstDayOfWeek = Calendar.MONDAY)
    assertEquals(3, columnOf(l, dayIndex = 0, month = 1))
    // Jan 4 (Sunday) is now the last day of the first week row.
    assertEquals(6, columnOf(l, dayIndex = 3, month = 1))
    assertEquals(l.dots[0].cy, l.dots[3].cy, 0.01f)
  }

  @Test
  fun `months that need six week rows fit inside their block`() {
    // May 2026 starts on a Friday and has 31 days: with Sunday-first weeks it spans 6 rows.
    val l = layout(firstDayOfWeek = Calendar.SUNDAY)
    val mayStart = 31 + 28 + 31 + 30
    val may = l.dots.subList(mayStart, mayStart + 31)
    assertEquals(6, may.map { it.cy }.distinct().size)
    // August sits directly below May: May's 6th row must end above August's name.
    val augLabelTop = l.labels[7].centerY - l.labelTextSize / 2
    assertTrue("May's last row overlaps the August label", may.maxOf { it.cy + it.radius } < augLabelTop)
  }

  @Test
  fun `months do not overlap horizontally`() {
    val l = layout()
    val jan = l.dots.subList(0, 31)
    val feb = l.dots.subList(31, 59)
    assertTrue(jan.maxOf { it.cx + it.radius } < feb.minOf { it.cx - it.radius })
  }

  @Test
  fun `everything stays inside the shared safe area`() {
    for (fdw in listOf(Calendar.SUNDAY, Calendar.MONDAY, Calendar.SATURDAY)) {
      for ((w, h) in screens) {
        val l = layout(firstDayOfWeek = fdw, w = w, h = h)
        val top = l.labels.minOf { it.centerY - l.labelTextSize / 2 }
        val bottom = l.footerCenterY + l.textSize / 2
        assertTrue("$w x $h: starts above the safe area ($top)", top >= h * 0.2765f - 0.5f)
        assertTrue("$w x $h: runs into the charging info ($bottom)", bottom <= h * 0.78f + 0.5f)
        assertTrue(l.dots.all { it.cx - it.radius > 0 && it.cx + it.radius < w })
        assertTrue(l.labels.all { it.x > 0 })
      }
    }
  }

  @Test
  fun `footer sits below the last row of months`() {
    val l = layout()
    assertTrue(l.footerCenterY - l.textSize / 2 > l.dots.maxOf { it.cy + it.radius })
  }
}
