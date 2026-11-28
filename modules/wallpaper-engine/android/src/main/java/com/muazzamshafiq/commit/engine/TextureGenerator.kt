package com.muazzamshafiq.commit.engine

import java.util.Random
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Draws the background with a texture as ARGB pixels. Pure Kotlin (no Android), with a fixed
 * seed, so the texture is identical every day and can be tested on the JVM. Each texture adds a
 * small brightness offset to every channel; grain, paper and carbon keep the average color.
 * The numbers match the approved mockups (scratch Pillow script).
 */
object TextureGenerator {
  private const val SEED = 365L

  fun pixels(width: Int, height: Int, background: Int, texture: ThemeTexture): IntArray {
    require(width > 0 && height > 0) { "width and height must be positive" }
    val out = IntArray(width * height)
    val r = ColorMath.red(background)
    val g = ColorMath.green(background)
    val b = ColorMath.blue(background)
    fun shade(delta: Float): Int {
      val d = delta.roundToInt()
      return ColorMath.rgb((r + d).coerceIn(0, 255), (g + d).coerceIn(0, 255), (b + d).coerceIn(0, 255))
    }

    when (texture) {
      ThemeTexture.NONE -> out.fill(background)

      // Film grain: gaussian noise, sigma ≈ 7 brightness levels.
      ThemeTexture.GRAIN -> {
        val random = Random(SEED)
        for (i in out.indices) out[i] = shade((random.nextGaussian() * 40 * 0.18).toFloat())
      }

      // Lighter in the center, darker toward the edges and corners.
      ThemeTexture.VIGNETTE -> {
        val cx = width / 2f
        val cy = height / 2f
        for (y in 0 until height) {
          val dy = (y - cy) / cy
          for (x in 0 until width) {
            val dx = (x - cx) / cx
            val v = min(255f, 181f * sqrt(dx * dx + dy * dy))
            out[y * width + x] = shade((90f - v) * 0.6f * 0.22f)
          }
        }
      }

      // Paper: soft low-frequency mottling + fine noise + short fibres.
      ThemeTexture.PAPER -> {
        val random = Random(SEED)
        val gw = maxOf(2, width / 60)
        val gh = maxOf(2, height / 60)
        val coarse = FloatArray(gw * gh) { (random.nextGaussian() * 22).toFloat() }
        for (y in 0 until height) {
          val fy = ((y + 0.5f) * gh / height - 0.5f).coerceIn(0f, gh - 1f)
          val y0 = fy.toInt().coerceAtMost(gh - 2)
          val ty = fy - y0
          for (x in 0 until width) {
            val fx = ((x + 0.5f) * gw / width - 0.5f).coerceIn(0f, gw - 1f)
            val x0 = fx.toInt().coerceAtMost(gw - 2)
            val tx = fx - x0
            val top = coarse[y0 * gw + x0] * (1 - tx) + coarse[y0 * gw + x0 + 1] * tx
            val bottom = coarse[(y0 + 1) * gw + x0] * (1 - tx) + coarse[(y0 + 1) * gw + x0 + 1] * tx
            val mottling = top * (1 - ty) + bottom * ty
            val fine = (random.nextGaussian() * 18).toFloat()
            out[y * width + x] = shade((0.4f * mottling + 0.6f * fine) * 0.14f)
          }
        }
        // Fibres scale with the screen area (4000 on a 1080 × 2400 screen).
        val fibres = (4000L * width * height / (1080L * 2400L)).toInt()
        repeat(fibres) {
          val x = random.nextInt(width)
          val y = random.nextInt(height)
          val length = 6 + random.nextInt(17)
          val dx = random.nextInt(2 * length + 1) - length
          val dy = random.nextInt(2 * (length / 3) + 1) - length / 3
          val delta = (if (random.nextBoolean()) -12f else 12f) * 0.14f
          val steps = maxOf(kotlin.math.abs(dx), kotlin.math.abs(dy), 1)
          for (s in 0..steps) {
            val px = x + dx * s / steps
            val py = y + dy * s / steps
            if (px in 0 until width && py in 0 until height) out[py * width + px] = shade(delta)
          }
        }
      }

      // Carbon fibre: an 18 px weave of alternating vertical and horizontal shading bands.
      ThemeTexture.CARBON -> {
        val cell = 9
        val shades = IntArray(cell) { 108 + (40f * it / (cell - 1)).roundToInt() }
        for (y in 0 until height) {
          val ty = y % (2 * cell)
          for (x in 0 until width) {
            val tx = x % (2 * cell)
            val value = when {
              tx < cell && ty < cell -> shades[ty]
              tx >= cell && ty >= cell -> shades[tx - cell]
              tx >= cell -> 256 - shades[tx - cell]
              else -> 256 - shades[ty - cell]
            }
            out[y * width + x] = shade((value - 128) * 0.32f)
          }
        }
      }
    }
    return out
  }
}
