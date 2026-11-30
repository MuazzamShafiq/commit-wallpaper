package com.muazzamshafiq.commit.engine

import kotlin.math.ceil
import kotlin.math.min

enum class DotState { PAST, TODAY, FUTURE }

data class Dot(val cx: Float, val cy: Float, val radius: Float, val state: DotState)

/** Left-aligned text, vertically centered on [centerY] (month names in the Months design). */
data class TextLabel(val text: String, val x: Float, val centerY: Float)

data class WallpaperLayout(
  val width: Int,
  val height: Int,
  /** One dot per day of the year, in day order. */
  val dots: List<Dot>,
  /** Vertical center of the footer line. */
  val footerCenterY: Float,
  val textSize: Float,
  val labels: List<TextLabel> = emptyList(),
  val labelTextSize: Float = 0f,
  /** False when the user hid the footer; its space is kept, so the dots don't move. */
  val showFooter: Boolean = true,
)

/**
 * Started from the reference wallpaper (References/image1.png, 15 columns), then shaped by
 * testing on a real lock screen:
 * - 17 columns at ~78% of the width: big dots, but a grid short enough (22 rows) to leave
 *   room for the footer below it.
 * - The grid starts just below the lock-screen clock, and everything ends well above the
 *   lock screen's charging info and the in-display fingerprint sensor (S20 FE: charging text
 *   around 80%, sensor touch area at 87.5–97.3%).
 * Sizes are relative to the screen so the design keeps its look on any phone.
 */
data class LayoutSpec(
  val columns: Int = 17,
  /** Distance from the first to the last column's center, as a share of the width (0.825 × 0.9). */
  val gridSpanFraction: Float = 0.7425f,
  /** Dot diameter as a share of the dot spacing. */
  val dotFill: Float = 0.71f,
  /** Today's dot is drawn slightly larger. */
  val todayScale: Float = 1.15f,
  /** Where the grid starts, just below the lock-screen clock and date (share of the height). */
  val safeTopFraction: Float = 0.2765f,
  /** Nothing is drawn below this line; on short screens the dots shrink to fit (share of the height). */
  val safeBottomFraction: Float = 0.78f,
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
    adjust: LayoutAdjust = LayoutAdjust.DEFAULT,
  ): WallpaperLayout {
    require(width > 0 && height > 0) { "width and height must be positive" }
    val rows = ceil(progress.totalDays / spec.columns.toFloat()).toInt()
    val defaultTextSize = width * spec.textSizeFraction

    val bandTop = height * spec.safeTopFraction
    val bandHeight = height * (spec.safeBottomFraction - spec.safeTopFraction)

    // The block runs from the top of the first row's dots down to the bottom of the footer:
    // pitch × (rows - 1 + topDotRadius + footerGap) + textSize / 2.
    // The top margin fits today's enlarged dot, in case today is in the first row.
    val topDotRadiusPitches = spec.dotFill / 2f * spec.todayScale
    val pitchesInBlock = (rows - 1) + topDotRadiusPitches + spec.footerGapPitches
    val pitchFromWidth = width * spec.gridSpanFraction / (spec.columns - 1)
    val pitchFromHeight = (bandHeight - defaultTextSize / 2f) / pitchesInBlock

    // By default the block is anchored to the top of the safe band, so the first row never moves;
    // the user's size and position tweak is applied on top of that.
    val placed = adjust.place(
      height = height,
      defaultPitch = min(pitchFromWidth, pitchFromHeight),
      maxPitchFromWidth = width * LayoutAdjust.MAX_SPAN / (spec.columns - 1),
      pitchesInBlock = pitchesInBlock,
      defaultTextSize = defaultTextSize,
      defaultTop = bandTop,
    )
    val pitch = placed.pitch
    val textSize = placed.textSize
    val blockTop = placed.top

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
      showFooter = adjust.showFooter,
    )
  }
}
