package com.muazzamshafiq.commit.engine

import kotlin.math.min

/**
 * The Months design (reference: CONTEXT.md §16): twelve mini calendars in a 3 × 4 grid. Each month is
 * a 7-column week grid with days under their weekday. Proportions measured from the reference;
 * the safe area is shared with the Year design so both clear the clock, charging info and
 * fingerprint sensor.
 */
data class MonthsLayoutSpec(
  val monthsPerRow: Int = 3,
  /** Gap between two months, from the last weekday column to the next month's first, in dot spacings. */
  val monthGapPitches: Float = 2f,
  /** Distance from the first to the last dot column across all months, as a share of the width. */
  val gridSpanFraction: Float = 0.70f,
  /** Dot diameter as a share of the dot spacing (smaller and airier than the Year design). */
  val dotFill: Float = 0.54f,
  val todayScale: Float = 1.15f,
  /** Month name: its center sits this many dot spacings above the month's first week row. */
  val labelGapPitches: Float = 1.5f,
  /** Month name text size, in dot spacings. */
  val labelTextPitches: Float = 0.85f,
  /** Gap from a month's 6th week row to the next month's name, in dot spacings. */
  val monthRowGapPitches: Float = 1.5f,
  /** Gap from the last week row of the bottom months to the footer's center, in dot spacings. */
  val footerGapPitches: Float = 3f,
  val safeTopFraction: Float = 0.2765f,
  val safeBottomFraction: Float = 0.78f,
  val textSizeFraction: Float = 0.037f,
)

object MonthsLayoutCalculator {
  /** Rows reserved per month, so every month block has the same height and the grid lines up. */
  const val WEEK_ROWS = 6
  private const val DAYS_PER_WEEK = 7
  private val MONTH_NAMES =
    listOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

  /** [firstDayOfWeek] uses java.util.Calendar numbering: 1 = Sunday … 7 = Saturday. */
  fun compute(
    width: Int,
    height: Int,
    progress: YearProgress,
    firstDayOfWeek: Int,
    spec: MonthsLayoutSpec = MonthsLayoutSpec(),
    adjust: LayoutAdjust = LayoutAdjust.DEFAULT,
  ): WallpaperLayout {
    require(width > 0 && height > 0) { "width and height must be positive" }
    require(firstDayOfWeek in 1..7) { "firstDayOfWeek $firstDayOfWeek is outside 1..7" }
    val monthRows = 12 / spec.monthsPerRow
    val defaultTextSize = width * spec.textSizeFraction

    // Horizontal: each month spans 6 spacings (7 columns), plus gaps between months.
    val monthStepX = (DAYS_PER_WEEK - 1) + spec.monthGapPitches
    val spanPitches = spec.monthsPerRow * (DAYS_PER_WEEK - 1) + (spec.monthsPerRow - 1) * spec.monthGapPitches

    // Vertical: from the top of the first month name down to the bottom of the footer.
    val monthStepY = spec.labelGapPitches + (WEEK_ROWS - 1) + spec.monthRowGapPitches
    val topPitches = spec.labelGapPitches + spec.labelTextPitches / 2f
    val lastRowPitches = (monthRows - 1) * monthStepY + (WEEK_ROWS - 1)
    val pitchesInBlock = topPitches + lastRowPitches + spec.footerGapPitches

    val bandTop = height * spec.safeTopFraction
    val bandHeight = height * (spec.safeBottomFraction - spec.safeTopFraction)
    val placed = adjust.place(
      height = height,
      defaultPitch = min(width * spec.gridSpanFraction / spanPitches, (bandHeight - defaultTextSize / 2f) / pitchesInBlock),
      maxPitchFromWidth = width * LayoutAdjust.MAX_SPAN / spanPitches,
      pitchesInBlock = pitchesInBlock,
      defaultTextSize = defaultTextSize,
      defaultTop = bandTop,
    )
    val pitch = placed.pitch
    val textSize = placed.textSize

    val radius = pitch * spec.dotFill / 2f
    val firstX = width / 2f - pitch * spanPitches / 2f
    val firstY = placed.top + pitch * topPitches

    val dots = ArrayList<Dot>(progress.totalDays)
    val labels = ArrayList<TextLabel>(12)
    var dayOfYear = 0
    for (month in 1..12) {
      val blockX = firstX + ((month - 1) % spec.monthsPerRow) * monthStepX * pitch
      val blockY = firstY + ((month - 1) / spec.monthsPerRow) * monthStepY * pitch
      labels += TextLabel(MONTH_NAMES[month - 1], x = blockX - radius, centerY = blockY - spec.labelGapPitches * pitch)

      val offset = Math.floorMod(YearProgress.dayOfWeek(progress.year, month, 1) - firstDayOfWeek, DAYS_PER_WEEK)
      for (day in 1..YearProgress.monthLength(progress.year, month)) {
        dayOfYear++
        val cell = offset + day - 1
        val state = when {
          dayOfYear < progress.dayOfYear -> DotState.PAST
          dayOfYear == progress.dayOfYear -> DotState.TODAY
          else -> DotState.FUTURE
        }
        dots += Dot(
          cx = blockX + (cell % DAYS_PER_WEEK) * pitch,
          cy = blockY + (cell / DAYS_PER_WEEK) * pitch,
          radius = if (state == DotState.TODAY) radius * spec.todayScale else radius,
          state = state,
        )
      }
    }

    return WallpaperLayout(
      width = width,
      height = height,
      dots = dots,
      footerCenterY = firstY + (lastRowPitches + spec.footerGapPitches) * pitch,
      textSize = textSize,
      labels = labels,
      labelTextSize = spec.labelTextPitches * pitch,
      showFooter = adjust.showFooter,
    )
  }
}
