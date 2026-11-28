package com.muazzamshafiq.commit.engine

/** ARGB colors. The defaults are sampled from the reference wallpaper. */
data class WallpaperStyle(
  val background: Int = 0xFF000000.toInt(),
  val pastDot: Int = 0xFFC8423A.toInt(),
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
