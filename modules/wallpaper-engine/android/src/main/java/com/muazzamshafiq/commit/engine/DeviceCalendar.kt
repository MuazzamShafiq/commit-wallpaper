package com.muazzamshafiq.commit.engine

/** Calendar preferences of the device's region. */
object DeviceCalendar {
  /**
   * First day of the week for the device's region, as a java.util.Calendar constant
   * (1 = Sunday … 7 = Saturday): Sunday in the US, Monday in Pakistan and most of Europe.
   * ICU's calendar also honours Android 14's "First day of week" regional preference.
   */
  fun firstDayOfWeek(): Int = android.icu.util.Calendar.getInstance().firstDayOfWeek
}
