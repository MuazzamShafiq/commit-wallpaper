package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LayoutCalculatorTest {
  private val jan15 = YearProgress.of(2026, 1, 15)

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
  }

  @Test
  fun `grid is 15 columns, centered horizontally, last row holds the remainder`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val rows = layout.dots.groupBy { it.cy }
    assertEquals(25, rows.size)
    assertEquals(15, rows.values.first().size)
    assertEquals(5, rows.values.last().size)

    val first = layout.dots.first().cx
    val last = layout.dots[14].cx
    assertEquals(1080 / 2f, (first + last) / 2f, 0.5f)
  }

  @Test
  fun `grid spans about 83 percent of a 1080x2400 screen`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    val left = layout.dots.minOf { it.cx - it.radius }
    val right = layout.dots.maxOf { it.cx + it.radius }
    val widthShare = (right - left) / 1080f
    assertTrue("grid covers $widthShare of the width", widthShare in 0.80f..0.90f)
  }

  @Test
  fun `today's dot is larger than the others`() {
    val layout = LayoutCalculator.compute(1080, 2400, jan15)
    assertTrue(layout.dots[14].radius > layout.dots[0].radius)
  }

  @Test
  fun `grid and footer sit inside the screen, between clock and shortcuts`() {
    for ((w, h) in listOf(1080 to 2400, 1179 to 2556, 720 to 1280, 1440 to 3200)) {
      val layout = LayoutCalculator.compute(w, h, jan15)
      val top = layout.dots.minOf { it.cy - it.radius }
      val bottom = layout.footerCenterY + layout.textSize
      assertTrue("$w x $h: grid starts too high ($top)", top > h * 0.2f)
      assertTrue("$w x $h: footer too low ($bottom)", bottom < h * 0.93f)
      assertTrue(layout.dots.all { it.cx - it.radius > 0 && it.cx + it.radius < w })
    }
  }
}
