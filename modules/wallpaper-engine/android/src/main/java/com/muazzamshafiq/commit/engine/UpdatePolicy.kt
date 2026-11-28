package com.muazzamshafiq.commit.engine

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** Why a daily update ran. [id] appears in the update log. */
enum class UpdateReason(val id: String) {
  ALARM("alarm"),
  BOOT("boot"),
  APP_UPDATED("app-updated"),
  TIME_CHANGED("time-changed"),
  LOCALE_CHANGED("locale-changed"),
  PERMISSION_CHANGED("permission-changed"),
  CATCH_UP("catch-up"),
  APP_OPEN("app-open"),
  MANUAL("manual"),
}

enum class UpdateDecision {
  /** The user turned daily updates off. */
  DISABLED,

  /** The wallpaper was never set from the app, so there's nothing to keep up to date. */
  NEVER_SET,

  /** Today's wallpaper is already applied. */
  UP_TO_DATE,
  UPDATE,
}

/** Pure scheduling and decision logic for the daily update, kept free of Android APIs for tests. */
object UpdatePolicy {
  /** Seconds after midnight to run, so "today" has safely rolled over. */
  const val MIDNIGHT_OFFSET_MS = 5_000L
  const val MAX_LOG_ENTRIES = 30

  fun decide(enabled: Boolean, lastAppliedDate: String?, today: String, force: Boolean = false): UpdateDecision =
    when {
      !enabled -> UpdateDecision.DISABLED
      lastAppliedDate == null -> UpdateDecision.NEVER_SET
      force || lastAppliedDate != today -> UpdateDecision.UPDATE
      else -> UpdateDecision.UP_TO_DATE
    }

  /**
   * The next local midnight after [nowMillis], plus [MIDNIGHT_OFFSET_MS]. Where a time zone skips
   * midnight (a DST jump at 00:00), this is the first moment of that day instead.
   */
  fun nextMidnightMillis(nowMillis: Long, timeZone: TimeZone): Long {
    val calendar = Calendar.getInstance(timeZone).apply {
      timeInMillis = nowMillis
      add(Calendar.DAY_OF_YEAR, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    return calendar.timeInMillis + MIDNIGHT_OFFSET_MS
  }

  /** Adds [entry] at the top of the log and keeps the newest [max] entries. */
  fun appendLog(log: List<String>, entry: String, max: Int = MAX_LOG_ENTRIES): List<String> =
    (listOf(entry) + log).take(max)

  /** "2026-11-29 00:00:05 · alarm · updated" */
  fun logEntry(atMillis: Long, timeZone: TimeZone, reason: UpdateReason, result: String): String {
    val format = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply { this.timeZone = timeZone }
    return "${format.format(Date(atMillis))} · ${reason.id} · $result"
  }
}
