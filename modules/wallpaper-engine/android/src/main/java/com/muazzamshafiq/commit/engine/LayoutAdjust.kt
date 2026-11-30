package com.muazzamshafiq.commit.engine

/** Where a block of dots and its footer goes: dot spacing, footer text size and top edge, in px. */
data class BlockPlacement(val pitch: Float, val textSize: Float, val top: Float)

/**
 * The user's size, position and footer choice on top of a design's default layout. Phones put the lock-screen
 * clock, charging info and fingerprint sensor in different places, so one fixed layout can't clear
 * them on every phone. The defaults draw the original layout, pixel for pixel.
 *
 * Out-of-range values are clamped, and every adjusted layout stays between [SCREEN_TOP] and
 * [SCREEN_BOTTOM], so no setting can push the wallpaper off the screen.
 *
 * Hiding the footer ([showFooter] false) only skips drawing it: the dots stay exactly where they are,
 * so turning it on and off never moves the grid.
 */
data class LayoutAdjust(
  val sizePercent: Int = DEFAULT_SIZE,
  val offsetPercent: Int = DEFAULT_OFFSET,
  val showFooter: Boolean = DEFAULT_SHOW_FOOTER,
) {
  /** Multiplier for the dot spacing and the footer text. */
  val scale: Float get() = sizePercent.coerceIn(MIN_SIZE, MAX_SIZE) / 100f

  /** How far the block's top moves down (negative: up), as a share of the screen height. */
  val offsetFraction: Float get() = offsetPercent.coerceIn(MIN_OFFSET, MAX_OFFSET) / 100f

  /**
   * Scales and moves a block whose default layout has [defaultPitch] spacing and starts at
   * [defaultTop]. The block is [pitchesInBlock] spacings tall plus half the footer text. The size
   * grows from the top, so the first row stays put; if the block no longer fits on the screen, it
   * shrinks just enough to fit.
   */
  fun place(
    height: Int,
    defaultPitch: Float,
    maxPitchFromWidth: Float,
    pitchesInBlock: Float,
    defaultTextSize: Float,
    defaultTop: Float,
  ): BlockPlacement {
    val textSize = defaultTextSize * scale
    val room = height * (SCREEN_BOTTOM - SCREEN_TOP)
    val pitch = minOf(defaultPitch * scale, maxPitchFromWidth, (room - textSize / 2f) / pitchesInBlock)
    val blockHeight = pitch * pitchesInBlock + textSize / 2f
    val minTop = height * SCREEN_TOP
    val maxTop = maxOf(minTop, height * SCREEN_BOTTOM - blockHeight)
    val top = (defaultTop + height * offsetFraction).coerceIn(minTop, maxTop)
    return BlockPlacement(pitch, textSize, top)
  }

  companion object {
    const val DEFAULT_SIZE = 100
    const val MIN_SIZE = 80
    const val MAX_SIZE = 115
    const val SIZE_STEP = 5

    const val DEFAULT_OFFSET = 0
    const val MIN_OFFSET = -12
    const val MAX_OFFSET = 12
    const val OFFSET_STEP = 1

    const val DEFAULT_SHOW_FOOTER = true

    /** Nothing goes above this line, clear of the status bar (share of the height). */
    const val SCREEN_TOP = 0.06f

    /** Nothing goes below this line, clear of the gesture bar (share of the height). */
    const val SCREEN_BOTTOM = 0.94f

    /** Widest a design may get from its first to its last dot column (share of the width). */
    const val MAX_SPAN = 0.9f

    val DEFAULT = LayoutAdjust()
  }
}
