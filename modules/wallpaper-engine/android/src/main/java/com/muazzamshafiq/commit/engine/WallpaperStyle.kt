package com.muazzamshafiq.commit.engine

/**
 * ARGB colors. Sampled from the reference wallpaper, except past days: they're soft white
 * (not pure white, which is harsh on AMOLED at night) so only today stands out in red.
 */
data class WallpaperStyle(
  val background: Int = 0xFF000000.toInt(),
  val pastDot: Int = 0xFFE6E6E6.toInt(),
  val todayDot: Int = 0xFFFF4D42.toInt(),
  val futureDot: Int = 0xFF242424.toInt(),
  val highlightText: Int = 0xFFC8423A.toInt(),
  val mutedText: Int = 0xFF7A7A7A.toInt(),
) {
  fun colorFor(state: DotState): Int = when (state) {
    DotState.PAST -> pastDot
    DotState.TODAY -> todayDot
    DotState.FUTURE -> futureDot
  }
}
