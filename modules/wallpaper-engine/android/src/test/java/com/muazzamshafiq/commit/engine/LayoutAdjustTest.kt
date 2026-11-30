package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

class LayoutAdjustTest {
  private val today = YearProgress.of(2026, 11, 30)
  private val leapYear = YearProgress.of(2028, 6, 1)
  private val screens = listOf(1080 to 2400, 1179 to 2556, 720 to 1280, 1440 to 3200, 1344 to 2992, 1080 to 2340)

  private val sizes = LayoutAdjust.MIN_SIZE..LayoutAdjust.MAX_SIZE step LayoutAdjust.SIZE_STEP
  private val offsets = LayoutAdjust.MIN_OFFSET..LayoutAdjust.MAX_OFFSET step LayoutAdjust.OFFSET_STEP

  private fun year(w: Int, h: Int, adjust: LayoutAdjust, progress: YearProgress = today) =
    LayoutCalculator.compute(w, h, progress, adjust = adjust)

  private fun months(w: Int, h: Int, adjust: LayoutAdjust, progress: YearProgress = today) =
    MonthsLayoutCalculator.compute(w, h, progress, Calendar.MONDAY, adjust = adjust)

  private fun topOf(l: WallpaperLayout): Float = minOf(
    l.dots.minOf { it.cy - it.radius },
    l.labels.minOfOrNull { it.centerY - l.labelTextSize / 2 } ?: Float.MAX_VALUE,
  )

  private fun bottomOf(l: WallpaperLayout): Float = l.footerCenterY + l.textSize / 2

  private fun pitchOf(l: WallpaperLayout): Float = l.dots[1].cx - l.dots[0].cx

  @Test
  fun `defaults draw exactly the original layout`() {
    for ((w, h) in screens) {
      assertEquals(LayoutCalculator.compute(w, h, today), year(w, h, LayoutAdjust.DEFAULT))
      assertEquals(
        MonthsLayoutCalculator.compute(w, h, today, Calendar.MONDAY),
        months(w, h, LayoutAdjust.DEFAULT),
      )
    }
  }

  @Test
  fun `every size and position stays on the screen`() {
    for ((w, h) in screens) {
      for (size in sizes) {
        for (offset in offsets) {
          val adjust = LayoutAdjust(size, offset)
          for (progress in listOf(today, leapYear)) {
            for (l in listOf(year(w, h, adjust, progress), months(w, h, adjust, progress))) {
              val where = "$w x $h, size $size, offset $offset"
              assertTrue("$where: starts at ${topOf(l) / h}", topOf(l) >= h * LayoutAdjust.SCREEN_TOP - 0.5f)
              assertTrue("$where: ends at ${bottomOf(l) / h}", bottomOf(l) <= h * LayoutAdjust.SCREEN_BOTTOM + 0.5f)
              assertTrue("$where: dots off the sides", l.dots.all { it.cx - it.radius > 0 && it.cx + it.radius < w })
              assertTrue("$where: labels off the left", l.labels.all { it.x > 0 })
              val gridBottom = l.dots.maxOf { it.cy + it.radius }
              assertTrue("$where: footer overlaps the grid", l.footerCenterY - l.textSize / 2 > gridBottom)
            }
          }
        }
      }
    }
  }

  @Test
  fun `size scales the dots and footer from the top`() {
    val normal = year(1080, 2400, LayoutAdjust.DEFAULT)
    val small = year(1080, 2400, LayoutAdjust(sizePercent = 80))
    val big = year(1080, 2400, LayoutAdjust(sizePercent = 110))
    assertEquals(0.8f, pitchOf(small) / pitchOf(normal), 0.001f)
    assertEquals(1.1f, pitchOf(big) / pitchOf(normal), 0.001f)
    assertEquals(0.8f, small.textSize / normal.textSize, 0.001f)
    // The first row stays where the user approved it; only the bottom moves.
    assertEquals(normal.dots[0].cy - normal.dots[0].radius, small.dots[0].cy - small.dots[0].radius, 3f)
    assertEquals(normal.dots[0].cy - normal.dots[0].radius, big.dots[0].cy - big.dots[0].radius, 3f)
  }

  @Test
  fun `position moves the whole block without resizing it`() {
    val normal = year(1080, 2400, LayoutAdjust.DEFAULT)
    val up = year(1080, 2400, LayoutAdjust(offsetPercent = -5))
    val down = year(1080, 2400, LayoutAdjust(offsetPercent = 5))
    assertEquals(-120f, up.dots[0].cy - normal.dots[0].cy, 0.5f)
    assertEquals(120f, down.dots[0].cy - normal.dots[0].cy, 0.5f)
    assertEquals(-120f, up.footerCenterY - normal.footerCenterY, 0.5f)
    assertEquals(pitchOf(normal), pitchOf(down), 0.001f)
  }

  @Test
  fun `months design scales and moves the same way`() {
    val normal = months(1080, 2400, LayoutAdjust.DEFAULT)
    val adjusted = months(1080, 2400, LayoutAdjust(sizePercent = 90, offsetPercent = -4))
    assertEquals(0.9f, pitchOf(adjusted) / pitchOf(normal), 0.001f)
    assertEquals(0.9f, adjusted.labelTextSize / normal.labelTextSize, 0.001f)
    assertEquals(-96f, topOf(adjusted) - topOf(normal), 1f)
  }

  @Test
  fun `the footer is shown by default`() {
    assertTrue(year(1080, 2400, LayoutAdjust.DEFAULT).showFooter)
    assertTrue(months(1080, 2400, LayoutAdjust.DEFAULT).showFooter)
  }

  @Test
  fun `hiding the footer leaves every dot and label in place`() {
    for ((w, h) in screens) {
      for (adjust in listOf(LayoutAdjust.DEFAULT, LayoutAdjust(90, -6), LayoutAdjust(LayoutAdjust.MAX_SIZE, LayoutAdjust.MAX_OFFSET))) {
        val hidden = adjust.copy(showFooter = false)
        for ((shown, without) in listOf(year(w, h, adjust) to year(w, h, hidden), months(w, h, adjust) to months(w, h, hidden))) {
          assertTrue(shown.showFooter)
          assertEquals(false, without.showFooter)
          assertEquals(shown.copy(showFooter = false), without)
        }
      }
    }
  }

  @Test
  fun `out-of-range values are clamped`() {
    assertEquals(year(1080, 2400, LayoutAdjust(LayoutAdjust.MAX_SIZE, LayoutAdjust.MAX_OFFSET)), year(1080, 2400, LayoutAdjust(500, 90)))
    assertEquals(year(1080, 2400, LayoutAdjust(LayoutAdjust.MIN_SIZE, LayoutAdjust.MIN_OFFSET)), year(1080, 2400, LayoutAdjust(-20, -90)))
  }

  @Test
  fun `a block pushed past the bottom slides back up instead of leaving the screen`() {
    val l = year(1080, 2400, LayoutAdjust(LayoutAdjust.MAX_SIZE, LayoutAdjust.MAX_OFFSET))
    assertEquals(2400 * LayoutAdjust.SCREEN_BOTTOM, bottomOf(l), 1f)
  }
}
