package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ThemeTest {
  private val allThemes = ThemeBackground.entries.flatMap { bg ->
    ThemeAccent.entries.map { accent -> Theme(bg, ThemeTexture.NONE, accent) }
  }

  private fun name(t: Theme) = "${t.background.label} · ${t.accent.label}"

  @Test
  fun `catalog has 10 backgrounds in two families, 8 accents and 5 textures`() {
    assertEquals(10, ThemeBackground.entries.size)
    assertEquals(5, ThemeBackground.entries.count { it.family == BackgroundFamily.DARK })
    assertEquals(5, ThemeBackground.entries.count { it.family == BackgroundFamily.LIGHT })
    assertEquals(8, ThemeAccent.entries.size)
    assertEquals(5, ThemeTexture.entries.size)
    for (ids in listOf(ThemeBackground.entries.map { it.id }, ThemeAccent.entries.map { it.id }, ThemeTexture.entries.map { it.id })) {
      assertEquals(ids.size, ids.toSet().size)
    }
  }

  @Test
  fun `ids round-trip and unknown ids fall back to the default theme`() {
    assertEquals(Theme(ThemeBackground.CREAM, ThemeTexture.PAPER, ThemeAccent.VIOLET), Theme.fromIds("cream", "paper", "violet"))
    assertEquals(Theme.DEFAULT, Theme.fromIds(null, null, null))
    assertEquals(Theme.DEFAULT, Theme.fromIds("nope", "nope", "nope"))
  }

  @Test
  fun `default theme keeps the approved look`() {
    val style = Theme.DEFAULT.style()
    assertEquals(0xFF000000.toInt(), style.background)
    assertEquals(0xFFE6E6E6.toInt(), style.pastDot)
    assertEquals(0xFFFF4D42.toInt(), style.todayDot)
    assertEquals(0xFF242424.toInt(), style.futureDot)
  }

  @Test
  fun `past days are neutral - soft white on dark, near-black on light`() {
    for (t in allThemes) {
      val expected = if (t.family == BackgroundFamily.DARK) 0xFFE6E6E6.toInt() else 0xFF1E1E1E.toInt()
      assertEquals(name(t), expected, t.style().pastDot)
    }
  }

  @Test
  fun `accent uses the shade made for the background family`() {
    val onCream = Theme(ThemeBackground.CREAM, ThemeTexture.NONE, ThemeAccent.GOLD).style()
    val onBlack = Theme(ThemeBackground.BLACK, ThemeTexture.NONE, ThemeAccent.GOLD).style()
    assertEquals(ThemeAccent.GOLD.onLight, onCream.todayDot)
    assertEquals(ThemeAccent.GOLD.onDark, onBlack.todayDot)
    assertEquals(onCream.todayDot, onCream.highlightText)
  }

  @Test
  fun `every combination is readable`() {
    for (t in allThemes) {
      val s = t.style()
      val c = ColorMath::contrast
      // Today's dot and the footer highlight: at least 3:1 (WCAG for graphics and large text).
      assertTrue("${name(t)}: today ${c(s.todayDot, s.background)}", c(s.todayDot, s.background) >= 3.0)
      // Past days: strong contrast.
      assertTrue("${name(t)}: past ${c(s.pastDot, s.background)}", c(s.pastDot, s.background) >= 7.0)
      // Month names and the grey footer text.
      assertTrue("${name(t)}: grey text ${c(s.mutedText, s.background)}", c(s.mutedText, s.background) >= 3.0)
      // Future days: visible against the background, but clearly softer than past days.
      assertTrue("${name(t)}: future ${c(s.futureDot, s.background)}", c(s.futureDot, s.background) >= 1.2)
      assertTrue("${name(t)}: past vs future ${c(s.pastDot, s.futureDot)}", c(s.pastDot, s.futureDot) >= 3.0)
      // Today must stand out from the past days around it. They differ in hue (gold vs white),
      // so this uses perceived color difference rather than brightness contrast.
      val diff = ColorMath.deltaE(s.todayDot, s.pastDot)
      assertTrue("${name(t)}: today vs past ΔE $diff", diff >= 40.0)
    }
  }

  @Test
  fun `contrast math matches WCAG reference values`() {
    assertEquals(21.0, ColorMath.contrast(0xFF000000.toInt(), 0xFFFFFFFF.toInt()), 0.01)
    assertEquals(1.0, ColorMath.contrast(0xFF777777.toInt(), 0xFF777777.toInt()), 0.0001)
    assertEquals(4.48, ColorMath.contrast(0xFF777777.toInt(), 0xFFFFFFFF.toInt()), 0.01)
  }

  @Test
  fun `color difference matches CIELAB reference values`() {
    // White is L*100, black is L*0, so they are 100 apart; identical colors are 0 apart.
    assertEquals(100.0, ColorMath.deltaE(0xFFFFFFFF.toInt(), 0xFF000000.toInt()), 0.1)
    assertEquals(0.0, ColorMath.deltaE(0xFF4DB8FF.toInt(), 0xFF4DB8FF.toInt()), 0.0001)
    // Pure red is about L*53, a*80, b*67.
    assertEquals(sqrtOf(53.24, 80.09, 67.20), ColorMath.deltaE(0xFFFF0000.toInt(), 0xFF000000.toInt()), 0.5)
  }

  private fun sqrtOf(vararg v: Double) = kotlin.math.sqrt(v.sumOf { it * it })
}
