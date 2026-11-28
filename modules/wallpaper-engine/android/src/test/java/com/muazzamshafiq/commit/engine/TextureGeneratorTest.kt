package com.muazzamshafiq.commit.engine

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TextureGeneratorTest {
  private val w = 216
  private val h = 480
  private val grey = 0xFF808080.toInt()

  private fun meanBrightness(pixels: IntArray) = pixels.map { ColorMath.green(it) }.average()

  @Test
  fun `none is a flat fill`() {
    val p = TextureGenerator.pixels(w, h, grey, ThemeTexture.NONE)
    assertTrue(p.all { it == grey })
  }

  @Test
  fun `textures are identical every time (fixed seed)`() {
    for (t in ThemeTexture.entries) {
      assertArrayEquals(t.id, TextureGenerator.pixels(w, h, grey, t), TextureGenerator.pixels(w, h, grey, t))
    }
  }

  @Test
  fun `grain, paper and carbon keep the background's average color`() {
    for (t in listOf(ThemeTexture.GRAIN, ThemeTexture.PAPER, ThemeTexture.CARBON)) {
      val mean = meanBrightness(TextureGenerator.pixels(w, h, grey, t))
      assertEquals(t.id, 128.0, mean, 1.5)
    }
  }

  @Test
  fun `textures stay subtle`() {
    for (t in ThemeTexture.entries) {
      val p = TextureGenerator.pixels(w, h, grey, t)
      val spread = p.map { ColorMath.green(it) - 128 }
      val typical = spread.map { it * it }.average().let { kotlin.math.sqrt(it) }
      assertTrue("${t.id} typical deviation $typical", typical <= 12.0)
    }
  }

  @Test
  fun `vignette is brighter in the center than at the corners`() {
    val p = TextureGenerator.pixels(w, h, grey, ThemeTexture.VIGNETTE)
    val center = ColorMath.green(p[(h / 2) * w + w / 2])
    val corner = ColorMath.green(p[0])
    assertTrue("center $center vs corner $corner", center > 128 && corner < 128)
  }

  @Test
  fun `channels are clamped, so pure black never goes negative`() {
    val p = TextureGenerator.pixels(w, h, 0xFF000000.toInt(), ThemeTexture.GRAIN)
    assertTrue(p.all { ColorMath.red(it) in 0..255 && (it ushr 24) == 0xFF })
  }

  @Test
  fun `carbon weave repeats every 18 pixels`() {
    val p = TextureGenerator.pixels(w, h, grey, ThemeTexture.CARBON)
    for (y in 0 until 36) for (x in 0 until 36) assertEquals(p[y * w + x], p[(y + 18) * w + x + 18])
  }
}
