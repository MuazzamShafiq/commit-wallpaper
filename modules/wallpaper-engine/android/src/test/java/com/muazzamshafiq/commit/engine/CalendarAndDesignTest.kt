package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar
import java.util.GregorianCalendar

class CalendarAndDesignTest {
  @Test
  fun `dayOfWeek matches java util Calendar for every day of 2024 to 2030`() {
    for (year in 2024..2030) {
      for (month in 1..12) {
        for (day in 1..YearProgress.monthLength(year, month)) {
          val expected = GregorianCalendar(year, month - 1, day).get(Calendar.DAY_OF_WEEK)
          assertEquals("$year-$month-$day", expected, YearProgress.dayOfWeek(year, month, day))
        }
      }
    }
  }

  @Test
  fun `known weekdays`() {
    assertEquals(Calendar.THURSDAY, YearProgress.dayOfWeek(2026, 1, 1))
    assertEquals(Calendar.SUNDAY, YearProgress.dayOfWeek(2026, 1, 4)) // "Sun 4 Jan" in image2
    assertEquals(Calendar.FRIDAY, YearProgress.dayOfWeek(2027, 1, 1))
    assertEquals(Calendar.TUESDAY, YearProgress.dayOfWeek(2028, 2, 29))
  }

  @Test
  fun `both designs share the full footer, including on Jan 4 from image2`() {
    assertEquals("361 days left · 1% complete", FooterText.of(YearProgress.of(2026, 1, 4)).full)
  }

  @Test
  fun `design ids round-trip and fall back to year`() {
    assertEquals(WallpaperDesign.MONTHS, WallpaperDesign.fromId("months"))
    assertEquals(WallpaperDesign.YEAR, WallpaperDesign.fromId("year"))
    assertEquals(WallpaperDesign.YEAR, WallpaperDesign.fromId(null))
    assertEquals(WallpaperDesign.YEAR, WallpaperDesign.fromId("unknown"))
  }

  @Test
  fun `the pre-rename id "dots" still reads as the Year design`() {
    // Phones that saved the design before it was renamed keep their wallpaper.
    assertEquals(WallpaperDesign.YEAR, WallpaperDesign.fromId("dots"))
  }
}
