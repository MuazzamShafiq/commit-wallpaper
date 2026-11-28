package com.muazzamshafiq.commit.engine

import android.app.WallpaperManager
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

class WallpaperTargetTest {
  @Test
  fun `maps each target to WallpaperManager flags`() {
    assertEquals(WallpaperManager.FLAG_LOCK, WallpaperTarget.LOCK.flags)
    assertEquals(WallpaperManager.FLAG_SYSTEM, WallpaperTarget.HOME.flags)
    assertEquals(WallpaperManager.FLAG_LOCK or WallpaperManager.FLAG_SYSTEM, WallpaperTarget.BOTH.flags)
  }

  @Test
  fun `parses ids and falls back to the lock screen`() {
    assertEquals(WallpaperTarget.HOME, WallpaperTarget.fromId("home"))
    assertEquals(WallpaperTarget.BOTH, WallpaperTarget.fromId("both"))
    assertEquals(WallpaperTarget.LOCK, WallpaperTarget.fromId(null))
    assertEquals(WallpaperTarget.LOCK, WallpaperTarget.fromId("garbage"))
  }

  @Test
  fun `iso date round-trips through day of year`() {
    assertEquals("2026-01-01", YearProgress.of(2026, 1, 1).isoDate())
    assertEquals("2026-11-28", YearProgress.of(2026, 11, 28).isoDate())
    assertEquals("2026-12-31", YearProgress.of(2026, 12, 31).isoDate())
    assertEquals("2028-02-29", YearProgress.of(2028, 2, 29).isoDate())
    assertEquals("2028-03-01", YearProgress.of(2028, 3, 1).isoDate())
    for (day in 1..366) {
      val p = YearProgress(2028, day)
      val (y, m, d) = p.isoDate().split("-").map(String::toInt)
      assertEquals(p, YearProgress.of(y, m, d))
    }
  }

  @Test
  fun `today reads the calendar's local date`() {
    val calendar = Calendar.getInstance().apply { set(2026, Calendar.NOVEMBER, 28, 23, 59) }
    assertEquals(YearProgress.of(2026, 11, 28), YearProgress.today(calendar))
  }
}
