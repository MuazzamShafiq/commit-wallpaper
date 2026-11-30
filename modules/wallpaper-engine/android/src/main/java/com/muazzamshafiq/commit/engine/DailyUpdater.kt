package com.muazzamshafiq.commit.engine

import android.content.BroadcastReceiver
import android.content.Context
import java.util.TimeZone
import kotlin.concurrent.thread

/** Keeps the wallpaper on today's date. Called by the alarm, system events, the catch-up job and the app. */
object DailyUpdater {
  /** Runs synchronously; call it off the main thread. Returns "updated", "up-to-date", "disabled", … */
  @Synchronized
  fun run(context: Context, reason: UpdateReason, force: Boolean = false): String {
    val appContext = context.applicationContext
    val settings = EngineSettings(appContext)
    val today = YearProgress.today()
    val decision = UpdatePolicy.decide(settings.autoUpdate, settings.lastAppliedDate, today.isoDate(), force)

    val result = when (decision) {
      UpdateDecision.DISABLED -> "disabled"
      UpdateDecision.NEVER_SET -> "never-set"
      UpdateDecision.UP_TO_DATE -> "up-to-date"
      UpdateDecision.UPDATE -> try {
        WallpaperApplier.apply(appContext, settings.target, settings.design, settings.theme, settings.layout, today)
        "updated"
      } catch (e: Exception) {
        "failed: ${e.message ?: e.javaClass.simpleName}"
      }
    }

    // Keep the chain going: every run re-arms tomorrow's alarm while daily updates are active.
    if (settings.autoUpdate && settings.lastAppliedDate != null) {
      UpdateScheduler.scheduleNext(appContext)
    }

    val entry = UpdatePolicy.logEntry(System.currentTimeMillis(), TimeZone.getDefault(), reason, result)
    settings.lastCheck = entry
    // Hourly checks and app opens that find nothing to do would flood the log, so skip those.
    val quiet = result == "up-to-date" && (reason == UpdateReason.CATCH_UP || reason == UpdateReason.APP_OPEN)
    if (!quiet) {
      settings.updateLog = UpdatePolicy.appendLog(settings.updateLog, entry)
    }
    return result
  }

  /** For broadcast receivers: renders on a background thread and keeps the receiver alive until done. */
  fun runFromReceiver(receiver: BroadcastReceiver, context: Context, reason: UpdateReason, force: Boolean = false) {
    val pending = receiver.goAsync()
    thread(name = "commit-daily-update") {
      try {
        run(context, reason, force)
      } finally {
        pending.finish()
      }
    }
  }
}
