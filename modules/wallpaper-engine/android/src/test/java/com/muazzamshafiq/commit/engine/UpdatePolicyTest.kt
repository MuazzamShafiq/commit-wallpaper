package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar
import java.util.TimeZone

class UpdatePolicyTest {
  private val karachi = TimeZone.getTimeZone("Asia/Karachi")

  private fun millis(tz: TimeZone, y: Int, m: Int, d: Int, h: Int, min: Int, s: Int = 0): Long =
    Calendar.getInstance(tz).apply {
      clear()
      set(y, m - 1, d, h, min, s)
    }.timeInMillis

  @Test
  fun `next midnight from the evening is the start of tomorrow plus 5 seconds`() {
    val now = millis(karachi, 2026, 11, 28, 18, 30)
    assertEquals(millis(karachi, 2026, 11, 29, 0, 0, 5), UpdatePolicy.nextMidnightMillis(now, karachi))
  }

  @Test
  fun `a run just after midnight schedules the following midnight`() {
    val now = millis(karachi, 2026, 11, 29, 0, 0, 6)
    assertEquals(millis(karachi, 2026, 11, 30, 0, 0, 5), UpdatePolicy.nextMidnightMillis(now, karachi))
  }

  @Test
  fun `new year's eve rolls into the next year`() {
    val now = millis(karachi, 2026, 12, 31, 23, 59, 59)
    assertEquals(millis(karachi, 2027, 1, 1, 0, 0, 5), UpdatePolicy.nextMidnightMillis(now, karachi))
  }

  @Test
  fun `DST change in London keeps midnight at midnight`() {
    val london = TimeZone.getTimeZone("Europe/London")
    val now = millis(london, 2027, 3, 27, 20, 0) // clocks go forward at 01:00 on Mar 28
    val next = UpdatePolicy.nextMidnightMillis(now, london)
    val cal = Calendar.getInstance(london).apply { timeInMillis = next }
    assertEquals(28, cal.get(Calendar.DAY_OF_MONTH))
    assertEquals(0, cal.get(Calendar.HOUR_OF_DAY))
  }

  @Test
  fun `where DST skips midnight, the update runs at the first moment of the day`() {
    // Brazil 2018-11-04: clocks jumped from 00:00 straight to 01:00.
    val saoPaulo = TimeZone.getTimeZone("America/Sao_Paulo")
    val now = millis(saoPaulo, 2018, 11, 3, 22, 0)
    val next = UpdatePolicy.nextMidnightMillis(now, saoPaulo)
    val cal = Calendar.getInstance(saoPaulo).apply { timeInMillis = next }
    assertEquals(4, cal.get(Calendar.DAY_OF_MONTH))
    assertEquals(1, cal.get(Calendar.HOUR_OF_DAY))
    assertEquals(2 * 60 * 60 * 1000L + 5_000L, next - now) // 22:00 → 01:00:05 is 2 real hours
  }

  @Test
  fun `decision covers every case`() {
    assertEquals(UpdateDecision.DISABLED, UpdatePolicy.decide(false, "2026-11-28", "2026-11-29"))
    assertEquals(UpdateDecision.NEVER_SET, UpdatePolicy.decide(true, null, "2026-11-29"))
    assertEquals(UpdateDecision.UPDATE, UpdatePolicy.decide(true, "2026-11-28", "2026-11-29"))
    assertEquals(UpdateDecision.UP_TO_DATE, UpdatePolicy.decide(true, "2026-11-29", "2026-11-29"))
    assertEquals(UpdateDecision.UPDATE, UpdatePolicy.decide(true, "2026-11-29", "2026-11-29", force = true))
    assertEquals(UpdateDecision.NEVER_SET, UpdatePolicy.decide(true, null, "2026-11-29", force = true))
  }

  @Test
  fun `log keeps the newest entries first and trims old ones`() {
    var log = emptyList<String>()
    for (i in 1..35) log = UpdatePolicy.appendLog(log, "entry $i")
    assertEquals(30, log.size)
    assertEquals("entry 35", log.first())
    assertEquals("entry 6", log.last())
  }

  @Test
  fun `log entry format`() {
    val at = millis(karachi, 2026, 11, 29, 0, 0, 5)
    assertEquals(
      "2026-11-29 00:00:05 · alarm · updated",
      UpdatePolicy.logEntry(at, karachi, UpdateReason.ALARM, "updated"),
    )
  }
}
