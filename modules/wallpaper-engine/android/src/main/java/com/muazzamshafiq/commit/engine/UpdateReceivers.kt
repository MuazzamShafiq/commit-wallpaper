package com.muazzamshafiq.commit.engine

import android.app.AlarmManager
import android.app.job.JobParameters
import android.app.job.JobService
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlin.concurrent.thread

/** The midnight alarm. Not exported: only our own PendingIntent can trigger it. */
class MidnightAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == UpdateScheduler.ACTION_MIDNIGHT) {
      DailyUpdater.runFromReceiver(this, context, UpdateReason.ALARM)
    }
  }
}

/**
 * System events that clear alarms or change what "today" looks like. Exported because the system
 * sends these, but every action it listens to is a protected broadcast other apps can't send.
 */
class SystemEventsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED ->
        DailyUpdater.runFromReceiver(this, context, UpdateReason.BOOT)
      Intent.ACTION_MY_PACKAGE_REPLACED ->
        DailyUpdater.runFromReceiver(this, context, UpdateReason.APP_UPDATED)
      Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED ->
        DailyUpdater.runFromReceiver(this, context, UpdateReason.TIME_CHANGED)
      // The region can change the first day of the week, which moves every dot in the Months design.
      Intent.ACTION_LOCALE_CHANGED -> {
        val redraw = EngineSettings(context).design == WallpaperDesign.MONTHS
        DailyUpdater.runFromReceiver(this, context, UpdateReason.LOCALE_CHANGED, force = redraw)
      }
      AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED ->
        DailyUpdater.runFromReceiver(this, context, UpdateReason.PERMISSION_CHANGED)
    }
  }
}

/** Hourly safety net: if the midnight alarm was missed, bring the wallpaper up to date. */
class CatchUpJobService : JobService() {
  override fun onStartJob(params: JobParameters): Boolean {
    thread(name = "commit-catch-up") {
      try {
        DailyUpdater.run(applicationContext, UpdateReason.CATCH_UP)
      } finally {
        jobFinished(params, false)
      }
    }
    return true
  }

  override fun onStopJob(params: JobParameters): Boolean = true
}
