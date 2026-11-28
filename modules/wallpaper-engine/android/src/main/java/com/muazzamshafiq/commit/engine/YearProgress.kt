package com.muazzamshafiq.commit.engine

import java.util.Calendar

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

  /** Calendar date as yyyy-MM-dd. */
  fun isoDate(): String {
    var remaining = dayOfYear
    var month = 0
    while (remaining > monthLength(year, month + 1)) {
      remaining -= monthLength(year, month + 1)
      month++
    }
    return "%04d-%02d-%02d".format(year, month + 1, remaining)
  }

  companion object {
    /** Today in the device's time zone. */
    fun today(now: Calendar = Calendar.getInstance()): YearProgress =
      of(now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH))

    /** Days in [month] (1-based). */
    fun monthLength(year: Int, month: Int): Int =
      DAYS_IN_MONTH[month - 1] + if (isLeapYear(year) && month == 2) 1 else 0

    private val DAYS_BEFORE_MONTH = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
    private val DAYS_IN_MONTH = intArrayOf(31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
    private val SAKAMOTO_OFFSETS = intArrayOf(0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4)

    fun isLeapYear(year: Int): Boolean = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0

    /**
     * Weekday of a date, using java.util.Calendar's numbering: 1 = Sunday … 7 = Saturday.
     * Pure arithmetic (Sakamoto's method), so it gives the same result on every device and in tests.
     */
    fun dayOfWeek(year: Int, month: Int, day: Int): Int {
      val y = if (month < 3) year - 1 else year
      val sundayBased = (y + y / 4 - y / 100 + y / 400 + SAKAMOTO_OFFSETS[month - 1] + day) % 7
      return sundayBased + 1
    }

    /** [month] is 1-based (1 = January). */
    fun of(year: Int, month: Int, day: Int): YearProgress {
      require(month in 1..12) { "month $month is outside 1..12" }
      val leapDay = if (isLeapYear(year) && month > 2) 1 else 0
      val length = monthLength(year, month)
      require(day in 1..length) { "day $day is outside 1..$length for $year-$month" }
      return YearProgress(year, DAYS_BEFORE_MONTH[month - 1] + day + leapDay)
    }
  }
}
