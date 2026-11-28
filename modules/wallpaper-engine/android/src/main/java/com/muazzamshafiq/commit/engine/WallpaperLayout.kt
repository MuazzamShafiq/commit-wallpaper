package com.muazzamshafiq.commit.engine

import kotlin.math.ceil
import kotlin.math.min

enum class DotState { PAST, TODAY, FUTURE }

data class Dot(val cx: Float, val cy: Float, val radius: Float, val state: DotState)

data class WallpaperLayout(
  val width: Int,
  val height: Int,
  val dots: List<Dot>,
  /** Vertical center of the footer line. */
  val footerCenterY: Float,
  val textSize: Float,
)

/**
 * Started from the reference wallpaper (References/image.png, 15 columns), then shaped by
 * testing on a real lock screen:
 * - 17 columns at ~85% of the width: big dots, but a grid short enough (22 rows) to leave
 *   room for the footer below it.
 * - Everything is drawn inside a safe band, between the lock-screen clock at the top and the
 *   in-display fingerprint sensor at the bottom (S20 FE: sensor touch area at 87.5–97.3%).
 * Sizes are relative to the screen so the design keeps its look on any phone.
 */
data class LayoutSpec(
  val columns: Int = 17,
  /** Distance from the first to the last column's center, as a share of the width. */
  val gridSpanFraction: Float = 0.825f,
  /** Dot diameter as a share of the dot spacing. */
  val dotFill: Float = 0.71f,
  /** Today's dot is drawn slightly larger. */
  val todayScale: Float = 1.15f,
  /** Top of the safe band, below the lock-screen clock and date (share of the height). */
  val safeTopFraction: Float = 0.233f,
  /** Bottom of the safe band, above in-display fingerprint sensors (share of the height). */
  val safeBottomFraction: Float = 0.86f,
  /** Gap between the last row's center and the footer's center, in dot spacings. */
  val footerGapPitches: Float = 1.5f,
  val textSizeFraction: Float = 0.037f,
)

object LayoutCalculator {
  fun compute(
    width: Int,
    height: Int,
    progress: YearProgress,
    spec: LayoutSpec = LayoutSpec(),
  ): WallpaperLayout {
    require(width > 0 && height > 0) { "width and height must be positive" }
    val rows = ceil(progress.totalDays / spec.columns.toFloat()).toInt()
    val textSize = width * spec.textSizeFraction

    val bandTop = height * spec.safeTopFraction
    val bandHeight = height * (spec.safeBottomFraction - spec.safeTopFraction)

    // The block runs from the top of the first row's dots down to the bottom of the footer:
    // pitch × (rows - 1 + topDotRadius + footerGap) + textSize / 2.
    // The top margin fits today's enlarged dot, in case today is in the first row.
    val topDotRadiusPitches = spec.dotFill / 2f * spec.todayScale
    val pitchesInBlock = (rows - 1) + topDotRadiusPitches + spec.footerGapPitches
    val pitchFromWidth = width * spec.gridSpanFraction / (spec.columns - 1)
    val pitchFromHeight = (bandHeight - textSize / 2f) / pitchesInBlock
    val pitch = min(pitchFromWidth, pitchFromHeight)

    // Center the block vertically inside the safe band.
    val blockHeight = pitch * pitchesInBlock + textSize / 2f
    val blockTop = bandTop + (bandHeight - blockHeight) / 2f

    val radius = pitch * spec.dotFill / 2f
    val firstX = width / 2f - pitch * (spec.columns - 1) / 2f
    val firstY = blockTop + pitch * topDotRadiusPitches

    val dots = (1..progress.totalDays).map { day ->
      val index = day - 1
      val state = when {
        day < progress.dayOfYear -> DotState.PAST
        day == progress.dayOfYear -> DotState.TODAY
        else -> DotState.FUTURE
      }
      Dot(
        cx = firstX + (index % spec.columns) * pitch,
        cy = firstY + (index / spec.columns) * pitch,
        radius = if (state == DotState.TODAY) radius * spec.todayScale else radius,
        state = state,
      )
    }

    val lastRowY = firstY + (rows - 1) * pitch
    return WallpaperLayout(
      width = width,
      height = height,
      dots = dots,
      footerCenterY = lastRowY + spec.footerGapPitches * pitch,
      textSize = textSize,
    )
  }
}
