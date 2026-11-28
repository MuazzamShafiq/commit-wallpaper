package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LayoutCalculatorTest {
  private val jan15 = YearProgress.of(2026, 1, 15)
  private val screens = listOf(1080 to 2400, 1179 to 2556, 720 to 1280, 1440 to 3200)

  @Test
  fun `one dot per day with correct states`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    assertEquals(365, layout.dots.size)
    assertEquals(14, layout.dots.count { it.state == DotState.PAST })
    assertEquals(1, layout.dots.count { it.state == DotState.TODAY })
    assertEquals(350, layout.dots.count { it.state == DotState.FUTURE })
    assertEquals(DotState.TODAY, layout.dots[14].state)
  }

  @Test
  fun `leap year draws 366 dots`() {
    val layout = LayoutCalculator.compute(1080, 2400, YearProgress.of(2028, 6, 1))
    assertEquals(366, layout.dots.size)
    assertEquals(9, layout.dots.groupBy { it.cy }.values.last().size)
  }

  @Test
  fun `grid is 17 columns by 22 rows, centered horizontally`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val rows = layout.dots.groupBy { it.cy }
    assertEquals(22, rows.size)
    assertEquals(17, rows.values.first().size)
    assertEquals(8, rows.values.last().size)

    val first = layout.dots.first().cx
    val last = layout.dots[16].cx
    assertEquals(1080 / 2f, (first + last) / 2f, 0.5f)
  }

  @Test
  fun `grid spans about 78 percent of a 1080x2400 screen`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val left = layout.dots.minOf { it.cx - it.radius }
    val right = layout.dots.maxOf { it.cx + it.radius }
    val widthShare = (right - left) / 1080f
    assertTrue("grid covers $widthShare of the width", widthShare in 0.75f..0.80f)
  }

  @Test
  fun `today's dot is larger than the others`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    assertTrue(layout.dots[14].radius > layout.dots[0].radius)
  }

  @Test
  fun `footer sits below the grid`() {
    for ((w, h) in screens) {
      val layout = LayoutCalculator.compute(w, h, jan15)
      val gridBottom = layout.dots.maxOf { it.cy + it.radius }
      val footerTop = layout.footerCenterY - layout.textSize / 2
      assertTrue("$w x $h: footer ($footerTop) overlaps the grid ($gridBottom)", footerTop > gridBottom)
    }
  }

  @Test
  fun `everything stays between the lock-screen clock and the charging info`() {
    for ((w, h) in screens) {
      val layout = LayoutCalculator.compute(w, h, jan15)
      val top = layout.dots.minOf { it.cy - it.radius }
      val bottom = layout.footerCenterY + layout.textSize / 2
      assertTrue("$w x $h: starts above the safe band ($top)", top >= h * 0.2765f - 0.5f)
      // S20 FE: charging text around 80%, fingerprint sensor from 87.5%.
      assertTrue("$w x $h: runs into the charging info ($bottom)", bottom <= h * 0.78f + 0.5f)
      assertTrue(layout.dots.all { it.cx - it.radius > 0 && it.cx + it.radius < w })
    }
  }

  @Test
  fun `first row starts at the same height as before on 1080x2400`() {
    // The user approved this starting height on the lock screen; shrinking the dots must not move it.
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val firstRowTop = layout.dots.minOf { it.cy - it.radius }
    assertEquals(2400 * 0.2765f, firstRowTop, 4f)
  }

  @Test
  fun `footer ends near 76 percent on 1080x2400`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val footerBottom = layout.footerCenterY + layout.textSize / 2
    assertTrue("footer ends at ${footerBottom / 2400}", footerBottom / 2400 in 0.75f..0.77f)
  }
}
