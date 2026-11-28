package com.muazzamshafiq.commit.engine

/**
 * Where a given day sits in its year. Today counts as done, matching the reference:
 * on Jan 15 of a common year, dayOfYear = 15 and daysLeft = 350.
 */
data class YearProgress(val year: Int, val dayOfYear: Int) {
  val totalDays: Int = if (isLeapYear(year)) 366 else 365

  init {
    require(dayOfYear in 1..totalDays) { "dayOfYear $dayOfYear is outside 1..$totalDays for $year" }
  }

  val daysLeft: Int get() = totalDays - dayOfYear

  /** Whole percent, floored so 100% only shows on the last day. */
  val percentComplete: Int get() = dayOfYear * 100 / totalDays

  companion object {
    private val DAYS_BEFORE_MONTH = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
    private val DAYS_IN_MONTH = intArrayOf(31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)

    fun isLeapYear(year: Int): Boolean = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0

    /** [month] is 1-based (1 = January). */
    fun of(year: Int, month: Int, day: Int): YearProgress {
      require(month in 1..12) { "month $month is outside 1..12" }
      val leapDay = if (isLeapYear(year) && month > 2) 1 else 0
      val monthLength = DAYS_IN_MONTH[month - 1] + if (isLeapYear(year) && month == 2) 1 else 0
      require(day in 1..monthLength) { "day $day is outside 1..$monthLength for $year-$month" }
      return YearProgress(year, DAYS_BEFORE_MONTH[month - 1] + day + leapDay)
    }
  }
}
