package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class YearProgressTest {
  @Test
  fun `matches the reference wallpaper on Jan 15`() {
    val p = YearProgress.of(2026, 1, 15)
    assertEquals(15, p.dayOfYear)
    assertEquals(350, p.daysLeft)
    assertEquals(4, p.percentComplete)
  }

  @Test
  fun `first and last day of a common year`() {
    val first = YearProgress.of(2026, 1, 1)
    assertEquals(1, first.dayOfYear)
    assertEquals(364, first.daysLeft)
    assertEquals(0, first.percentComplete)

    val last = YearProgress.of(2026, 12, 31)
    assertEquals(365, last.dayOfYear)
    assertEquals(0, last.daysLeft)
    assertEquals(100, last.percentComplete)
  }

  @Test
  fun `percent only reaches 100 on the last day`() {
    assertEquals(99, YearProgress.of(2026, 12, 30).percentComplete)
    assertEquals(99, YearProgress.of(2028, 12, 30).percentComplete)
  }

  @Test
  fun `leap years have 366 days and shift days after February`() {
    assertTrue(YearProgress.isLeapYear(2028))
    assertTrue(YearProgress.isLeapYear(2000))
    assertFalse(YearProgress.isLeapYear(1900))
    assertFalse(YearProgress.isLeapYear(2027))

    assertEquals(366, YearProgress.of(2028, 12, 31).dayOfYear)
    assertEquals(60, YearProgress.of(2028, 2, 29).dayOfYear)
    assertEquals(61, YearProgress.of(2028, 3, 1).dayOfYear)
    assertEquals(60, YearProgress.of(2027, 3, 1).dayOfYear)
  }

  @Test
  fun `today in the app's timeline`() {
    val p = YearProgress.of(2026, 11, 28)
    assertEquals(332, p.dayOfYear)
    assertEquals(33, p.daysLeft)
    assertEquals(90, p.percentComplete)
  }

  @Test(expected = IllegalArgumentException::class)
  fun `rejects Feb 29 in a common year`() {
    YearProgress.of(2027, 2, 29)
  }

  @Test(expected = IllegalArgumentException::class)
  fun `rejects day 366 in a common year`() {
    YearProgress(2026, 366)
  }

  @Test
  fun `footer text matches the reference and handles the last days`() {
    assertEquals("350 days left · 4% complete", FooterText.of(YearProgress.of(2026, 1, 15)).full)
    assertEquals("1 day left · 99% complete", FooterText.of(YearProgress.of(2026, 12, 30)).full)
    assertEquals("Last day · 100% complete", FooterText.of(YearProgress.of(2026, 12, 31)).full)
  }
}
