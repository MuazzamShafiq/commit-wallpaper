package com.muazzamshafiq.commit.engine

import kotlin.math.pow
import kotlin.math.roundToInt

private fun argb(hex: Long): Int = hex.toInt()

enum class BackgroundFamily { DARK, LIGHT }

/** Background colors in two families. Past days, future days and grey text are derived from the family. */
enum class ThemeBackground(val id: String, val label: String, val family: BackgroundFamily, val color: Int) {
  BLACK("black", "Black", BackgroundFamily.DARK, argb(0xFF000000)),
  CHARCOAL("charcoal", "Charcoal", BackgroundFamily.DARK, argb(0xFF121212)),
  GRAPHITE("graphite", "Graphite", BackgroundFamily.DARK, argb(0xFF1C1C1E)),
  MIDNIGHT("midnight", "Midnight", BackgroundFamily.DARK, argb(0xFF0B1220)),
  ESPRESSO("espresso", "Espresso", BackgroundFamily.DARK, argb(0xFF17120F)),
  PAPER("paper", "Paper", BackgroundFamily.LIGHT, argb(0xFFFAFAF7)),
  CREAM("cream", "Cream", BackgroundFamily.LIGHT, argb(0xFFF3EDE2)),
  SAND("sand", "Sand", BackgroundFamily.LIGHT, argb(0xFFE9E2D5)),
  MIST("mist", "Mist", BackgroundFamily.LIGHT, argb(0xFFE6E9ED)),
  STONE("stone", "Stone", BackgroundFamily.LIGHT, argb(0xFFDCDAD5));

  companion object {
    fun fromId(id: String?): ThemeBackground = entries.firstOrNull { it.id == id } ?: BLACK
  }
}

/**
 * Accent for today's dot and the footer highlight. Each has a shade tuned for dark backgrounds and
 * one for light backgrounds; the light shades of Orange, Gold, Green and Teal were darkened 5–13%
 * so every accent reaches at least 3:1 contrast on every light background.
 */
enum class ThemeAccent(val id: String, val label: String, val onDark: Int, val onLight: Int) {
  RED("red", "Red", argb(0xFFFF4D42), argb(0xFFD7372C)),
  ORANGE("orange", "Orange", argb(0xFFFF8A3D), argb(0xFFC15817)),
  GOLD("gold", "Gold", argb(0xFFFFC43D), argb(0xFF996E09)),
  GREEN("green", "Green", argb(0xFF6FD66A), argb(0xFF278840)),
  TEAL("teal", "Teal", argb(0xFF2FD4C4), argb(0xFF0D857B)),
  SKY("sky", "Sky", argb(0xFF4DB8FF), argb(0xFF1C74C4)),
  VIOLET("violet", "Violet", argb(0xFFA485FF), argb(0xFF6A4BD6)),
  PINK("pink", "Pink", argb(0xFFFF6FA8), argb(0xFFD23A78));

  fun colorOn(family: BackgroundFamily): Int = if (family == BackgroundFamily.DARK) onDark else onLight

  companion object {
    fun fromId(id: String?): ThemeAccent = entries.firstOrNull { it.id == id } ?: RED
  }
}

/** Subtle surface textures, drawn in code with a fixed seed so they look identical every day. */
enum class ThemeTexture(val id: String, val label: String) {
  NONE("none", "None"),
  GRAIN("grain", "Grain"),
  VIGNETTE("vignette", "Vignette"),
  PAPER("paper", "Paper"),
  CARBON("carbon", "Carbon");

  companion object {
    fun fromId(id: String?): ThemeTexture = entries.firstOrNull { it.id == id } ?: NONE
  }
}

/** A user's mix-and-match choice. Past days are always neutral; only today and the footer carry the accent. */
data class Theme(val background: ThemeBackground, val texture: ThemeTexture, val accent: ThemeAccent) {
  val family: BackgroundFamily get() = background.family

  fun style(): WallpaperStyle {
    val bg = background.color
    val accentColor = accent.colorOn(family)
    return when (family) {
      BackgroundFamily.DARK -> WallpaperStyle(
        background = bg,
        pastDot = argb(0xFFE6E6E6),
        todayDot = accentColor,
        futureDot = ColorMath.mix(bg, argb(0xFFFFFFFF), 0.14f),
        highlightText = accentColor,
        mutedText = argb(0xFF7A7A7A),
      )
      BackgroundFamily.LIGHT -> WallpaperStyle(
        background = bg,
        pastDot = argb(0xFF1E1E1E),
        todayDot = accentColor,
        futureDot = ColorMath.mix(bg, argb(0xFF000000), 0.11f),
        highlightText = accentColor,
        mutedText = argb(0xFF6B6B6B),
      )
    }
  }

  companion object {
    val DEFAULT = Theme(ThemeBackground.BLACK, ThemeTexture.NONE, ThemeAccent.RED)

    fun fromIds(background: String?, texture: String?, accent: String?): Theme =
      Theme(ThemeBackground.fromId(background), ThemeTexture.fromId(texture), ThemeAccent.fromId(accent))
  }
}

/** Color helpers on ARGB ints. Pure, so contrast can be checked in JVM tests. */
object ColorMath {
  fun red(c: Int) = (c shr 16) and 0xFF
  fun green(c: Int) = (c shr 8) and 0xFF
  fun blue(c: Int) = c and 0xFF

  fun rgb(r: Int, g: Int, b: Int): Int = (0xFF shl 24) or (r shl 16) or (g shl 8) or b

  /** Moves [color] toward [target] by [t] (0 = color, 1 = target). */
  fun mix(color: Int, target: Int, t: Float): Int {
    fun channel(a: Int, b: Int) = (a + (b - a) * t).roundToInt()
    return rgb(channel(red(color), red(target)), channel(green(color), green(target)), channel(blue(color), blue(target)))
  }

  /** WCAG relative luminance. */
  fun luminance(c: Int): Double {
    fun linear(v: Int): Double {
      val s = v / 255.0
      return if (s <= 0.04045) s / 12.92 else ((s + 0.055) / 1.055).pow(2.4)
    }
    return 0.2126 * linear(red(c)) + 0.7152 * linear(green(c)) + 0.0722 * linear(blue(c))
  }

  /** WCAG contrast ratio, from 1 (none) to 21 (black on white). */
  fun contrast(a: Int, b: Int): Double {
    val la = luminance(a)
    val lb = luminance(b)
    return (maxOf(la, lb) + 0.05) / (minOf(la, lb) + 0.05)
  }

  /**
   * Perceived color difference (CIE76 ΔE in CIELAB). Unlike [contrast], it counts hue, so it is the
   * right check for two colored marks next to each other (e.g. a gold dot among white dots).
   * Around 2.3 is just noticeable; above 25 the colors are clearly different.
   */
  fun deltaE(a: Int, b: Int): Double {
    val (l1, a1, b1) = lab(a)
    val (l2, a2, b2) = lab(b)
    return kotlin.math.sqrt((l1 - l2).pow(2) + (a1 - a2).pow(2) + (b1 - b2).pow(2))
  }

  private fun lab(c: Int): Triple<Double, Double, Double> {
    fun linear(v: Int): Double {
      val s = v / 255.0
      return if (s <= 0.04045) s / 12.92 else ((s + 0.055) / 1.055).pow(2.4)
    }
    val r = linear(red(c))
    val g = linear(green(c))
    val b = linear(blue(c))
    // sRGB → XYZ (D65), normalized by the white point.
    val x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
    val y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    val z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
    fun f(t: Double) = if (t > 216.0 / 24389) Math.cbrt(t) else (24389.0 / 27 * t + 16) / 116
    return Triple(116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z)))
  }
}
