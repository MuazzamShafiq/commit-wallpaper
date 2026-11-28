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
 * Proportions first measured from the reference wallpaper (References/image.png), then
 * enlarged 1.45× at the user's request (option C) so the grid fills more of the screen.
 * Sizes are relative to the screen width so the grid keeps its look on any phone.
 */
data class LayoutSpec(
  val columns: Int = 15,
  /** Distance from the first to the last column's center, as a share of the width (0.569 × 1.45). */
  val gridSpanFraction: Float = 0.825f,
  /** Largest share of the height the grid may use (for short or wide screens). */
  val maxGridHeightFraction: Float = 0.62f,
  /** Dot diameter as a share of the dot spacing. */
  val dotFill: Float = 0.71f,
  /** Today's dot is drawn slightly larger. */
  val todayScale: Float = 1.15f,
  /** Vertical center of the grid, as a share of the height. */
  val gridCenterYFraction: Float = 0.552f,
  /** Gap between the last row's center and the footer's center, in dot spacings. */
  val footerGapPitches: Float = 1.7f,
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

    val pitchFromWidth = width * spec.gridSpanFraction / (spec.columns - 1)
    val pitchFromHeight = height * spec.maxGridHeightFraction / (rows - 1)
    val pitch = min(pitchFromWidth, pitchFromHeight)

    val radius = pitch * spec.dotFill / 2f
    val firstX = width / 2f - pitch * (spec.columns - 1) / 2f
    val firstY = height * spec.gridCenterYFraction - pitch * (rows - 1) / 2f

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
      textSize = width * spec.textSizeFraction,
    )
  }
}
